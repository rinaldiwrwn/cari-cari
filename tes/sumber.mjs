// Tes singkat: apakah server GitHub dilayani Yahoo, PayPay, dan Mercari? Tidak mengirim notifikasi dan tidak menyimpan apa pun.
import { yahoo, paypay, mercari } from "../simulasi/alat/src.mjs";
const W = ms => new Promise(r => setTimeout(r, ms));
const UA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36" };
async function coba(nama, n, f) {
  let ok = 0, isi = 0; const gagal = [], t = Date.now();
  for (let k = 0; k < n; k++) { try { isi += await f(k); ok++; } catch (e) { gagal.push(e.message.slice(0, 90)); } await W(1000); }
  console.log(`HASIL ${nama}: ${ok}/${n} berhasil, ${isi} data, ${((Date.now() - t) / 1e3).toFixed(0)} dtk`, [...new Set(gagal)].join(" | "));
}
const st = async u => { const r = await fetch(u, { headers: UA }); if (!r.ok) throw Error("HTTP " + r.status); return (await r.arrayBuffer()).byteLength > 1000 ? 1 : 0; };
let id, foto, pid;
await Promise.all([
  (async () => {
    await coba("Yahoo pencarian", 12, async k => { const j = await yahoo("SEIKO まとめ", { b: String(k * 100 + 1) }); id ??= j.items[0]?.auctionId; foto ??= j.items[0]?.imageUrl; return j.items.length; });
    if (id) await coba("Yahoo halaman lot", 3, () => st("https://auctions.yahoo.co.jp/jp/auction/" + id));
    if (foto) await coba("Yahoo foto", 2, () => st(foto));
  })(),
  (async () => {
    await coba("PayPay pencarian", 8, async k => { const j = await paypay("SEIKO 腕時計", k * 100); pid ??= j.items[0]?.id; return j.items.length; });
    if (pid) await coba("PayPay halaman lot", 3, () => st("https://paypayfleamarket.yahoo.co.jp/item/" + pid));
  })(),
  coba("Mercari pencarian", 4, async () => (await mercari("SEIKO 腕時計")).items.length),
]);
