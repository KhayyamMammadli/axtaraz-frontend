"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, ScanLine } from "lucide-react";
import { VideoPlayer } from "@/components/video-player";
import { photoFromVideo } from "./camera-photo";
import s from "./video-frame-picker.module.css";

function clock(time: number) {
  const ticks = Math.round(time * 100);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${Math.floor(ticks / 6000)}:${two(Math.floor(ticks / 100) % 60)},${two(ticks % 100)}`;
}

type Props = {
  src: string;
  poster?: string;
  frameTime?: number;
  onSelect?: (image: File | undefined, time: number) => void;
};

export function VideoFramePicker({ src, poster, frameTime, onSelect }: Props) {
  const player = useRef<HTMLVideoElement>(null);
  const [editing, setEditing] = useState(false);
  const [duration, setDuration] = useState(0);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(0);

  useEffect(() => {
    const dialog = player.current?.closest("dialog");
    function reset() {
      request.current++;
      setSaving(false);
      setEditing(false);
      setError("");
    }
    dialog?.addEventListener("close", reset);
    return () => dialog?.removeEventListener("close", reset);
  }, []);

  // Match VideoProcessor::posterTime, including the last decodable frame.
  const lastFrame = Math.max(0, duration - 0.1);
  function seek(seconds: number) {
    const video = player.current!;
    video.pause();
    const target = Math.max(0, Math.min(seconds, lastFrame));
    video.currentTime = target;
    setTime(target);
    setReady(!video.seeking && video.readyState >= 2);
  }

  async function capture() {
    const video = player.current!;
    video.pause();
    if (!onSelect || saving || video.seeking || video.readyState < 2 || !video.videoWidth) return;
    const id = ++request.current;
    setSaving(true);
    setError("");
    const selected = video.currentTime;
    try {
      if (selected > lastFrame + .001) {
        seek(lastFrame);
        if (video.seeking) await new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => { video.removeEventListener("seeked", done); reject(); }, 4000);
          function done() { clearTimeout(timeout); resolve(); }
          video.addEventListener("seeked", done, { once: true });
        });
      }
      if (request.current !== id) return;
      const image = await photoFromVideo(video);
      if (!image) throw new Error();
      if (request.current === id && player.current === video && video.closest("dialog")?.open) onSelect(image, Math.min(selected, lastFrame));
    } catch {
      setError("Kadr saxlanmadı. Videonu cihazdan yenidən seçin.");
    } finally {
      if (request.current === id) setSaving(false);
    }
  }

  return <div className={s.player} data-editing={editing || undefined}>
    <VideoPlayer videoRef={player} src={src} poster={poster} controls={!editing} preload="none"
      aria-label="Elanın videosu"
      onLoadedMetadata={e => {
        const length = e.currentTarget.duration;
        if (Number.isFinite(length) && length > 0) setDuration(length);
      }}
      onLoadedData={e => setReady(!e.currentTarget.seeking)}
      onSeeking={() => setReady(false)}
      onSeeked={e => setReady(!e.currentTarget.seeking && e.currentTarget.readyState >= 2)}
      onCanPlay={e => setReady(!e.currentTarget.seeking)}
      onTimeUpdate={e => { if (editing && !e.currentTarget.seeking) setTime(e.currentTarget.currentTime); }}
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
      onError={() => setError("Video açılmadı. Faylı yenidən seçin.")}/>
    {onSelect && <button type="button" className={s.cover} aria-expanded={editing}
      disabled={!duration || saving} onClick={() => {
        if (!editing) seek(player.current!.currentTime);
        setError("");
        setEditing(!editing);
      }}>
      {frameTime !== undefined ? <Check size={16}/> : <ScanLine size={16}/>}Üz qabığı
    </button>}
    {editing && <div className={s.editor}>
      <input type="range" min={0} max={lastFrame} step="0.01" value={time}
        aria-label="Kadrın vaxtı" aria-valuetext={clock(time)} disabled={saving}
        onChange={e => seek(e.currentTarget.valueAsNumber)}/>
      <div className={s.controls}>
        <button type="button" disabled={saving} aria-label={playing ? "Dayandır" : "Oynat"}
          onClick={() => {
            const video = player.current!;
            if (video.paused) void video.play().catch(() => setError("Vaxtı sürüşdürərək kadr seçin."));
            else video.pause();
          }}>{playing ? <Pause size={18}/> : <Play size={18}/>}</button>
        <span>{clock(time)} / {clock(duration)}</span>
        <button type="button" disabled={time <= 0 || saving} aria-label="0,01 saniyə geri" onClick={() => seek(time - .01)}><ChevronLeft size={20}/></button>
        <button type="button" disabled={time >= lastFrame || saving} aria-label="0,01 saniyə irəli" onClick={() => seek(time + .01)}><ChevronRight size={20}/></button>
      </div>
      <div className={s.actions}>
        {frameTime !== undefined && <button type="button" disabled={saving} onClick={() => onSelect?.(undefined, 0)}>
          <RotateCcw size={15}/>Kadrı sil
        </button>}
        <button type="button" className={s.save} disabled={!ready || saving} onClick={capture}>
          <Check size={17}/>{saving ? "Saxlanılır…" : "Üz qabığı et"}
        </button>
      </div>
    </div>}
    {error && <p role="alert">{error}</p>}
  </div>;
}
