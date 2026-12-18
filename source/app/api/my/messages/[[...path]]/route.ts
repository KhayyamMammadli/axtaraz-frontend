import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { cookies } from "next/headers";
import { sessionCookie, trustedOrigin } from "@/features/auth/server-session";
import { maxMessageImages, messageMediaLimits, messageMultiImageLimit } from "@/features/messages/media";
import { failureBody, failureStatus } from "@/features/realtime/proxy-failure";
async function handle(request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const path = (await params).path?.join("/") || "";
  const method = request.method;
  const allowed = method === "GET" ? /^(ws|unread-count|discussions|discussions\/[1-9]\d*(\/messages)?|business\/[1-9]\d*)$/.test(path) : method === "POST" ? path === "" || path === "ignore" || /^discussions\/[1-9]\d*\/star$/.test(path) : method === "DELETE" && /^discussions\/[1-9]\d*$/.test(path);
  const headers = { "Cache-Control": "no-store" };
  if (!allowed) return Response.json({message:"Sorğu düzgün deyil."},{status:404,headers});
  if (method !== "GET" && !trustedOrigin(request)) return Response.json({message:"Sorğu qəbul edilmədi."},{status:403,headers});
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return Response.json({message:"Mesajlara baxmaq üçün hesabınıza daxil olun."},{status:401,headers});
  let body: FormData | string | undefined;
  if (method === "POST" && path === "" && request.headers.get("content-type")?.startsWith("multipart/form-data")) {
    // The largest allowed body: several images (images[]) of 10 MB each
    if (Number(request.headers.get("content-length")) > maxMessageImages * messageMultiImageLimit + 64 * 1024) {
      return Response.json({ message: "Faylın ölçüsü icazə verilən həddi keçir." }, { status: 413, headers });
    }

    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return Response.json({ message: "Mesaj faylı oxunmadı." }, { status: 400, headers });
    }
    // meta_id: an existing discussion, product_id: an ad, business_id: written from a business page
    const key = form.has("meta_id") ? "meta_id" : form.has("business_id") ? "business_id" : "product_id";
    const recipient = form.get(key);
    const caption = form.get("text");
    const kind = form.has("voice") ? "voice" : "image";
    // One file as `voice` / `image` (15 MB), or several images of one message as images[] (10 MB each)
    const several = form.has("images[]");
    const entries = several ? form.getAll("images[]") : [form.get(kind)];
    if (typeof recipient !== "string" || !/^[1-9]\d*$/.test(recipient) ||
        [form.has("meta_id"), form.has("product_id"), form.has("business_id")].filter(Boolean).length !== 1 ||
        [form.has("voice"), form.has("image"), several].filter(Boolean).length !== 1 ||
        entries.length > maxMessageImages ||
        entries.some(entry => !entry || typeof entry === "string" || entry.size === 0) ||
        (caption !== null && (typeof caption !== "string" || caption.length > 10000))) {
      return Response.json({ message: "Mesajı, faylı və söhbəti yoxlayın." }, { status: 422, headers });
    }
    const files = entries as File[];
    const many = files.length > 1;
    if (files.some(file => file.size > (many ? messageMultiImageLimit : messageMediaLimits[kind]))) {
      return Response.json({ message: many ? "Bir neçə şəkil göndərərkən hər şəkil 10 MB-dan böyük ola bilməz." : kind === "image" ? "Şəkil 15 MB-dan böyük ola bilməz." : "Səs faylı 15 MB-dan böyük ola bilməz." }, { status: 422, headers });
    }
    body = new FormData();
    body.set(key, recipient);
    if (many) for (const file of files) body.append("images[]", file);
    else body.set(kind, files[0]);
    if (caption?.trim()) body.set("text", caption.trim());
  } else if (method === "POST" && (path === "" || path === "ignore")) {
    let input;
    try { input=await request.json(); } catch { return Response.json({message:"Məlumatları yoxlayın."},{status:400,headers}); }
    if (!input || typeof input!=="object") return Response.json({message:"Məlumatları yoxlayın."},{status:400,headers});
    if (path === "ignore") {
      if (!Number.isInteger(input.metaId)||input.metaId<1||typeof input.reason!=="string"||input.reason.length>500) return Response.json({message:"Söhbət və səbəbi yoxlayın."},{status:422,headers});
      body=JSON.stringify({metaId:input.metaId,reason:input.reason});
    } else {
      const key=input.meta_id!==undefined?"meta_id":input.business_id!==undefined?"business_id":"product_id";
      if (!Number.isInteger(input[key])||input[key]<1||typeof input.text!=="string"||!input.text.trim()||input.text.length>10000) return Response.json({message:"Mesajı və söhbəti yoxlayın."},{status:422,headers});
      body=JSON.stringify({[key]:input[key],text:input.text.trim()});
    }
  }
  const url=new URL(`${AXTAR_API_BASE_URL}my/messages${path?`/${path}`:""}`);
  const search=new URL(request.url).searchParams;
  for(const key of ["q","type","page"]) { const value=search.get(key); if(value!==null) { if(key==="page"&&!/^[1-9]\d*$/.test(value))return Response.json({message:"Səhifə düzgün deyil."},{status:400,headers});url.searchParams.set(key,value.slice(0,200)); } }
  try {
    const upstream=await fetch(url,{method,headers:{Accept:"application/json",Authorization:`Bearer ${token}`,...(typeof body==="string"?{"Content-Type":"application/json"}:{})},body,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(typeof body==="object"?120000:30000)});
    if (upstream.status === 204) return new Response(null, { status: 204, headers });
    const payload=await upstream.json();
    // A flood penalty (429) or a moderator block (403) keeps its details for the composer
    if(!upstream.ok||payload.success===false)return Response.json(failureBody(payload,upstream.status,"Mesaj xidməti hazırda sorğunu tamamlaya bilmir."),{status:failureStatus(upstream),headers});
    return Response.json(payload,{status:upstream.status===201?201:200,headers});
  } catch {return Response.json({message:"Mesaj xidməti ilə əlaqə qurulmadı."},{status:502,headers});}
}
export { handle as GET, handle as POST, handle as DELETE };
