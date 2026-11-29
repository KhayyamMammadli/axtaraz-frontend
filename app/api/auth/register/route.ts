import { authFailure, authRequest, otpPublicData } from "@/features/auth/upstream";
import { trustedOrigin } from "@/features/auth/server-session";
import { mobileNumberPattern } from "@/features/auth/phone";
export async function POST(request:Request){
 const headers={"Cache-Control":"no-store"};
 if(!trustedOrigin(request))return Response.json({message:"Sorğu qəbul edilmədi."},{status:403,headers});
 let input;
 try{input=await request.json();}catch{return Response.json({message:"Məlumatları yoxlayın."},{status:400,headers});}
 if(!input||typeof input!=="object")return Response.json({message:"Məlumatları yoxlayın."},{status:400,headers});
 const errors:Record<string,string[]>={};
 for(const key of ["name","last_name","email","mobile_number","password","password_confirmation"])if(typeof input[key]!=="string"||!input[key].trim())errors[key]=["Bu sahəni doldurun."];
 if(typeof input.mobile_number==="string"&&!mobileNumberPattern.test(input.mobile_number))errors.mobile_number=["Nömrəni (050) 000-00-00 formatında daxil edin."];
 if(typeof input.email==="string"&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)||input.email.length>254))errors.email=["E-poçt ünvanını yoxlayın."];
 if(typeof input.password==="string"&&(input.password.length<8||input.password.length>1024))errors.password=["Şifrə ən azı 8 simvol olmalıdır."];
 if(input.password!==input.password_confirmation)errors.password_confirmation=["Şifrələr eyni deyil."];
 if(["name","last_name"].some(key=>typeof input[key]==="string"&&input[key].length>100))errors.name=["Ad və soyad 100 simvoldan çox olmamalıdır."];
 if(Object.keys(errors).length)return Response.json({message:"Məlumatları yoxlayın.",errors},{status:422,headers});
 const body={mobile_number:input.mobile_number,email:input.email.trim(),name:input.name.trim(),last_name:input.last_name.trim(),password:input.password,password_confirmation:input.password_confirmation};
 try{
  const { response, payload } = await authRequest("register", body);
  if (!response.ok || payload?.success !== true) {
    return authFailure(response.ok && !payload ? 502 : response.status, "Qeydiyyat alınmadı.", payload);
  }
  return Response.json({
    success: true,
    verificationRequired: payload.data?.verification_required === true,
    ...otpPublicData(payload),
    message: typeof payload.message === "string" ? payload.message : "Qeydiyyat sorğusu qəbul edildi.",
  }, { status: 201, headers });
 }catch{return authFailure(502,"Qeydiyyat xidməti ilə əlaqə qurulmadı. Yenidən cəhd edin.");}
}
