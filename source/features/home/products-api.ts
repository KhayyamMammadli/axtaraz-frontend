import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { toListing } from "@/features/listings/api";
import type { Listing } from "@/features/listings/data";
export type HomeProducts={items:Listing[];total:number;nextOffset:number};
export async function getHomeProducts(offset=0,limit=25):Promise<HomeProducts>{
 async function page(number:number){
  const response=await fetch(`${AXTAR_API_BASE_URL}products?page=${number}`,{headers:{Accept:"application/json"},next:{revalidate:60},signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw new Error("Elanlar yüklənmədi.");
  const payload=await response.json();
  if(payload.success!==true||!Array.isArray(payload.data)||!Number.isInteger(payload.meta?.per_page)||payload.meta.per_page<1||!Number.isInteger(payload.meta?.total)||payload.meta.total<0)throw new Error("Elan cavabı düzgün deyil.");
  return payload;
 }
 const first=await page(1),size=first.meta.per_page,total=first.meta.total;
 if(offset>=total)return {items:[],total,nextOffset:offset};
 const start=Math.floor(offset/size)+1,end=Math.ceil(Math.min(offset+limit,total)/size);
 const pages=await Promise.all(Array.from({length:end-start+1},(_,index)=>start+index).map(number=>number===1?Promise.resolve(first):page(number)));
 const products=pages.flatMap(payload=>payload.data).slice(offset%size,offset%size+limit);
 const items:Listing[]=products.map(toListing);
 return {items,total,nextOffset:offset+products.length};
}
