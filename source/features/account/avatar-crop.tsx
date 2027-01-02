"use client";

import { useEffect, useRef, useState } from "react";
import { useAccountDialog } from "./use-account-dialog";
import styles from "./account-cabinet.module.css";

export function AvatarCrop({ file, cancel, confirm }: {
  file: File;
  cancel: () => void;
  confirm: (file: File) => void;
}) {
  const dialog = useAccountDialog();
  const preview = useRef<HTMLCanvasElement>(null);
  const [source, setSource] = useState<HTMLImageElement>();
  const [zoom, setZoom] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => setSource(image);
    image.onerror = () => setError("Şəkli oxumaq olmadı. Başqa şəkil seçin.");
    image.src = url;
    return () => { image.onload = image.onerror = null; URL.revokeObjectURL(url); };
  }, [file]);
  useEffect(() => {
    const canvas = preview.current;
    if (!source || !canvas) return;
    const side = Math.min(source.width, source.height) / zoom;
    const context = canvas.getContext("2d");
    if (!context) { setError("Şəklin önizləməsi açılmadı."); return; }
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(source, (source.width - side)/2, (source.height - side)/2, side, side, 0, 0, canvas.width, canvas.height);
  }, [source, zoom]);
  function save() {
    if (!preview.current || !source || busy || error) return;
    setBusy(true);
    preview.current.toBlob(blob => {
      if (!dialog.current?.open) return;
      setBusy(false);
      if (!blob) { setError("Şəkli hazırlamaq olmadı."); return; }
      confirm(new File([blob], "avatar.png", { type: "image/png" }));
    }, "image/png");
  }
  return <dialog ref={dialog} className={styles.profileDialog} aria-label="Profil şəklini kəs" onCancel={cancel}>
    <h2>Profil şəklini kəs</h2>
    <canvas ref={preview} aria-label="Dairəvi önizləmə" width={640} height={640}
      style={{ display:"block", width:"min(240px, 100%)", borderRadius:"50%", margin:"16px auto" }}/>
    {error && <p role="alert">{error}</p>}
    <label>Miqyas <input type="range" min="1" max="3" step=".05" value={zoom}
      disabled={!source || busy} onChange={event => setZoom(Number(event.target.value))}/></label>
    <button type="button" className={styles.profileAction} onClick={save} disabled={!source || busy || !!error}>Yadda saxla</button>
    <button type="button" className={styles.profileAction} onClick={cancel}>Ləğv et</button>
  </dialog>;
}
