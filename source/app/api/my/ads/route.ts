import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { proxyBusinessCreate } from "@/features/ownerships/create-proxy";
export function POST(request: Request) { return proxyBusinessCreate(request, "/my/products"); }

export async function GET(request:Request){
 const {cookies}=await import("next/headers");
 const {sessionCookie}=await import("@/features/auth/server-session");
 const {toListings}=await import("@/features/listings/api");
 const headers={"Cache-Control":"no-store"};
 const query=new URL(request.url).searchParams;
 const status=query.get("status")||"ACTIVE",page=query.get("page")||"1";
 if(!["ACTIVE","PENDING","REWORK","REEDIT","CANCELLED","FINISHED","ENTRY"].includes(status)||!/^[1-9]\d*$/.test(page))return Response.json({message:"Status və ya səhifə düzgün deyil."},{status:400,headers});
 const token=(await cookies()).get(sessionCookie)?.value;
 if(!token)return Response.json({message:"Hesabınıza daxil olun."},{status:401,headers});
 try{
  const response=await fetch(`${AXTAR_API_BASE_URL}my/products?${new URLSearchParams({status,page})}`,{headers:{Accept:"application/json",Authorization:`Bearer ${token}`},cache:"no-store",signal:AbortSignal.timeout(15000)});
  const payload=await response.json();
  if(!response.ok||payload.success===false)return Response.json({message:payload.message||"Elanlar yüklənmədi."},{status:[401,403,422,429].includes(response.status)?response.status:502,headers});
  const data=payload.data;
  if(!data?.counts||!Array.isArray(data.products?.data)||!data.products.meta)throw new Error("Invalid products response");
  const products=data.products.data.map((item:{id:number;id_slug:string;status:string;level:string;ad_type?:string;started_at:string;view_count:number;params:{title:string;description:string;price:number;city_id:number;image:string;images?:string[];latitude?:number;longitude?:number}})=>{
   const params=item.params;
   if(!params||!Number.isInteger(item.id)||typeof item.id_slug!=="string"||typeof params.title!=="string")throw new Error("Invalid listing");
   return {...item,...params};
  });
  const listings=await toListings(products);
  const items=listings.map((listing,index)=>{
   const {images,latitude,longitude,view_count}=products[index];
   return {...listing,images,latitude,longitude,views:view_count};
  });
  return Response.json({success:true,data:{counts:data.counts,items,meta:{current_page:data.products.meta.current_page,last_page:data.products.meta.last_page,total:data.products.meta.total}}},{headers});
 }catch{return Response.json({message:"Elanlar yüklənmədi. Yenidən cəhd edin."},{status:502,headers});}
}
