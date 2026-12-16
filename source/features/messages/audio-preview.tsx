"use client";
import { useEffect, useRef, useState } from "react";
import { Mic, Pause, Play } from "lucide-react";
import styles from "./message-composer.module.css";
function clock(value:number){if(!Number.isFinite(value)||value<0)return "0:00";return `${Math.floor(value/60)}:${String(Math.floor(value%60)).padStart(2,"0")}`;}
export function AudioPreview({src,duration:recordedDuration=0,preview=false}:{src:string;duration?:number;preview?:boolean}){
 const audio=useRef<HTMLAudioElement>(null);
 const [playing,setPlaying]=useState(false),[time,setTime]=useState(0),[mediaDuration,setMediaDuration]=useState(0),[error,setError]=useState("");
 const duration = preview && recordedDuration > 0 ? recordedDuration : mediaDuration || recordedDuration;
 useEffect(()=>{setPlaying(false);setTime(0);setMediaDuration(0);setError("");},[src]);
 function updateDuration(event: React.SyntheticEvent<HTMLAudioElement>) {
  const value = event.currentTarget.duration;
  if (Number.isFinite(value) && value > 0) setMediaDuration(value);
 }
 async function toggle(){const player=audio.current;if(!player)return;if(!player.paused){player.pause();return;}try{await player.play();setError("");}catch{setError("Səs açıla bilmədi.");}}
 return <div className={styles.audioPlayer}>
  <audio ref={audio} src={src} preload="metadata" onLoadedMetadata={updateDuration} onDurationChange={updateDuration} onTimeUpdate={()=>setTime(audio.current?.currentTime||0)} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>setPlaying(false)} onError={()=>setError("Səs açıla bilmədi.")}/>
  <button type="button" className={styles.playButton} aria-label={playing?"Səsi dayandır":"Səsi dinlə"} onClick={()=>void toggle()}>{playing?<Pause size={19} fill="currentColor"/>:<Play size={19} fill="currentColor"/>}</button>
  <div className={styles.audioContent}><strong><Mic size={13}/>Səsli mesaj {preview && <span>Önbaxış</span>}</strong><div className={styles.audioTrack}><input type="range" aria-label="Səsin irəliləyişi" min={0} max={duration||1} step={0.1} value={Math.min(time,duration||1)} disabled={!duration} onKeyDown={event => {
    if (!["ArrowRight","ArrowLeft"].includes(event.key) || !audio.current) return;
    event.preventDefault();
    const value = Math.max(0, Math.min(duration, audio.current.currentTime + (event.key === "ArrowRight" ? 5 : -5)));
    audio.current.currentTime = value;
    setTime(value);
  }} onChange={event=>{const value=Number(event.target.value);if(audio.current){audio.current.currentTime=value;setTime(value);}}} style={{background:`linear-gradient(to right,#ff3558 ${duration?time/duration*100:0}%,#e8dfe4 ${duration?time/duration*100:0}%)`}}/><span>{clock(time)} / {clock(duration)}</span></div>{error&&<small role="alert">{error}</small>}</div>
 </div>;
}
