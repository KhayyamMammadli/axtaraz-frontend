"use client";

import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { Camera, ImagePlus, RotateCcw, Search, X } from "lucide-react";
import type { Listing } from "@/features/listings/data";
import { findSimilarListings } from "./search";
import { fullCrop, isFullCrop, type Crop } from "./crop";
import { CropEditor } from "./crop-editor";
import styles from "./image-search.module.css";

const maxImageBytes = 20 * 1024 * 1024;

export function ImageSearch({ onOpen }: { onOpen: () => void }) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const search = useRef<AbortController | null>(null);
  const [preview, setPreview] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [crop, setCrop] = useState<Crop>(fullCrop);
  const [pending, setPending] = useState(false);
  const [results, setResults] = useState<Listing[] | null>(null);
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
    setResults(null);
    setError("");
    if (!file.size || !file.type.startsWith("image/") || file.type === "image/svg+xml" || file.size > maxImageBytes) {
      setError("20 MB-dək JPG, PNG, WebP və ya başqa rastr şəkil seç.");
      return;
    }

    setFile(file);
    setPreview(URL.createObjectURL(file));
  }

  async function runSearch() {
    if (!file || pending) return;
    search.current?.abort();
    const controller = new AbortController();
    search.current = controller;
    setError("");
    setResults(null);
    setPending(true);
    try {
      const matches = await findSimilarListings(file, controller.signal, crop);
      if (!controller.signal.aborted) setResults(matches);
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
    setResults(null);
    setError("");
  }

  return <>
    <button type="button" className={styles.trigger} aria-label="Şəkillə axtar" title="Şəkillə axtar"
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
          <CropEditor key={preview} src={preview} crop={crop} onChange={next => { setCrop(next); setResults(null); }}
            disabled={pending} onError={() => { clear(); setError("Şəkil açılmadı. Başqa bir şəkil seç."); }}/>
          <div className={styles.cropActions}>
            <button type="button" className={styles.secondary} onClick={() => input.current?.click()}><ImagePlus size={17}/> Başqa şəkil</button>
            <button type="button" className={styles.secondary} disabled={pending || isFullCrop(crop)}
              onClick={() => { setCrop(fullCrop); setResults(null); }}><RotateCcw size={16}/> Bütün şəkil</button>
            <button type="button" className={styles.primary} disabled={pending} onClick={() => void runSearch()}>
              <Search size={17}/> {isFullCrop(crop) ? "Şəkillə axtar" : "Seçilən hissəni axtar"}
            </button>
          </div>
        </> : <button type="button" className={styles.upload} onClick={() => input.current?.click()}
          onDragOver={event => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; }}
          onDrop={event => { event.preventDefault(); select(event.dataTransfer.files[0]); }}>
          <ImagePlus size={26} aria-hidden="true"/>
          <span><strong>Şəkil seç</strong><small>və ya şəkli bura sürüklə</small></span>
        </button>}
        {pending && <LoadingSpinner label="Oxşar elanlar axtarılır"/>}
        {error && <p className={styles.error} role="alert">{error}</p>}
        {results && (results.length ? <ul className={styles.results} aria-label="Oxşar elanlar">
          {results.map(listing => <li key={listing.id}>
            <Link href={`/product/${encodeURIComponent(listing.slug)}`} onClick={() => dialog.current?.close()}>
              <img src={listing.image} alt="" loading="lazy"/>
              <strong>{listing.title}</strong><span>{listing.price}</span>
            </Link>
          </li>)}
        </ul> : <p className={styles.status} role="status">Bu şəklə oxşar elan tapılmadı.</p>)}
      </div>
    </dialog>
  </>;
}
