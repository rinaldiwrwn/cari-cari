import {makeDpop} from "./dpop.mjs";
const UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const API="https://api.mercari.jp/v2/entities:search";
export async function mercari(keyword,{pageToken="",categoryId=[]}={}){
 const body={userId:"",pageSize:120,pageToken,searchSessionId:crypto.randomUUID().replace(/-/g,""),indexRouting:"INDEX_ROUTING_UNSPECIFIED",thumbnailTypes:[],searchCondition:{keyword,excludeKeyword:"",sort:"SORT_CREATED_TIME",order:"ORDER_DESC",status:["STATUS_ON_SALE"],sizeId:[],categoryId,brandId:[],sellerId:[],priceMin:0,priceMax:0,itemConditionId:[],shippingPayerId:[],shippingFromArea:[],shippingMethod:[],colorId:[],hasCoupon:false,attributes:[],itemTypes:[],skuIds:[]},defaultDatasets:["DATASET_TYPE_MERCARI","DATASET_TYPE_BEYOND"],serviceFrom:"suruga",withItemBrand:true,withItemSize:false,withItemPromotions:true,withItemSizes:true,withShopname:false,withAuction:true};
 const r=await fetch(API,{method:"POST",headers:{DPoP:await makeDpop(API,"POST"),"X-Platform":"web","Content-Type":"application/json; charset=utf-8",Accept:"application/json","User-Agent":UA},body:JSON.stringify(body)});
 if(!r.ok)throw Error("mercari "+r.status);return r.json()}
export async function paypay(query,offset=0){
 const r=await fetch("https://paypayfleamarket.yahoo.co.jp/api/v1/search?"+new URLSearchParams({query,results:"100",offset:String(offset),sort:"openTime",order:"desc",itemStatus:"open"}),{headers:{Accept:"application/json","User-Agent":UA}});
 if(!r.ok)throw Error("paypay "+r.status);return r.json()}
export async function yahoo(p,extra={}){
 const r=await fetch("https://auctions.yahoo.co.jp/search/search?"+new URLSearchParams({p,auccat:"23140",n:"100",b:"1",...extra}),{headers:{"Accept-Language":"ja","User-Agent":UA}});
 const m=(await r.text()).match(/__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);return JSON.parse(m[1]).props.pageProps.initialState.search.items.listing}
