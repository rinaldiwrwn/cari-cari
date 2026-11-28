// Temporary: probe PayPay Fleamarket search. Will be deleted.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const get = async (url, extra = {}) => {
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "ja,en;q=0.8", ...extra } });
    const t = await r.text();
    console.log("\n=== GET", url, "->", r.status, r.headers.get("content-type"), t.length, "bytes");
    return { r, t };
  } catch (e) { console.log("\n=== GET", url, "ERR", e.message); return {}; }
};
const show = (t, n = 2500) => console.log(t.slice(0, n));

// 1. Candidate JSON APIs
for (const u of [
  "https://paypayfleamarket.yahoo.co.jp/api/v1/search?query=yema&results=5&sort=openTime&order=desc&itemStatus=open",
  "https://paypayfleamarket.yahoo.co.jp/api/v1/search?query=yema&results=5&sort=openTime&order=desc&itemStatus=open&webp=false",
  "https://paypayfleamarket.yahoo.co.jp/api/search?query=yema&results=5",
]) {
  const { t } = await get(u, { Accept: "application/json" });
  if (t) show(t);
}

// 2. Search HTML page: look for embedded JSON
const { t } = await get("https://paypayfleamarket.yahoo.co.jp/search/yema?open=1&sort=openTime&order=desc", { Accept: "text/html" });
if (t) {
  const m = t.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  console.log("NEXT_DATA:", !!m);
  if (m) {
    const j = JSON.parse(m[1]);
    const walk = (o, p, d) => { if (d > 6 || !o || typeof o !== "object") return; for (const [k, v] of Object.entries(o)) { const np = p + "." + k; if (Array.isArray(v) && v.length && typeof v[0] === "object") console.log("ARRAY", np, v.length, JSON.stringify(v[0]).slice(0, 800)); else walk(v, np, d + 1); } };
    walk(j, "", 0);
  } else {
    for (const re of [/"items?"\s*:\s*\[/g, /api\/v\d[^"']{0,120}/g, /"itemId"/g]) { const mm = t.match(re); console.log(re, mm ? mm.slice(0, 8) : null); }
    show(t.replace(/\s+/g, " "), 1500);
  }
}
