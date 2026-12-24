"use client";

import { Circle, RotateCcw, Square, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import styles from "./camera.module.css";
import { maxVideoSeconds } from "./upload-video";
import { useCameraStream } from "./use-camera-stream";

/** The recorder stops a little late: one second is kept so that the video is never over the limit */
const maxRecordSeconds = maxVideoSeconds - 1;
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** Live camera: record the video, watch it, then use it or record another one */
export function VideoCameraDialog({ onClose, onVideo }: { onClose: () => void; onVideo: (file: File) => void }) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const { video, ready, error, setError, onPlaying, retry } = useCameraStream(1280, 720);
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [clip, setClip] = useState<{ file: File; url: string } | null>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url); }, [clip]);

  // Closed in the middle of a recording: what was recorded is dropped
  useEffect(() => () => {
    const current = recorder.current;
    recorder.current = null;
    if (current && current.state !== "inactive") current.stop();
  }, []);

  useEffect(() => {
    if (!recording) return;
    const started = performance.now();
    const tick = setInterval(() => setSeconds(Math.min(maxRecordSeconds, Math.floor((performance.now() - started) / 1000))), 250);
    const limit = setTimeout(stop, maxRecordSeconds * 1000);
    return () => { clearInterval(tick); clearTimeout(limit); };
  }, [recording]);

  function stop() {
    if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
  }

  function start() {
    const stream = video.current?.srcObject;
    if (!(stream instanceof MediaStream) || recorder.current) return;
    try {
      const mimeType = ["video/mp4", "video/webm"].find(type => MediaRecorder.isTypeSupported(type));
      const current = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 });
      const parts: Blob[] = [];
      current.ondataavailable = event => { if (event.data.size) parts.push(event.data); };
      current.onstop = () => {
        if (recorder.current !== current) return;
        recorder.current = null;
        setRecording(false);
        const type = current.mimeType.startsWith("video/mp4") ? "video/mp4" : "video/webm";
        const file = new File(parts, `kamera-${Date.now()}.${type.slice(6)}`, { type });
        if (file.size) setClip({ file, url: URL.createObjectURL(file) });
        else setError("Video çəkilmədi. Yenidən cəhd edin.");
      };
      current.start();
      recorder.current = current;
      setSeconds(0);
      setRecording(true);
    } catch {
      setError("Video çəkilmədi. Yenidən cəhd edin.");
    }
  }

  // React passes the close event on to an outer dialog, which would react to it too
  return <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}
    onClose={event => { event.stopPropagation(); if (!dialog.current?.open) onClose(); }}
    onCancel={event => event.stopPropagation()}
    onClick={event => {
      event.stopPropagation();
      // A click outside must not throw a recording away
      if (event.target === event.currentTarget && !recording && !clip) dialog.current?.close();
    }}>
    <div className={styles.content}>
      <header className={styles.header}>
        <h2 id={titleId}>Video çək</h2>
        <button type="button" aria-label="Kameranı bağla" onClick={() => dialog.current?.close()}><X size={21}/></button>
      </header>
      <div className={styles.stage}>
        <video ref={video} hidden={!!clip || !!error} muted playsInline aria-label="Kamera görüntüsü" onPlaying={onPlaying}/>
        {clip && <video src={clip.url} controls autoPlay muted playsInline aria-label="Çəkilmiş video"/>}
        {!clip && error && <p role="alert">{error}</p>}
        {!clip && !error && !ready && <p role="status">Kamera açılır…</p>}
        {recording && <p className={styles.timer}><i aria-hidden="true"/>{clock(seconds)} / {clock(maxRecordSeconds)}</p>}
      </div>
      <div className={styles.actions}>
        {clip ? <>
          <button type="button" className={styles.secondary} onClick={() => setClip(null)}><RotateCcw size={16}/>Yenidən çək</button>
          <button type="button" className={styles.primary} onClick={() => { onVideo(clip.file); dialog.current?.close(); }}>Videonu istifadə et</button>
        </> : error
          ? <button type="button" className={styles.primary} onClick={retry}>Yenidən cəhd et</button>
          : recording
            ? <button type="button" className={styles.primary} onClick={stop}><Square size={16} fill="currentColor"/>Dayandır</button>
            : <button type="button" className={styles.primary} disabled={!ready} onClick={start}><Circle size={16} fill="currentColor"/>Çəkməyə başla</button>}
      </div>
    </div>
  </dialog>;
}
