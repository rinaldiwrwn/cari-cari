// Temporary: PayPay sort/price params and watch categories. Will be deleted.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const API = "https://paypayfleamarket.yahoo.co.jp/api/v1/search";
const q = async (params) => {
  const u = API + "?" + new URLSearchParams({ results: "30", itemStatus: "open", ...params });
  const r = await fetch(u, { headers: { "User-Agent": UA, Accept: "application/json" } });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, items: j.items || [], total: j.totalResultsAvailable };
};
const sorted = (xs) => xs.every((x, i) => i === 0 || xs[i - 1] >= x);
for (const p of [
  { sort: "openTime", order: "desc" }, { sort: "open_time", order: "desc" }, { sort: "openTime", order: "DESC" },
  { sort: "-openTime" }, { sort: "new" }, { sort: "created", order: "desc" }, { sort: "updateTime", order: "desc" }, { order: "desc" },
]) {
  const { status, items } = await q({ query: "腕時計", ...p });
  const t = items.map((i) => i.openTime);
  console.log("SORT", JSON.stringify(p), status, items.length, "sortedDesc=" + sorted(t), t.slice(0, 4).join(" "));
}
for (const p of [{ maxPrice: "5000" }, { priceTo: "5000" }, { price_max: "5000" }, { maxprice: "5000" }]) {
  const { status, items } = await q({ query: "腕時計", ...p });
  console.log("PRICE", JSON.stringify(p), status, "max=" + Math.max(...items.map((i) => i.price)));
}
const cats = new Map(), conds = new Map();
for (const kw of ["bulova", "eterna", "enicar", "certina", "zodiac", "ブローバ", "エテルナ", "universal geneve"]) {
  const { items } = await q({ query: kw, results: "100" });
  for (const it of items) {
    const key = it.category.path.map((p) => p.id + ":" + p.name).join(" > ");
    const e = cats.get(key) || { n: 0, ex: it.title.slice(0, 40) }; e.n++; cats.set(key, e);
    conds.set(it.condition, (conds.get(it.condition) || 0) + 1);
  }
}
for (const [k, v] of [...cats].sort((a, b) => b[1].n - a[1].n)) console.log("CAT", v.n, k, "|", v.ex);
console.log("COND", JSON.stringify([...conds]));
