"use client";
import { useEffect, useRef, useState } from "react";
import { ImagePlus, Mic, Pause, Play, Trash2, Smile, Send, X } from "lucide-react";
import styles from "./message-composer.module.css";
import { AudioPreview } from "./audio-preview";
import { maxVoiceSeconds, messageMediaLimits, type MessageAttachment } from "./media";
const emojis=["😀","😊","😂","😍","😎","🤔","😢","😮","👍","👎","👏","🙏","❤️","🔥","🎉","✅","👋","🤝","💯","📍","📞","💬","🛍️","🚗"];
type Media = MessageAttachment & { url: string; duration?: number };
export function MessageComposer({value,onChange,onSend,disabled=false,sending=false}:{value:string;onChange:(value:string)=>void;onSend:(attachment?: MessageAttachment)=>Promise<boolean>;disabled?:boolean;sending?:boolean}) {
 const [emojiOpen,setEmojiOpen]=useState(false);
 const [media,setMedia]=useState<Media|null>(null);
 const [recording,setRecording]=useState(false);
 const [seconds,setSeconds]=useState(0);
 const [voiceActive,setVoiceActive]=useState(false);
 const secondsRef=useRef(0),discarded=useRef(false);
 const [error,setError]=useState("");
 const file=useRef<HTMLInputElement>(null),input=useRef<HTMLTextAreaElement>(null);
 const recorder=useRef<MediaRecorder|null>(null),stream=useRef<MediaStream|null>(null);
 const mounted=useRef(true),starting=useRef(false);
 const pendingVoice=useRef<{ result: Promise<Media | null>; finish: (media: Media | null) => void } | null>(null);
 const submitting=useRef(false);
 const blocked=disabled||sending;
 const canSend=Boolean(media || value.trim() || voiceActive);
 useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;pendingVoice.current?.finish(null);const current=recorder.current;if(current&&current.state!=="inactive")current.stop();stream.current?.getTracks().forEach(track=>track.stop());};},[]);
 useEffect(()=>()=>{if(media)URL.revokeObjectURL(media.url);},[media]);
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
  }catch(error){stream.current?.getTracks().forEach(track=>track.stop());if(mounted.current)setError(error instanceof Error&&error.name==="NotAllowedError"?"Səs yazmaq üçün mikrofona icazə verin.":error instanceof Error?error.message:"Mikrofon açıla bilmədi.");}
  finally{starting.current=false;}
 }
 async function submit() {
  if (blocked || recording || !canSend || submitting.current) return;
  submitting.current = true;
  try {
   setError("");
   const pending = pendingVoice.current;
   const attachment = pending ? await pending.result : media;
   if (!mounted.current || (voiceActive && !attachment)) return;
   if (await onSend(attachment ?? undefined)) discard();
  } finally {
   submitting.current = false;
  }
 }
 function insert(emoji:string){const control=input.current;const start=control?.selectionStart??value.length,end=control?.selectionEnd??value.length;onChange((value.slice(0,start)+emoji+value.slice(end)).slice(0,10000));requestAnimationFrame(()=>{control?.focus();control?.setSelectionRange(start+emoji.length,start+emoji.length);});}
 return <div className={styles.root}>
  {error&&<p role="alert" className={styles.note}>{error}</p>}
  {media&&<div className={styles.preview}>{media.kind==="image"?<img src={media.url} alt={media.file.name}/>:<AudioPreview src={media.url} duration={media.duration} preview/>}<button type="button" aria-label="Əlavəni sil" disabled={sending} onClick={discard}><X size={18}/></button><p className={styles.mediaStatus}><span/>Hələ göndərilməyib</p></div>}
  {voiceActive&&<div className={styles.voiceControls}>
   <button type="button" className={styles.voiceDelete} aria-label="Səs yazısını sil" disabled={sending} onClick={discard}><Trash2 size={20}/></button>
   <div className={styles.voiceTimeline}><span className={recording?styles.liveDot:styles.pausedDot}/><strong>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,"0")}</strong><div className={`${styles.voiceWaves} ${recording?styles.wavesLive:""}`} aria-hidden="true">{Array.from({length:25},(_,i)=><i key={i} style={{height:`${8+(i*13%24)}px`,animationDelay:`${i*45}ms`}}/>)}</div></div>
   <button type="button" disabled={blocked} className={styles.voicePause} aria-label={recording?"Yazıya fasilə ver":"Yazıya davam et"} onClick={()=>recording?pauseRecording():resumeRecording()}>{recording?<Pause size={19}/>:<Play size={19}/>}<span>{recording?"Fasilə":"Davam et"}</span></button>
  </div>}
  {emojiOpen&&<div className={styles.emojis} role="group" aria-label="Emoji seçimi">{emojis.map(emoji=><button type="button" key={emoji} disabled={blocked} aria-label={`${emoji} əlavə et`} onClick={()=>insert(emoji)}>{emoji}</button>)}<button type="button" aria-label="Emoji seçimini bağla" onClick={()=>setEmojiOpen(false)}><X size={18}/></button></div>}
  <div className={styles.row}>
   <input ref={file} type="file" accept="image/*,.heic,.heif,.avif,.jxl" hidden onChange={event=>{const selected=event.target.files?.[0];event.target.value="";if(!selected)return;if(!selected.size||selected.size>messageMediaLimits.image||selected.type==="image/svg+xml"||/\.svg$/i.test(selected.name)){setError("10 MB-dək dəstəklənən şəkil faylı seçin.");return;}setError("");setMedia({url:URL.createObjectURL(selected),kind:"image",file:selected});}}/>
   <button type="button" disabled={blocked||voiceActive} aria-label="Şəkil seç" onClick={()=>file.current?.click()}><ImagePlus size={22}/></button>
   <button type="button" disabled={blocked||voiceActive} aria-label="Səs yazmağa başla" onClick={()=>void record()}><Mic size={22}/></button>
   <div className={styles.text}><textarea ref={input} rows={1} maxLength={10000} disabled={blocked||recording} aria-label="Mesaj yazın" placeholder="Mesaj yazın…" value={value} onChange={event=>onChange(event.target.value)} onKeyDown={event=>{if(event.key==="Escape")setEmojiOpen(false);if(event.key==="Enter"&&!event.shiftKey&&!event.nativeEvent.isComposing){event.preventDefault();void submit();}}}/><button type="button" disabled={blocked||recording} aria-label="Emoji seç" aria-expanded={emojiOpen} onClick={()=>setEmojiOpen(value=>!value)}><Smile size={22}/></button></div>
   <button className={styles.send} type="button" disabled={blocked||recording||!canSend} aria-label={media||voiceActive?"Əlavəni göndər":"Mesajı göndər"} onClick={()=>void submit()}><Send size={21}/></button>
  </div>
 </div>;
}
