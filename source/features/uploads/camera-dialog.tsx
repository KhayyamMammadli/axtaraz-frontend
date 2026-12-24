"use client";

import { Camera, RotateCcw, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { photoFromVideo } from "./camera-photo";
import styles from "./camera.module.css";
import { useCameraStream } from "./use-camera-stream";

/** Live camera: take the photo, look at it, then use it or take another one */
export function CameraDialog({ onClose, onPhoto }: { onClose: () => void; onPhoto: (file: File) => void }) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const { video, ready, error, setError, onPlaying, retry } = useCameraStream(1920, 1080);
  const [shot, setShot] = useState<{ file: File; url: string } | null>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => () => { if (shot) URL.revokeObjectURL(shot.url); }, [shot]);

  async function shoot() {
    if (!video.current?.videoWidth) return;
    const file = await photoFromVideo(video.current);
    if (file) setShot({ file, url: URL.createObjectURL(file) });
    else setError("Şəkil çəkilmədi. Yenidən cəhd edin.");
  }

  // React passes the close event on to an outer dialog (photo search), which would clear itself
  return <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId}
    onClose={event => { event.stopPropagation(); if (!dialog.current?.open) onClose(); }}
    onCancel={event => event.stopPropagation()}
    onClick={event => { event.stopPropagation(); if (event.target === event.currentTarget) dialog.current?.close(); }}>
    <div className={styles.content}>
      <header className={styles.header}>
        <h2 id={titleId}>Şəkil çək</h2>
        <button type="button" aria-label="Kameranı bağla" onClick={() => dialog.current?.close()}><X size={21}/></button>
      </header>
      <div className={styles.stage}>
        <video ref={video} hidden={!!shot || !!error} muted playsInline aria-label="Kamera görüntüsü" onPlaying={onPlaying}/>
        {shot && <img src={shot.url} alt="Çəkilmiş şəkil"/>}
        {!shot && error && <p role="alert">{error}</p>}
        {!shot && !error && !ready && <p role="status">Kamera açılır…</p>}
      </div>
      <div className={styles.actions}>
        {shot ? <>
          <button type="button" className={styles.secondary} onClick={() => setShot(null)}><RotateCcw size={16}/>Yenidən çək</button>
          <button type="button" className={styles.primary} onClick={() => { onPhoto(shot.file); dialog.current?.close(); }}>Şəkli istifadə et</button>
        </> : error
          ? <button type="button" className={styles.primary} onClick={retry}>Yenidən cəhd et</button>
          : <button type="button" className={styles.primary} disabled={!ready} onClick={() => void shoot()}><Camera size={18}/>Şəkil çək</button>}
      </div>
    </div>
  </dialog>;
}
