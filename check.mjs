// Mercari JP listing tracker for GitHub Actions (Node 22, no dependencies).
// For every search in config.json it fetches the newest on-sale listings, applies the optional
// title filters, and pushes listings it has not seen before to the ntfy app.
// Listings already notified are stored in seen.json in this repo (written through the GitHub API).
//
// Env: NTFY_TOPIC (required), GITHUB_TOKEN + GITHUB_REPOSITORY (set by Actions),
//      CHECKS (checks per run, default 1), INTERVAL_SEC (gap between checks, default 180)

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";

const MERCARI_API = "https://api.mercari.jp/v2/entities:search";
const STATE_FILE = "seen.json";
const NTFY_TOPIC = (process.env.NTFY_TOPIC || "").trim();
const CHECKS = Number(process.env.CHECKS || 1);
const INTERVAL_SEC = Number(process.env.INTERVAL_SEC || 180);
const RUN_MINUTES = Number(process.env.RUN_MINUTES || 0); // >0: keep checking for this long (one long Actions run)
const ACTIVE_HOURS = (process.env.ACTIVE_HOURS_JST || "").split("-").map(Number); // e.g. "8-24" (Japan time)
const inActiveHours = () => {
  if (ACTIVE_HOURS.length !== 2 || ACTIVE_HOURS.some(isNaN)) return true;
  const h = (new Date().getUTCHours() + 9) % 24;
  return h >= ACTIVE_HOURS[0] && h < ACTIVE_HOURS[1];
};
const MAX_NOTIFY = 12; // individual notifications per check; the rest are summarised in one

const norm = (s) => (s || "").normalize("NFKC").toLowerCase().replace(/[\s\-_.・]/g, "");
const list = (v) => (Array.isArray(v) ? v : v ? [v] : []).map(String).filter((s) => s.trim());
const ints = (v) => (v ? v.split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0) : []);

// ---------- config ----------
let CONFIG_HASH = "";
let PAYPAY = null; // PayPay Fleamarket settings from config.json ("paypay"), null = off
let YAHOO = null; // Yahoo! Auctions settings from config.json ("yahooAuction"), null = off
function loadConfig() {
  let cfg;
  try {
    const raw = readFileSync("config.json", "utf8").replace(/^﻿/, "");
    CONFIG_HASH = createHash("sha1").update(raw).digest("hex").slice(0, 12);
    cfg = JSON.parse(raw);
  } catch (e) {
    throw new Error(`config.json tidak valid: ${e.message}`);
  }
  const searches = (cfg.searches || []).map((s, i) => {
    const label = `searches[${i}]`;
    let url;
    try { url = new URL(s.url); } catch { throw new Error(`${label}: "url" bukan link yang valid`); }
    if (!/(^|\.)mercari\.com$/.test(url.hostname)) throw new Error(`${label}: "url" harus link jp.mercari.com/search`);
    const p = url.searchParams;
    const keyword = (p.get("keyword") || "").trim();
    if (!keyword) throw new Error(`${label}: link pencarian tidak berisi keyword`);
    return {
      name: (s.name || keyword).trim(),
      keyword,
      excludeKeyword: p.get("exclude_keyword") || "",
      priceMin: Number(p.get("price_min") || 0),
      priceMax: Number(p.get("price_max") || 0),
      categoryId: ints(p.get("category_id")),
      brandId: ints(p.get("brand_id")),
      itemConditionId: ints(p.get("item_condition_id")),
      mustMatch: list(s.mustMatch).map(norm),
      labels: (s.labels || []).map((l) => ({ name: String(l.name), match: list(l.match).map(norm) })),
      exclude: list(s.exclude).map(norm),
      page: `https://jp.mercari.com/search?${p.toString()}`,
    };
  });
  if (!searches.length) throw new Error('config.json belum berisi pencarian di "searches"');
  const cat = cfg.categoryFilter || {};
  const allow = new Set(list(cat.allow)), block = new Set(list(cat.block)), titleOk = list(cat.titleFallback).map(norm);
  const blockExcept = list(cat.blockUnlessTitle).map(norm);
  for (const s of searches) Object.assign(s, { catAllow: allow, catBlock: block, catTitle: titleOk, catBlockExcept: blockExcept });
  const pp = cfg.paypay || {};
  PAYPAY = pp.enabled ? {
    watch: new Set(list(pp.watchCategories)), band: new Set(list(pp.bandCategories)), bandTitle: list(pp.bandTitle).map(norm),
  } : null;
  const ya = cfg.yahooAuction || {};
  YAHOO = ya.enabled ? {
    category: String(ya.category || "23140"), watch: new Set(list(ya.watchCategories)), hours: Number(ya.hoursBeforeEnd) || 6, everyMin: Number(ya.everyMinutes) || 30,
    exclude: list(ya.exclude).map(norm),
  } : null;
  return searches;
}

function isTarget(search, item) {
  const n = norm(item.name);
  if (item.auction) return false; // only fixed-price (Buy now) listings
  if (search.exclude.some((x) => n.includes(x))) return false;
  if (search.catBlock.has(item.categoryId) && search.catBlockExcept.some((t) => n.includes(t))) {
    // e.g. a buckle listed under the leather-strap category: keep it
  } else if (search.catAllow.size && !search.catAllow.has(item.categoryId)) {
    // unknown category: accept only if not a blocked category and the title clearly says it is a watch
    if (search.catBlock.has(item.categoryId) || !search.catTitle.some((t) => n.includes(t))) return false;
  }
  return search.mustMatch.length === 0 || search.mustMatch.some((m) => n.includes(m));
}

// ---------- DPoP token (ES256 JWT that Mercari's API requires) ----------
const b64u = (buf) => Buffer.from(buf).toString("base64url");
const b64uText = (s) => b64u(new TextEncoder().encode(s));

async function makeDpop(url, method) {
  const kp = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const jwk = await crypto.subtle.exportKey("jwk", kp.publicKey);
  const header = { typ: "dpop+jwt", alg: "ES256", jwk: { crv: "P-256", kty: "EC", x: jwk.x, y: jwk.y } };
  const payload = { iat: Math.floor(Date.now() / 1000), jti: crypto.randomUUID(), htu: url, htm: method, uuid: crypto.randomUUID() };
  const input = b64uText(JSON.stringify(header)) + "." + b64uText(JSON.stringify(payload));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, kp.privateKey, new TextEncoder().encode(input));
  return input + "." + b64u(sig);
}

// ---------- Mercari search ----------
async function searchMercari(s) {
  const body = {
    userId: "", pageSize: 60, pageToken: "",
    searchSessionId: crypto.randomUUID().replace(/-/g, ""),
    indexRouting: "INDEX_ROUTING_UNSPECIFIED", thumbnailTypes: [],
    searchCondition: {
      keyword: s.keyword, excludeKeyword: s.excludeKeyword, sort: "SORT_CREATED_TIME", order: "ORDER_DESC", status: ["STATUS_ON_SALE"],
      sizeId: [], categoryId: s.categoryId, brandId: s.brandId, sellerId: [], priceMin: s.priceMin, priceMax: s.priceMax,
      itemConditionId: s.itemConditionId, shippingPayerId: [], shippingFromArea: [], shippingMethod: [],
      colorId: [], hasCoupon: false, attributes: [], itemTypes: [], skuIds: [],
    },
    defaultDatasets: ["DATASET_TYPE_MERCARI", "DATASET_TYPE_BEYOND"], serviceFrom: "suruga",
    withItemBrand: true, withItemSize: false, withItemPromotions: true, withItemSizes: true, withShopname: false,
    withAuction: true, // without this the "auction" field is always null
  };
  const res = await fetch(MERCARI_API, {
    method: "POST",
    headers: {
      DPoP: await makeDpop(MERCARI_API, "POST"),
      "X-Platform": "web",
      "Content-Type": "application/json; charset=utf-8",
      Accept: "application/json",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Mercari HTTP ${res.status}: ${(await res.text()).slice(0, 150).replace(/\s+/g, " ")}`);
  const json = await res.json();
  return (json.items || []).map((it) => {
    const shop = it.itemType === "ITEM_TYPE_BEYOND";
    return {
      id: it.id,
      name: it.name,
      price: Number(it.price),
      categoryId: String(it.categoryId || ""),
      auction: !!it.auction,
      url: shop ? `https://jp.mercari.com/shops/product/${it.id}` : `https://jp.mercari.com/item/${it.id}`,
      thumb: it.thumbnails && it.thumbnails[0],
      search: (s.labels.find((l) => l.match.some((m) => norm(it.name).includes(m))) || s).name,
    };
  });
}

// ---------- PayPay Fleamarket (fixed-price only, plain JSON API) ----------
const PAYPAY_API = "https://paypayfleamarket.yahoo.co.jp/api/v1/search";

async function searchPayPay(s) {
  const q = { query: s.keyword, results: "100", sort: "openTime", order: "desc", itemStatus: "open" };
  if (s.priceMax) q.maxPrice = String(s.priceMax);
  if (s.priceMin) q.minPrice = String(s.priceMin);
  const res = await fetch(`${PAYPAY_API}?${new URLSearchParams(q)}`, {
    headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36" },
  });
  if (!res.ok) throw new Error(`PayPay HTTP ${res.status}`);
  const json = await res.json();
  return (json.items || []).map((it) => ({
    id: `pp:${it.id}`,
    name: it.title,
    price: Number(it.price),
    url: `https://paypayfleamarket.yahoo.co.jp/item/${it.id}`,
    thumb: it.thumbnailImageUrl,
    search: `[PayPay] ${(s.labels.find((l) => l.match.some((m) => norm(it.title).includes(m))) || s).name}`,
    condition: it.condition,
    catPath: ((it.category && it.category.path) || []).map((c) => String(c.id)),
  }));
}

function isTargetPayPay(search, item) {
  const n = norm(item.name);
  if (search.exclude.some((x) => n.includes(x))) return false;
  if (search.mustMatch.length && !search.mustMatch.some((m) => n.includes(m))) return false;
  if (search.priceMax && item.price > search.priceMax) return false;
  // same condition rule as the Mercari link: if "new" (1) is not allowed there, skip PayPay "new"
  if (search.itemConditionId.length && !search.itemConditionId.includes(1) && item.condition === "new") return false;
  if (item.catPath.some((c) => PAYPAY.watch.has(c))) return true; // men's / ladies' wristwatches
  return item.catPath.some((c) => PAYPAY.band.has(c)) && PAYPAY.bandTitle.some((t) => n.includes(t)); // bracelets, buckles
}

// ---------- Yahoo! Auctions (bidding, only lots that close soon) ----------
const YAHOO_SEARCH = "https://auctions.yahoo.co.jp/search/search";
const YAHOO_PAGE = 100, YAHOO_MAX_PAGES = 5;

// endTime is Japan time; add the offset when it is missing
const yahooEnd = (t) => Date.parse(/(Z|[+-]\d\d:?\d\d)$/.test(t) ? t : `${t}+09:00`);
const wib = (ms) => new Intl.DateTimeFormat("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(ms);

async function searchYahoo(s, until) {
  const out = [];
  for (let page = 0; page < YAHOO_MAX_PAGES; page++) {
    if (page > 0) await sleep(1100);
    // sorted by closing time, soonest first
    const q = new URLSearchParams({ p: s.keyword, auccat: YAHOO.category, s1: "end", o1: "a", n: String(YAHOO_PAGE), b: String(page * YAHOO_PAGE + 1) });
    const res = await fetch(`${YAHOO_SEARCH}?${q}`, {
      headers: { "Accept-Language": "ja", "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36" },
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) throw new Error(`Yahoo HTTP ${res.status}`);
    const m = (await res.text()).match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    const items = m && JSON.parse(m[1])?.props?.pageProps?.initialState?.search?.items?.listing?.items;
    if (!Array.isArray(items)) throw new Error("format halaman Yahoo tidak dikenali"); // never mistake a block page for "0 results"
    for (const it of items) out.push({
      id: `ya:${it.auctionId}`,
      name: it.title,
      price: Number(it.price),
      bids: Number(it.bidCount || 0),
      end: yahooEnd(it.endTime),
      url: `https://auctions.yahoo.co.jp/jp/auction/${it.auctionId}`,
      thumb: it.imageUrl,
      fixedPrice: !!it.isFixedPrice,
      condition: it.itemCondition,
      catPath: (it.categoryPath || []).map((c) => String(c.id)),
      search: `[Lelang] ${(s.labels.find((l) => l.match.some((x) => norm(it.title).includes(x))) || s).name}`,
    });
    if (items.length < YAHOO_PAGE || out.at(-1).end > until) break;
  }
  return out;
}

function isTargetYahoo(s, item, now, until) {
  const n = norm(item.name);
  if (!(item.end > now && item.end <= until)) return false;
  if (item.fixedPrice) return false; // Buy-now listings are relisted endlessly, "closing soon" means nothing there
  if (s.itemConditionId.length && !s.itemConditionId.includes(1) && item.condition === "NEW") return false;
  if (YAHOO.watch.size && !item.catPath.some((c) => YAHOO.watch.has(c))) return false;
  if ([...s.exclude, ...YAHOO.exclude].some((x) => n.includes(x))) return false;
  if (s.priceMax && item.price > s.priceMax) return false; // current bid; there is no point applying priceMin to a running auction
  return s.mustMatch.length === 0 || s.mustMatch.some((m) => n.includes(m));
}

async function checkYahoo(searches) {
  // Mercari must record its baseline first, otherwise all its old listings would be sent as new
  if (!(await loadState()).state.ids) return console.log("Yahoo menunggu run pertama Mercari.");
  const now = Date.now(), until = now + YAHOO.hours * 3600000;
  const byId = new Map();
  let error = null;
  for (const [i, s] of searches.entries()) {
    if (i > 0) await sleep(1100); // Yahoo answers HTTP 500 to faster / parallel requests
    try {
      for (const it of await searchYahoo(s, until)) if (!byId.has(it.id) && isTargetYahoo(s, it, now, until)) byId.set(it.id, it);
    } catch (e) { error = e; break; } // stop asking, but still report what was found
  }
  const { state } = await loadState();
  const seen = new Set(state.ids || []);
  const fresh = [...byId.values()].filter((i) => !seen.has(i.id)).sort((a, b) => a.end - b.end);
  if (fresh.length) await updateState((st) => { st.ids = addIds(st.ids, fresh.map((n) => n.id)); });
  await notifyFresh(fresh);
  console.log(`Yahoo: ${byId.size} lelang tutup dalam ${YAHOO.hours} jam, ${fresh.length} baru.${error ? ` BERHENTI DI TENGAH: ${error.message}` : ""}`);
}

async function getTargets(searches) {
  const byId = new Map();
  for (const [i, s] of searches.entries()) {
    if (i > 0) await sleep(400); // be gentle with Mercari when there are many searches
    for (const it of await searchMercari(s)) if (!byId.has(it.id) && isTarget(s, it)) byId.set(it.id, it);
  }
  if (PAYPAY) {
    // a PayPay problem must never stop Mercari notifications: log it and carry on
    try {
      for (const s of searches) {
        await sleep(300);
        for (const it of await searchPayPay(s)) if (!byId.has(it.id) && isTargetPayPay(s, it)) byId.set(it.id, it);
      }
    } catch (e) { console.log(`PayPay dilewati: ${e.message}`); }
  }
  return [...byId.values()];
}

// ---------- ntfy ----------
async function notify(msg) {
  try { await sendNtfy(msg); } catch (e) { console.log(`ntfy gagal: ${e.message}`); }
}
async function sendNtfy({ title, message, url, image, tags = ["shopping_cart"], priority = 4 }) {
  const payload = { topic: NTFY_TOPIC, title, message, priority, tags };
  if (url) { payload.click = url; payload.actions = [{ action: "view", label: "Buka listing", url }]; }
  if (image) payload.attach = image;
  const r = await fetch("https://ntfy.sh", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
  if (!r.ok) console.log(`ntfy HTTP ${r.status}`);
}

// ---------- state (seen.json) ----------
const GH_TOKEN = process.env.GITHUB_TOKEN;
const GH_URL = `https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/contents/${STATE_FILE}`;
const ghHeaders = () => ({ Authorization: `Bearer ${GH_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "mercari-tracker" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const parseState = (text) => {
  const s = JSON.parse(text.replace(/^﻿/, ""));
  return { ids: s.ids || null, fails: s.fails || 0, cfg: s.cfg || "" };
};

async function loadState() {
  if (!GH_TOKEN) return { state: existsSync(STATE_FILE) ? parseState(readFileSync(STATE_FILE, "utf8")) : { ids: null, fails: 0 }, sha: null };
  const r = await fetch(GH_URL, { headers: ghHeaders() });
  if (r.status === 404) return { state: { ids: null, fails: 0 }, sha: null };
  if (!r.ok) throw new Error(`GitHub GET ${r.status}`);
  const j = await r.json();
  return { state: parseState(Buffer.from(j.content, "base64").toString("utf8")), sha: j.sha };
}

async function updateState(mutate) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const { state, sha } = await loadState();
    mutate(state);
    if (state.ids) state.ids = state.ids.slice(-20000);
    const text = JSON.stringify(state) + "\n";
    if (!GH_TOKEN) { writeFileSync(STATE_FILE, text); return state; }
    const r = await fetch(GH_URL, {
      method: "PUT",
      headers: ghHeaders(),
      body: JSON.stringify({ message: "Update seen listings", content: Buffer.from(text).toString("base64"), sha: sha || undefined }),
    });
    if (r.ok) return state;
    if (r.status === 403) throw new Error("GitHub PUT 403: aktifkan Settings > Actions > General > Workflow permissions > Read and write permissions");
    if (r.status !== 409 && r.status !== 422) throw new Error(`GitHub PUT ${r.status}`);
    await sleep(1000 + Math.random() * 2000); // another run wrote at the same moment; reload and retry
  }
  throw new Error("Gagal menyimpan seen.json setelah 5x");
}

const addIds = (ids, more) => [...new Set([...(ids || []), ...more])];
const yen = (n) => n.toLocaleString("en-US");

async function notifyFresh(fresh) {
  for (const [i, n] of fresh.entries()) {
    console.log(`BARU [${n.search}]: ${n.price} yen | ${n.name} | ${n.url}`);
    if (i < MAX_NOTIFY) {
      if (i > 0) await sleep(1500); // ntfy.sh rejects bursts (HTTP 429)
      await notify({ title: `${n.search}: ${yen(n.price)} yen`, message: n.end ? `Tutup ${wib(n.end)} WIB, ${n.bids} bid\n${n.name}` : n.name, url: n.url, image: n.thumb });
    }
  }
  if (fresh.length > MAX_NOTIFY) {
    const rest = fresh.slice(MAX_NOTIFY);
    await sleep(1500);
    await notify({ title: `+${rest.length} listing baru lainnya`, message: rest.slice(0, 15).map((n) => `${n.search} ${yen(n.price)} yen: ${n.name.slice(0, 40)}`).join("\n"), tags: ["package"], priority: 3 });
  }
}

async function checkOnce(searches) {
  const { state } = await loadState();
  let items;
  try {
    items = await getTargets(searches);
  } catch (e) {
    const s = await updateState((st) => { st.fails += 1; });
    console.log(`GAGAL (${s.fails}x berturut-turut): ${e.message}`);
    if (s.fails === 5) await notify({ title: "Mercari tracker bermasalah", message: `5x gagal berturut-turut: ${e.message}`, url: searches[0].page, tags: ["rotating_light"] });
    return;
  }

  if (state.ids && state.cfg !== CONFIG_HASH) {
    // config.json changed (e.g. new brands): record what is already listed instead of flooding notifications
    const added = items.filter((i) => !state.ids.includes(i.id)).length;
    await updateState((st) => { st.ids = addIds(st.ids, items.map((i) => i.id)); st.fails = 0; st.cfg = CONFIG_HASH; });
    const names = [...new Set(searches.map((s) => s.name))];
    console.log(`Config berubah: ${added} listing lama dicatat tanpa notifikasi.`);
    await notify({ title: "Mercari tracker diperbarui", message: `Sekarang memantau ${names.length} pencarian: ${names.join(", ")}. ${added} listing yang sudah ada dicatat; listing baru berikutnya dikirim ke sini.`, tags: ["gear"], priority: 3 });
    return;
  }

  if (!state.ids) {
    await updateState((st) => { st.ids = addIds(st.ids, items.map((i) => i.id)); st.fails = 0; st.cfg = CONFIG_HASH; });
    const names = [...new Set(searches.map((s) => s.name))].join(", ");
    console.log(`Run pertama: ${items.length} listing dicatat (${names}).`);
    await notify({ title: "Mercari tracker aktif", message: `Memantau: ${names}. ${items.length} listing yang sudah ada dicatat; listing baru berikutnya dikirim ke sini.`, url: searches[0].page });
    return;
  }

  const seen = new Set(state.ids);
  const fresh = items.filter((i) => !seen.has(i.id));
  // save first, so a failed notification never causes the same listing to be sent again and again
  if (fresh.length || state.fails) await updateState((st) => { st.ids = addIds(st.ids, fresh.map((n) => n.id)); st.fails = 0; });
  await notifyFresh(fresh);
  console.log(`OK: ${items.length} listing dicek, ${fresh.length} baru.`);
}

// ---------- main ----------
if (!NTFY_TOPIC) {
  console.log("Secret NTFY_TOPIC belum diisi (Settings > Secrets and variables > Actions).");
  process.exit(process.env.GITHUB_EVENT_NAME === "schedule" ? 0 : 1);
}
let searches;
try {
  searches = loadConfig();
} catch (e) {
  console.log(e.message);
  process.exit(1);
}
for (const s of searches) console.log(`Pencarian: ${s.name} | ${s.page}`);
if (!inActiveHours()) {
  console.log(`Di luar jam aktif (${process.env.ACTIVE_HOURS_JST} waktu Jepang), tidak mengecek.`);
  process.exit(0);
}
const started = Date.now();
let nextYahoo = 0, yahooBusy = false;
for (let i = 0; RUN_MINUTES > 0 ? true : i < CHECKS; i++) {
  if (i > 0) await sleep(INTERVAL_SEC * 1000);
  if (RUN_MINUTES > 0 && Date.now() - started > RUN_MINUTES * 60000) break;
  if (!inActiveHours()) { console.log("Jam aktif selesai, berhenti sampai besok pagi."); break; }
  try { await checkOnce(searches); } catch (e) { console.log(`ERROR: ${e.message}`); }
  // not awaited: one Yahoo round takes minutes and must not hold up the next Mercari check
  if (YAHOO && !yahooBusy && Date.now() >= nextYahoo) {
    nextYahoo = Date.now() + YAHOO.everyMin * 60000;
    yahooBusy = true;
    checkYahoo(searches).catch((e) => console.log(`Yahoo dilewati: ${e.message}`)).finally(() => { yahooBusy = false; });
  }
}
