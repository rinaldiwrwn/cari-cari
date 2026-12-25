import {readFileSync,writeFileSync} from "node:fs";
const O=JSON.parse(readFileSync("out.json")),R=JSON.parse(readFileSync("raw.json")),H={headers:{"User-Agent":"Mozilla/5.0","Accept-Language":"ja"}},W=ms=>new Promise(r=>setTimeout(r,ms));
const nanti=Date.now()/1e3+7200,pil=[],amb=(n,f)=>pil.push(...O.filter(o=>!pil.includes(o)&&!o.sh&&(!o.a||o.e>nanti)&&f(o)).sort((a,b)=>(b.n||0)-(a.n||0)||(a.e||0)-(b.e||0)).slice(0,n));
const y=o=>o.s==="y"&&o.a,k=(o,x)=>o.m.includes(x);
amb(16,o=>y(o)&&o.b);amb(8,o=>y(o)&&k(o,"f"));amb(8,o=>y(o)&&k(o,"j"));amb(6,o=>y(o)&&!o.b);
amb(3,o=>o.s==="m"&&k(o,"f"));amb(3,o=>o.s==="m"&&k(o,"j"));amb(4,o=>o.s==="m"&&o.b);amb(2,o=>o.s==="p"&&k(o,"f"));amb(2,o=>o.s==="p"&&k(o,"j"));amb(2,o=>o.s==="p"&&o.b);
const out={},ambil=async(o)=>{
 if(o.s==="m"){const u=[];for(let n=1;n<=20;n++){const x=`https://static.mercdn.net/item/detail/orig/photos/${o.id}_${n}.jpg`;if((await fetch(x,{method:"HEAD"})).status!==200)break;u.push(x)}return u}
 const t=await(await fetch(o.s==="y"?"https://auctions.yahoo.co.jp/jp/auction/"+o.id:"https://paypayfleamarket.yahoo.co.jp/item/"+o.id,H)).text();
 if(o.s==="y")return JSON.parse(t.match(/__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)[1]).props.pageProps.initialState.item.detail.item.img.map(i=>i.image);
 return [...new Set(t.match(/https:\/\/auctions\.c\.yimg\.jp\/[^"\\ ?]+?\/i-img[^"\\ ?]+/g)||[])].slice(0,R.p[o.id].imageCount)};
await Promise.all(["y","m","p"].map(async s=>{for(const o of pil.filter(o=>o.s===s)){try{const u=await ambil(o);if(u.length)out[o.id]=u;else console.log("kosong",o.id)}catch(e){console.log(o.id,e.message)}await W(500)}}));
writeFileSync("galeri.json",JSON.stringify(out));const v=Object.values(out);console.log("lot",v.length,"foto",v.flat().length,"maks",Math.max(...v.map(x=>x.length)));
