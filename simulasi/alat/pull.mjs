import {mercari,paypay,yahoo} from "./src.mjs";import {writeFileSync} from "node:fs";
const W=ms=>new Promise(r=>setTimeout(r,ms)),t0=Date.now(),raw={y:{},m:{},p:{}};
const R=async f=>{for(let k=0;k<3;k++)try{return await f()}catch(e){console.log("ulang",e.message);await W(1500)}throw Error("gagal 3x")};
const T=async(n,f)=>{try{await f()}catch(e){console.log(n,e.message)}};
await Promise.all([T("y",async()=>{
 const jobs=[["SEIKO まとめ",{s1:"end",o1:"a"},13],["SEIKO",{s1:"bids",o1:"a"},6],["SEIKO",{s1:"end",o1:"a",fixed:"1"},6],["SEIKO",{s1:"new",o1:"d",fixed:"1"},2],["Favre Leuba",{},2],["ファーブルルーバ",{},1],["JUVENIA",{},2],["ジュベニア",{},2]];
 for(const [q,o,n] of jobs)for(let k=0;k<n;k++){const j=await R(()=>yahoo(q,{...o,b:String(k*100+1)}));j.items.forEach(i=>raw.y[i.auctionId]=i);await W(600);if(j.items.length<100)break}}),
T("m",async()=>{for(const [q,n] of [["SEIKO 腕時計",5],["SEIKO まとめ 腕時計",4],["Favre Leuba",1],["ファーブルルーバ",1],["JUVENIA",2],["ジュベニア 時計",2]]){let tok="";for(let k=0;k<n;k++){const j=await R(()=>mercari(q,{pageToken:tok}));j.items.forEach(i=>raw.m[i.id]=i);tok=j.meta.nextPageToken;if(!tok)break;await W(600)}}}),
T("p",async()=>{for(const [q,n] of [["SEIKO 腕時計",5],["SEIKO まとめ",3],["Favre Leuba",1],["ファーブルルーバ",1],["JUVENIA",1],["ジュベニア",1]])for(let k=0;k<n;k++){const j=await R(()=>paypay(q,k*100));j.items.forEach(i=>raw.p[i.id]=i);if(j.items.length<100)break;await W(600)}})]);
raw.at=new Date().toISOString();writeFileSync("raw.json",JSON.stringify(raw));
console.log((Date.now()-t0)/1e3,"dtk",Object.entries(raw).map(([k,v])=>k+":"+Object.keys(v).length).join(" "));
