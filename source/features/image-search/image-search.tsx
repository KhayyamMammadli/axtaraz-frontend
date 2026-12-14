"use client";

import { SearchMark } from "@/components/search-mark";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, ImagePlus, RotateCcw, X } from "lucide-react";
import { searchByPhoto } from "./search";
import { fullCrop, isFullCrop, type Crop } from "./crop";
import { CropEditor } from "./crop-editor";
import styles from "./image-search.module.css";

const maxImageBytes = 20 * 1024 * 1024;

export function ImageSearch({ onOpen, triggerClassName = "", searchFilters }: { onOpen: () => void; triggerClassName?: string; searchFilters?: string }) {
  const router = useRouter();
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const search = useRef<AbortController | null>(null);
  const [preview, setPreview] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [crop, setCrop] = useState<Crop>(fullCrop);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => () => search.current?.abort(), []);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function select(file?: File) {
    if (!file) return;
    search.current?.abort();
    setPending(false);
    setPreview("");
    setFile(null);
    setCrop(fullCrop);
    setError("");
    if (!file.size || !file.type.startsWith("image/") || file.type === "image/svg+xml" || file.size > maxImageBytes) {
      setError("20 MB-dək JPG, PNG, WebP və ya başqa rastr şəkil seç.");
      return;
    }

    setFile(file);
    setPreview(URL.createObjectURL(file));
  }

  // The photo is scanned (animation) while the server looks for similar ads, then the results page opens
  async function runSearch() {
    if (!file || pending) return;
    search.current?.abort();
    const controller = new AbortController();
    search.current = controller;
    setError("");
    setPending(true);
    try {
      const token = await searchByPhoto(file, controller.signal, crop);
      if (controller.signal.aborted) return;
      const params = new URLSearchParams(searchFilters);
      params.set("photo", token);
      router.push(`/full-search?${params}`);
      dialog.current?.close();
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Şəkillə axtarış alınmadı.");
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }

  function clear() {
    search.current?.abort();
    setPending(false);
    setPreview("");
    setFile(null);
    setCrop(fullCrop);
    setError("");
  }

  return <>
    <button type="button" className={`${styles.trigger} ${triggerClassName}`} aria-label="Şəkillə axtar" title="Şəkillə axtar"
      onClick={() => { onOpen(); dialog.current?.showModal(); }}>
      <Camera size={21} aria-hidden="true"/>
    </button>
    <dialog ref={dialog} className={styles.dialog} data-preview={Boolean(preview)} aria-labelledby={titleId} onClose={clear}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className={styles.content}>
        <header className={styles.header}>
          <h2 id={titleId}>Şəkillə axtar</h2>
          <button type="button" aria-label="Bağla" onClick={() => dialog.current?.close()}><X size={21}/></button>
        </header>
        <input ref={input} type="file" accept="image/*" hidden onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = "";
          select(file);
        }}/>
        {preview ? <>
          <div className={styles.scanArea}>
            <CropEditor key={preview} src={preview} crop={crop} onChange={setCrop}
              disabled={pending} onError={() => { clear(); setError("Şəkil açılmadı. Başqa bir şəkil seç."); }}/>
            {pending && <div className={styles.scan} role="status">
              <span className={styles.scanLine} aria-hidden="true"/>
              <b>Oxşar elanlar axtarılır…</b>
            </div>}
          </div>
          <div className={styles.cropActions}>
            <button type="button" className={styles.secondary} disabled={pending} onClick={() => input.current?.click()}><ImagePlus size={17}/> Başqa şəkil</button>
            <button type="button" className={styles.secondary} disabled={pending || isFullCrop(crop)}
              onClick={() => setCrop(fullCrop)}><RotateCcw size={16}/> Bütün şəkil</button>
            <button type="button" className={styles.primary} disabled={pending} onClick={() => void runSearch()}>
              <SearchMark size={17}/> {isFullCrop(crop) ? "Şəkillə axtar" : "Seçilən hissəni axtar"}
            </button>
          </div>
        </> : <button type="button" className={styles.upload} onClick={() => input.current?.click()}
          onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; }}
          onDrop={event => { event.preventDefault(); select(event.dataTransfer.files[0]); }}>
          <ImagePlus size={26} aria-hidden="true"/>
          <span><strong>Şəkil seç</strong><small>və ya şəkli bura sürüklə</small></span>
        </button>}
        {error && <p className={styles.error} role="alert">{error}</p>}
      </div>
    </dialog>
  </>;
}
