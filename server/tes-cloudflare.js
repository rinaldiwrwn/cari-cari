// Tes: apakah Yahoo, PayPay, dan Mercari melayani Cloudflare? Tidak menyimpan apa pun dan tidak memakai kunci rahasia.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const teks = o => b64(new TextEncoder().encode(JSON.stringify(o)));

async function dpop(url, method) {
  const k = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const { crv, kty, x, y } = await crypto.subtle.exportKey("jwk", k.publicKey);
  const isi = teks({ typ: "dpop+jwt", alg: "ES256", jwk: { crv, kty, x, y } }) + "." +
    teks({ iat: Math.floor(Date.now() / 1000), jti: crypto.randomUUID(), htu: url, htm: method, uuid: crypto.randomUUID() });
  return isi + "." + b64(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, k.privateKey, new TextEncoder().encode(isi)));
}
async function yahooData(url) {
  const r = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": "ja" } });
  if (!r.ok) throw Error("HTTP " + r.status);
  const t = await r.text(), i = t.indexOf('__NEXT_DATA__"');
  if (i < 0) throw Error("halaman tidak berisi data");
  const a = t.indexOf("{", i);
  return JSON.parse(t.slice(a, t.indexOf("</script>", a))).props.pageProps.initialState;
}
async function semua() {
  let id, foto, m;
  const hasil = [], coba = async (nama, f) => {
    const t = Date.now();
    try { hasil.push(["OK", nama, await f(), Date.now() - t]); } catch (e) { hasil.push(["GAGAL", nama, String(e.message).slice(0, 80), Date.now() - t]); }
  };
  await coba("Yahoo pencarian", async () => {
    const d = (await yahooData("https://auctions.yahoo.co.jp/search/search?p=SEIKO&auccat=23140&n=20")).search.items.listing.items;
    id = d[0].auctionId; foto = d[0].imageUrl; return d.length + " listing";
  });
  await coba("Yahoo halaman lot", async () => { const o = (await yahooData("https://auctions.yahoo.co.jp/jp/auction/" + id)).item.detail.item; return `harga ${o.price}, ${o.img.length} foto`; });
  await coba("Yahoo foto", async () => { const r = await fetch(foto, { headers: { "User-Agent": UA } }); if (!r.ok) throw Error("HTTP " + r.status); return ((await r.arrayBuffer()).byteLength >> 10) + " KB"; });
  await coba("PayPay pencarian", async () => {
    const r = await fetch("https://paypayfleamarket.yahoo.co.jp/api/v1/search?query=SEIKO&results=20&offset=0&sort=openTime&order=desc&itemStatus=open", { headers: { "User-Agent": UA, Accept: "application/json" } });
    if (!r.ok) throw Error("HTTP " + r.status); return (await r.json()).items.length + " listing";
  });
  await coba("Mercari pencarian", async () => {
    const u = "https://api.mercari.jp/v2/entities:search";
    const r = await fetch(u, { method: "POST", headers: { DPoP: await dpop(u, "POST"), "X-Platform": "web", "Content-Type": "application/json; charset=utf-8", Accept: "application/json", "User-Agent": UA },
      body: JSON.stringify({ userId: "", pageSize: 20, pageToken: "", searchSessionId: crypto.randomUUID().replace(/-/g, ""), indexRouting: "INDEX_ROUTING_UNSPECIFIED", thumbnailTypes: [],
        searchCondition: { keyword: "SEIKO 腕時計", excludeKeyword: "", sort: "SORT_CREATED_TIME", order: "ORDER_DESC", status: ["STATUS_ON_SALE"], sizeId: [], categoryId: [], brandId: [], sellerId: [], priceMin: 0, priceMax: 0, itemConditionId: [], shippingPayerId: [], shippingFromArea: [], shippingMethod: [], colorId: [], hasCoupon: false, attributes: [], itemTypes: [], skuIds: [] },
        defaultDatasets: ["DATASET_TYPE_MERCARI", "DATASET_TYPE_BEYOND"], serviceFrom: "suruga", withAuction: true }) });
    if (!r.ok) throw Error("HTTP " + r.status); const j = await r.json(); m = j.items[0]?.thumbnails?.[0]; return j.items.length + " listing";
  });
  await coba("Mercari foto", async () => { const r = await fetch(m, { headers: { "User-Agent": UA } }); if (!r.ok) throw Error("HTTP " + r.status); return ((await r.arrayBuffer()).byteLength >> 10) + " KB"; });
  return hasil;
}
export default {
  async fetch(req) {
    if (new URL(req.url).pathname !== "/") return new Response("Tidak ada", { status: 404 });
    const h = await semua();
    const isi = h.map(([s, n, k, t]) => `${s === "OK" ? "✅" : "❌"} ${n}: ${k} (${t} ms)`).join("\n\n");
    return new Response(`Tes Cloudflare (${req.cf?.colo || "lokal"})\n\n${isi}\n`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  },
};
