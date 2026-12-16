"use client";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, Mic, Pause, Play, Trash2, Smile, Send, X } from "lucide-react";
import styles from "./message-composer.module.css";
import { AudioPreview } from "./audio-preview";
import { isSupportedImageFile, maxMessageImages, maxVoiceSeconds, messageMediaLimits, messageMultiImageLimit, type MessageAttachment } from "./media";
import { formatCountdown, usePenaltySeconds, useRestriction } from "@/features/realtime/penalty";
const emojis=["😀","😊","😂","😍","😎","🤔","😢","😮","👍","👎","👏","🙏","❤️","🔥","🎉","✅","👋","🤝","💯","📍","📞","💬","🛍️","🚗"];
/** `urls`: one preview link per image (`url` is the first) */
type Media = MessageAttachment & { url: string; urls?: string[]; duration?: number };
/**
 * `allowVoice` / `multipleImages`: the support thread sends text + one image only.
 * `ignoreRestriction`: a customer blocked from messaging can still write to support.
 */
export function MessageComposer({value,onChange,onSend,disabled=false,sending=false,allowVoice=true,multipleImages=true,ignoreRestriction=false}:{value:string;onChange:(value:string)=>void;onSend:(attachment?: MessageAttachment)=>Promise<boolean>;disabled?:boolean;sending?:boolean;allowVoice?:boolean;multipleImages?:boolean;ignoreRestriction?:boolean}) {
 // Flood penalty (HTTP 429 or the `penalty` socket event) and moderator block (403 / `restricted`)
 const penaltySeconds=usePenaltySeconds();
 const activeRestriction=useRestriction();
 const restriction=ignoreRestriction?null:activeRestriction;
 const [emojiOpen,setEmojiOpen]=useState(false);
 const [media,setMedia]=useState<Media|null>(null);
 const [recording,setRecording]=useState(false);
 const [seconds,setSeconds]=useState(0);
 const [voiceActive,setVoiceActive]=useState(false);
 const secondsRef=useRef(0),discarded=useRef(false);
 const [retry,setRetry]=useState(false);
 const [error,setError]=useState("");
 const file=useRef<HTMLInputElement>(null),input=useRef<HTMLTextAreaElement>(null);
 const recorder=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null);
 const mounted=useRef(true),starting=useRef(false);
 const pendingVoice=useRef<{ result: Promise<Media | null>; finish: (media: Media | null) => void } | null>(null);
 const submitting=useRef(false);
 const blocked=disabled||sending||penaltySeconds>0||Boolean(restriction);
 const canSend=Boolean(media || value.trim() || voiceActive);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;pendingVoice.current?.finish(null);const current=recorder.current;if(current&&current.state!=="inactive")current.stop();stream.current?.getTracks().forEach(track=>track.stop());};},[]);
 useEffect(()=>()=>{if(media)(media.urls??[media.url]).forEach(url=>URL.revokeObjectURL(url));},[media]);
 function pickImages(list:FileList|null){
  const selected=Array.from(list??[]);
  if(!selected.length)return;
  // Picking again adds to the images already chosen (several images go as images[] in one message)
  const chosen=multipleImages?[...(media?.kind==="image"?media.files??[media.file]:[]),...selected]:selected.slice(0,1);
  const files=chosen.slice(0,maxMessageImages);
  const limit=files.length>1?messageMultiImageLimit:messageMediaLimits.image;
  if(files.some(item=>!isSupportedImageFile(item,limit))){setError(files.length>1?"Bir neçə şəkil göndərərkən hər şəkil 10 MB-dan böyük ola bilməz.":"15 MB-dək dəstəklənən şəkil faylı seçin.");return;}
  setError(chosen.length>files.length?`Bir mesajda ən çox ${maxMessageImages} şəkil göndərmək olar.`:"");
  previewImages(files);
 }
 function previewImages(files: File[]) {
  if (!files.length) { setMedia(null); return; }
  const urls=files.map(item=>URL.createObjectURL(item));
  setMedia({kind:"image",file:files[0],files:files.length>1?files:undefined,url:urls[0],urls});
 }
 useEffect(()=>{if(!recording)return;const timer=setInterval(()=>{secondsRef.current++;setSeconds(secondsRef.current);if(secondsRef.current>=maxVoiceSeconds)pauseRecording();},1000);return()=>clearInterval(timer);},[recording]);
 useEffect(()=>{if(blocked&&recorder.current?.state==="recording")pauseRecording();},[blocked]);
 function pauseRecording(){
  const current=recorder.current;
  if(current?.state!=="recording")return;
  let finish!: (media: Media | null) => void;
  const result = new Promise<Media | null>(resolve => { finish = resolve; });
  pendingVoice.current = { result, finish };
  current.pause();
  current.requestData();
  stream.current?.getAudioTracks().forEach(track=>{track.enabled=false;});
  setRecording(false);
 }
 function resumeRecording(){const current=recorder.current;if(current?.state!=="paused"||blocked||pendingVoice.current||submitting.current)return;if(secondsRef.current>=maxVoiceSeconds){setError("Bir səsli mesaj maksimum 60 saniyə ola bilər.");return;}setMedia(null);stream.current?.getAudioTracks().forEach(track=>{track.enabled=true;});current.resume();setRecording(true);}
 function discard(){discarded.current=true;pendingVoice.current?.finish(null);pendingVoice.current=null;const current=recorder.current;if(current&&current.state!=="inactive")current.stop();stream.current?.getTracks().forEach(track=>track.stop());setRecording(false);setVoiceActive(false);setMedia(null);setSeconds(0);secondsRef.current=0;}
 async function record(){
  if(starting.current||blocked)return;
  if(recorder.current?.state==="paused"){resumeRecording();return;}
  if(recorder.current?.state==="recording")return;
  discarded.current=false;
  starting.current=true;setError("");
  try{
   if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==="undefined")throw new Error("Bu brauzer səs yazmanı dəstəkləmir. HTTPS bağlantısından istifadə edin.");
   const tracks=await navigator.mediaDevices.getUserMedia({audio:true});
   if(!mounted.current){tracks.getTracks().forEach(track=>track.stop());return;}
   stream.current=tracks;
   const type=["audio/webm;codecs=opus","audio/mp4","audio/webm"].find(value=>MediaRecorder.isTypeSupported(value));
   const current=new MediaRecorder(tracks,type?{mimeType:type}:undefined);recorder.current=current;
   const chunks:BlobPart[]=[];

   current.ondataavailable=event=>{
    if(event.data.size)chunks.push(event.data);
    if(!mounted.current||discarded.current||recorder.current!==current||current.state==="recording")return;

    const pending = pendingVoice.current;
    pendingVoice.current = null;
    const blob = new Blob(chunks, { type: current.mimeType });
    if (!blob.size || blob.size > messageMediaLimits.voice) {
     setError(blob.size ? "Səs faylı 15 MB-dan böyük ola bilməz." : "Səs yazısı boşdur. Yenidən cəhd edin.");
     pending?.finish(null);
     return;
    }
    const extension = blob.type.startsWith("audio/mp4") ? "m4a" : blob.type.startsWith("audio/ogg") ? "ogg" : "webm";
    const file = new File([blob], `voice.${extension}`, { type: blob.type });
    const attachment: Media = { url: URL.createObjectURL(file), kind: "voice", file, duration: Math.max(1, secondsRef.current) };
    setMedia(attachment);
    pending?.finish(attachment);
   };
   current.onstop=()=>{
    tracks.getTracks().forEach(track=>track.stop());
    if(!mounted.current||recorder.current!==current)return;
    pendingVoice.current?.finish(null);
    pendingVoice.current=null;
    setRecording(false);
    setVoiceActive(false);
   };
   current.onerror=()=>{
    tracks.getTracks().forEach(track=>track.stop());
    if(!mounted.current||recorder.current!==current)return;
    pendingVoice.current?.finish(null);
    pendingVoice.current=null;
    setRecording(false);
    setVoiceActive(false);
    setError("Səs yazılmadı. Yenidən cəhd edin.");
   };
   current.start();setMedia(null);setRecording(true);setVoiceActive(true);setSeconds(0);secondsRef.current=0;
  }catch(error){stream.current?.getTracks().forEach(track=>track.stop());if(mounted.current)input.current?.focus();if(mounted.current)setError(error instanceof Error&&error.name==="NotAllowedError"?"Brauzerdə sayt icazələrindən mikrofonu aktivləşdirin və ya mətn yazın.":error instanceof Error?error.message:"Mikrofon açıla bilmədi.");}
  finally{starting.current=false;}
 }
 async function submit() {
  if (blocked || !canSend || submitting.current) return;
  submitting.current = true;
  try {
   setError("");
   // Sending while recording: stop the take here and send what was recorded
   if (recording) pauseRecording();
   const pending = pendingVoice.current;
   const attachment = pending ? await pending.result : media;
   if (!mounted.current || (voiceActive && !attachment)) return;
   const sent = await onSend(attachment ?? undefined);
   if (!mounted.current) return;
   setRetry(!sent);
   if (sent) discard();
  } finally {
   submitting.current = false;
  }
 }
 function insert(emoji:string){const control=input.current;const start=control?.selectionStart??value.length,end=control?.selectionEnd??value.length;onChange((value.slice(0,start)+emoji+value.slice(end)).slice(0,10000));requestAnimationFrame(()=>{control?.focus();control?.setSelectionRange(start+emoji.length,start+emoji.length);});}
 return <div className={styles.root}>
  {error&&<p role="alert" className={styles.note}>{error}</p>}
  {retry && canSend && !sending && <p className={styles.note} role="status">Göndərilmədi. <button type="button" disabled={blocked} onClick={() => void submit()}>Yenidən cəhd et</button></p>}
  {!multipleImages && <p className={styles.note}>Bir şəkil əlavə edə bilərsiniz (15 MB-dək). Şəxsi məlumatları gizlədin.</p>}
  {restriction?<p role="alert" className={styles.penalty}>Mesaj göndərmək məhdudlaşdırılıb{restriction.reason?`: ${restriction.reason}`:"."} <a href="/messages?view=support&ticket=new">Etiraz üçün dəstəyə yaz</a></p>
   :penaltySeconds>0&&<p role="alert" className={styles.penalty}>Çox sürətli göndərirsiniz. <span role="timer" aria-live="off">{formatCountdown(penaltySeconds)} sonra yenidən cəhd edin</span></p>}
  {media&&<div className={styles.preview}>{media.kind==="image"?<div className={styles.thumbs} data-many={(media.urls?.length??1)>1}>{(media.urls??[media.url]).map((url,index)=>{
    const files=media.files??[media.file];
    const current=files[index];
    return <span className={styles.attachment} key={url}>
      <img src={url} alt={current.name}/>
      <small>{(current.size / 1048576).toFixed(2)} / {files.length > 1 ? 10 : 15} MB</small>
      {files.length>1 && <button type="button" disabled={sending} aria-label={current.name+" şəklini sil"} onClick={() => {setError("");previewImages(files.filter((_,i)=>i!==index));}}><X size={15}/></button>}
    </span>;
  })}</div>:<AudioPreview src={media.url} duration={media.duration} preview/>}<button type="button" aria-label="Əlavəni sil" disabled={sending} onClick={discard}><X size={18}/></button><p className={styles.mediaStatus}><span/>Hələ göndərilməyib</p></div>}
  {voiceActive&&<div className={styles.voiceControls}>
   <button type="button" className={styles.voiceDelete} aria-label="Səs yazısını sil" disabled={sending} onClick={discard}><Trash2 size={20}/></button>
   <div className={styles.voiceTimeline}><span className={recording?styles.liveDot:styles.pausedDot}/><strong>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,"0")}</strong><div className={`${styles.voiceWaves} ${recording?styles.wavesLive:""}`} aria-hidden="true">{Array.from({length:25},(_,i)=><i key={i} style={{height:`${8+(i*13%24)}px`,animationDelay:`${i*45}ms`}}/>)}</div></div>
   <button type="button" disabled={blocked} className={styles.voicePause} aria-label={recording?"Yazıya fasilə ver":"Yazıya davam et"} onClick={()=>recording?pauseRecording():resumeRecording()}>{recording?<Pause size={19}/>:<Play size={19}/>}<span>{recording?"Fasilə":"Davam et"}</span></button>
   <button type="button" disabled={blocked} className={styles.voiceSend} aria-label="Səsli mesajı göndər" onClick={()=>void submit()}><Send size={18}/><span>Göndər</span></button>
  </div>}
  {emojiOpen&&<div className={styles.emojis} role="group" aria-label="Emoji seçimi">{emojis.map(emoji=><button type="button" key={emoji} disabled={blocked} aria-label={`${emoji} əlavə et`} onClick={()=>insert(emoji)}>{emoji}</button>)}<button type="button" aria-label="Emoji seçimini bağla" onClick={()=>setEmojiOpen(false)}><X size={18}/></button></div>}
  {value.length > 0 && <small className={styles.note}>Shift + Enter ilə yeni sətir{value.length >= 9000 ? " · "+value.length+" / 10 000" : ""}</small>}
  <div className={styles.row}>
   <input ref={file} type="file" accept="image/*,.heic,.heif,.avif,.jxl" multiple={multipleImages} hidden onChange={event=>{const list=event.target.files;pickImages(list);event.target.value="";}}/>
   <button type="button" disabled={blocked||voiceActive} aria-label={multipleImages?"Şəkil seç (bir neçə şəkil seçmək olar)":"Şəkil seç"} onClick={()=>file.current?.click()}><ImagePlus size={22}/></button>
   {allowVoice&&<button type="button" disabled={blocked||voiceActive} aria-label="Səs yazmağa başla" onClick={()=>void record()}><Mic size={22}/></button>}
   <div className={styles.text}><textarea ref={input} rows={1} maxLength={10000} disabled={blocked||recording} aria-label="Mesaj yazın" placeholder="Mesaj yazın…" value={value} onChange={event=>onChange(event.target.value)} onKeyDown={event=>{if(event.key==="Escape")setEmojiOpen(false);if(event.key==="Enter"&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();void submit();}}}/><button type="button" disabled={blocked||recording} aria-label="Emoji seç" aria-expanded={emojiOpen} onClick={()=>setEmojiOpen(value=>!value)}><Smile size={22}/></button></div>
   <button className={styles.send} type="button" disabled={blocked||!canSend} aria-label={media||voiceActive?"Əlavəni göndər":"Mesajı göndər"} onClick={()=>void submit()}><Send size={21}/></button>
  </div>
 </div>;
}
