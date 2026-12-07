"use client";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { LoadingSpinner } from "@/components/loading-spinner";
import styles from "./login.module.css";

const axtarSiteKey = "6LejxmomAAAAAHCdw7PDJAnbuXJVOBsLhSfS3Fk0";
type CaptchaApi={render:(node:HTMLElement,options:{sitekey:string;callback:(token:string)=>void;"expired-callback":()=>void;"error-callback":()=>void})=>number;reset:(id:number)=>void;ready:(callback:()=>void)=>void};
declare global{interface Window{grecaptcha?:CaptchaApi}}
export function Recaptcha({onToken,resetVersion,purpose="register"}:{onToken:(token:string)=>void;resetVersion:number;purpose?:"register"|"recovery"}){
 const root=useRef<HTMLDivElement>(null),widget=useRef<number|null>(null),callback=useRef(onToken);
 callback.current=onToken;
 const [ready,setReady]=useState(false),[error,setError]=useState("");
 const [siteKey, setSiteKey] = useState<string | null>(null);
 useEffect(() => {
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(window.location.hostname);
  setSiteKey(process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY?.trim() || (loopback ? "" : axtarSiteKey));
 }, []);
 useEffect(()=>{if(!ready || !siteKey)return;
  let active=true;window.grecaptcha?.ready(()=>{if(!active||!root.current||widget.current!==null)return;try{widget.current=window.grecaptcha!.render(root.current,{sitekey:siteKey,callback:token=>{setError("");callback.current(token);},"expired-callback":()=>{callback.current("");setError("Captcha təsdiqinin vaxtı bitdi. Yenidən təsdiqləyin.");},"error-callback":()=>{callback.current("");setError("Captcha yüklənmədi. İnternet bağlantısını yoxlayın.");}});}catch{setError("Captcha açıla bilmədi. Səhifəni yeniləyin.");}});return()=>{active=false;};},[ready,siteKey]);
 useEffect(()=>{if(widget.current!==null){window.grecaptcha?.reset(widget.current);callback.current("");}},[resetVersion]);
 if (siteKey === null) return null;
 if (siteKey === "") {
  return (
    <div className={styles.registerCaptcha}>
      <p role="status">Lokal reCAPTCHA açarı konfiqurasiya edilməyib. <a href={purpose === "recovery" ? "https://axtar.az/forgot-password" : "https://axtar.az/register"}>Axtar.az-da davam edin</a>.</p>
    </div>
  );
 }
 return <div className={styles.registerCaptcha}><Script id="register-recaptcha" src="https://www.google.com/recaptcha/api.js?render=explicit&hl=az" strategy="afterInteractive" onReady={()=>setReady(true)} onError={()=>{callback.current("");setError("Captcha yüklənmədi. Səhifəni yeniləyin.");}}/><div ref={root}/>{!ready&&!error&&<LoadingSpinner label="Captcha yüklənir"/>}{error&&<p role="alert">{error}</p>}</div>;
}
