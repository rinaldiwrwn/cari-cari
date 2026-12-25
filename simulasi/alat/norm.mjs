import {readFileSync,writeFileSync} from "node:fs";
const raw=JSON.parse(readFileSync("raw.json")),N=s=>s.normalize("NFKC");
const W=new Set([23260,23264,23268,23272]),MC=new Set(["414","415","419","265","266","270","1482","1483","1484","1731","1732","1733"]);
const bad=/ベルトのみ|文字盤のみ|空箱|箱のみ|ケースのみ|ムーブメントのみ|部品のみ|裏蓋のみ|カタログ|置時計|掛時計|掛け時計|目覚|置き時計|懐中時計のみ|ストップウォッチ|工具|取扱説明書|パッキン|風防のみ|替えベルト|バネ棒|WATCH PARTS|純正部品|コマのみ|風防.*(枚|まとめ)|懐中時計.*パーツ|リューズのみ|針のみ|調整用部品|予備コマ|調整コマ|余りコマ用|エンドピース|修理交換用|修理部品|修理用|巻真|揺動レバー|純正 ?コマ|値札|ディスプレイスタンド/i;
const bulk=t=>{t=N(t);if(/ペア/.test(t)&&!/まとめ/.test(t))return false;return /まとめ|大量/.test(t)||[...t.matchAll(/(\d{1,3})\s*(?:本|点)\s*(?:セット|組|入|ジャンク|動作|!|$)/g)].some(m=>+m[1]>=2)};
const qty=t=>{const q=[...N(t).matchAll(/(\d{1,3})\s*(?:本|点|個)/g)].map(m=>+m[1]).filter(x=>x>1&&x<=500);return q.length?Math.max(...q):null};
const out=[];const MR={s:/seiko|セイコー/i,f:/favre|ファーブル[ ・=-]?ル?ーバ/i,j:/juvenia|ジュ[ベべ]ニア|ジュヴェニア/i};const add=o=>{const m=Object.keys(MR).filter(k=>MR[k].test(N(o.t)));if(!m.length||bad.test(N(o.t)))return;o.m=m;o.b=bulk(o.t)?1:0;if(o.b){const q=qty(o.t);if(q)o.q=q}for(const k in o)if(o[k]===undefined||o[k]===null)delete o[k];out.push(o)};
const now=Date.parse(raw.at),S=x=>Math.round(Date.parse(x)/1000);
for(const i of Object.values(raw.y)){if(!i.categoryPath.some(c=>W.has(c.id))||Date.parse(i.endTime)<now)continue;
 const f=i.isFixedPrice,old=i.lastInitPriceNoTax;
 // harga lama hanya sebanding kalau harga sekarang tanpa pajak tambahan
 add({s:"y",id:i.auctionId,t:i.title,p:i.price,a:f?0:1,n:f?undefined:i.bidCount,bn:!f&&i.buyNowPrice>i.price?i.buyNowPrice:undefined,o:f&&old>i.initPriceNoTax&&i.price===i.initPriceNoTax?old:undefined,k:i.isFreeShipping?0:i.hasShippingFee&&i.currentPriceShippingFee!=null?i.currentPriceShippingFee:-1,e:S(i.endTime),l:S(i.startTime)})}
for(const i of Object.values(raw.m)){if(!MC.has(String(i.categoryId)))continue;const a=i.auction;if(a&&Date.parse(a.bidDeadline)<now)continue;
 add({s:"m",id:i.id,sh:i.itemType==="ITEM_TYPE_BEYOND"?1:undefined,t:i.name,p:a?+(a.highestBid&&a.highestBid!=="0"?a.highestBid:i.price):+i.price,a:a?1:0,n:a?+a.totalBid:undefined,k:i.shippingPayerId==="2"?0:i.shippingPayerId==="1"?-2:-1,e:a?S(a.bidDeadline):undefined,l:+i.created})}
for(const i of Object.values(raw.p)){if(!i.category.path.some(c=>c.id===5190||c.id===5192))continue;add({s:"p",id:i.id,t:i.title,p:i.price,a:0,k:0,l:S(i.openTime)})}
writeFileSync("items.json",JSON.stringify(out));
const c={};for(const o of out){const k=[o.s,o.a?"lelang":"tetap",o.b?"borongan":"satuan"].join(" ");c[k]=(c[k]||0)+1}console.log(raw.at,out.length,c,"diskon",out.filter(o=>o.o).length,"ongkir",out.reduce((m,o)=>{const k=o.s+(o.k>0?">0":o.k);m[k]=(m[k]||0)+1;return m},{}));
console.log("diskon contoh",out.filter(o=>o.o).slice(0,5).map(o=>[o.id,o.p,o.o]));
const d={};for(const o of out){const x=new Date((o.a?o.e:o.l)*1e3+7*36e5).toISOString().slice(0,10);(d[x]??=[0,0])[o.a?0:1]++}console.log(Object.entries(d).sort().map(([k,v])=>k+":"+v).join(" "));
console.log("borongan sampel",out.filter(o=>o.b).filter((_,i)=>i%60===0).map(o=>o.s+" "+o.q+" "+o.t.slice(0,60)));
