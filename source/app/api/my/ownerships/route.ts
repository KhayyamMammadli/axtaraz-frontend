import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { proxyBusinessCreate } from "@/features/ownerships/create-proxy";
export function POST(request: Request) { return proxyBusinessCreate(request, "/my/ownerships"); }

export async function GET(request: Request){
 const {cookies}=await import("next/headers");
 const {sessionCookie}=await import("@/features/auth/server-session");
 const headers={"Cache-Control":"no-store"};
 const token=(await cookies()).get(sessionCookie)?.value;
 if(!token)return Response.json({message:"Hesabınıza daxil olun."},{status:401,headers});
 try{
  const response=await fetch(`${AXTAR_API_BASE_URL}my/ownerships`,{headers:{Accept:"application/json",Authorization:`Bearer ${token}`},cache:"no-store",signal:AbortSignal.timeout(12000)});
  const payload=await response.json();
  if(!response.ok||payload.success===false)throw new Error("Ownerships failed");
  // The API leaves `data` out when the customer has no ownerships yet
  const items=payload.data==null?[]:Array.isArray(payload.data)?payload.data:payload.data?.data;
  if(!Array.isArray(items))throw new Error("Invalid ownerships");
  const detailed = new URL(request.url).searchParams.get("view") === "businesses";
  const data = items.filter(item=>Number.isInteger(item.id)&&typeof item.title==="string").map(item => detailed ? {
    id: item.id, title: item.title, status: item.status, level: item.level, recommended: item.recommended,
    main_image: item.main_image, main_image_full: item.main_image_full, images: item.images,
    products_count: item.products_count, mobile_number: item.mobile_number, slogan: item.slogan,
    category: Number.isInteger(item.category?.id) && typeof item.category.title === "string"
      ? { id: item.category.id, title: item.category.title }
      : null,
    work_day_names: item.work_day_names, slug: item.slug, subdomain: item.subdomain, url: item.url,
    chosen: item.chosen && typeof item.chosen === "object" ? { active: item.chosen.active === true, ends_at: item.chosen.ends_at ?? null } : null,
    // Package of the business: its status comes from the indexed package_status column of the API
    package: item.package && typeof item.package === "object" ? { id: item.package.id ?? null, title: item.package.title ?? null, status: item.package.status ?? null, ends_at: item.package.ends_at ?? null } : null,
  } : {id:item.id,title:item.title});
  return Response.json({data,success:true},{headers});
 }catch{return Response.json({message:"Mağazalar yüklənmədi."},{status:502,headers});}
}
