import { getHomeProducts } from "@/features/home/products-api";
export async function GET(request:Request){
 const query=new URL(request.url).searchParams;
 const offset=Number(query.get("offset")||0),limit=Number(query.get("limit")||10);
 if(!Number.isInteger(offset)||offset<0||offset>100000||![10,25].includes(limit))return Response.json({message:"Sorğu düzgün deyil."},{status:400});
 try{return Response.json(await getHomeProducts(offset,limit));}
 catch{return Response.json({message:"Elanlar yüklənmədi. Yenidən cəhd edin."},{status:502});}
}
