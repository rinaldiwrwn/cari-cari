import {readFileSync,writeFileSync} from "node:fs";
const raw=JSON.parse(readFileSync("raw.json")),it=JSON.parse(readFileSync("items.json")),tr=JSON.parse(readFileSync("tr.json"));
const L=o=>o.m.some(k=>k!=="s"),pas=o=>o.b||o.a||o.o||L(o);const ada=it.filter(pas),sisa=it.filter(o=>!pas(o)).sort((a,b)=>b.l-a.l);
for(const s of "ymp")ada.push(...sisa.filter(o=>o.s===s).slice(0,170));
// urutan tampil bawaan, supaya foto yang tampil bersama ada di lembar yang sama
const g=o=>o.m.includes("f")?0:o.m.includes("j")?1:2;ada.sort((a,b)=>g(a)-g(b)||(b.b-a.b)||(b.a-a.a)||(a.a?a.e-b.e:b.l-a.l));
const th={};const out=ada.map((o,n)=>{const r=raw[o.s][o.id];const u=o.s==="m"?r.thumbnails?.[0]:o.s==="y"?r.imageUrl:r.thumbnailImageUrl;th[n]=(u||"").replace("w=600&h=600","w=300&h=300");
 const f=o.s==="m"?(r.photos?.[0]?.uri||u):"https://"+(u?.match(/auctions\.c\.yimg\.jp\/images[^?]+/)?.[0]||"");return {...o,i:tr[o.t],f}});
writeFileSync("out.json",JSON.stringify(out));writeFileSync("thumb.json",JSON.stringify(Object.values(th)));console.log(raw.at,out.length,"borongan",out.filter(o=>o.b).length,"lelang",out.filter(o=>o.a).length,"diskon",out.filter(o=>o.o).length,[...new Set(Object.values(th).map(u=>{try{return new URL(u).host}catch{return "kosong"}}))]);
