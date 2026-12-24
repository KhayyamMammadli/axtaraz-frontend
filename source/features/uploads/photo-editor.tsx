"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, RotateCw, X } from "lucide-react";
import { PhotoError, rotatePhoto } from "./rotate-photo";
import { useDragReorder } from "./use-drag-reorder";
import s from "./photo-editor.module.css";

type Photo = { id: string; url: string; name: string; file?: File };
type LocalPhoto = Photo & { file: File };

export function usePhotoRotation(
  pictures: (Photo | null)[],
  replace: (before: Photo, after: LocalPhoto) => void,
  maxBytes: number,
  minBytes = 0,
) {
  const [busy, setBusy] = useState("");
  const [failure, setFailure] = useState<{ id: string; message: string }>();
  const latest = useRef<{ pictures: (Photo | null)[]; replace: typeof replace } | null>(null);
  useLayoutEffect(() => {
    latest.current = { pictures, replace };
    return () => { latest.current = null; };
  });
  async function turn(item: Photo, direction: -1 | 1) {
    if (busy) return;
    setBusy(item.id);
    setFailure(undefined);
    try {
      let file = item.file;
      if (!file) {
        const response = await fetch(item.url, { credentials: "omit" });
        if (!response.ok) throw new Error();
        const blob = await response.blob();
        if (!["image/png", "image/jpeg"].includes(blob.type) || blob.size > maxBytes) throw new Error();
        file = new File([blob], item.name, { type: blob.type });
      }
      const rotated = await rotatePhoto(file, direction, maxBytes, minBytes);
      const state = latest.current;
      if (!state?.pictures.some(p => p?.id === item.id && p.url === item.url)) return;
      // A fresh upload must never reuse a stored filename or an old upload trace.
      state.replace(item, { id: crypto.randomUUID(), url: URL.createObjectURL(rotated), name: item.name, file: rotated });
    } catch (cause) {
      if (latest.current) setFailure({ id: item.id, message: cause instanceof PhotoError
        ? cause.message : "Şəkli çevirmək mümkün olmadı. JPG və ya PNG faylını yenidən seçin." });
    } finally {
      if (latest.current) setBusy("");
    }
  }
  const error = failure && pictures.some(item => item?.id === failure.id) ? failure.message : "";
  return { busy, turn, error };
}

type Rotation = ReturnType<typeof usePhotoRotation>;
type Tools = { rotation: Rotation; item: Photo; disabled?: boolean };

export function PhotoTools({ rotation, item, disabled, move, index = 0, count = 1 }: Tools & {
  move?: (from: number, to: number) => void; index?: number; count?: number;
}) {
  const locked = disabled || !!rotation.busy;
  return <div className={s.tools} aria-busy={rotation.busy === item.id}>
    {move && count > 1 && <button type="button" title="Bir yer əvvələ çək" disabled={locked || index === 0}
      onClick={() => move(index, index - 1)}><ChevronLeft size={19}/></button>}
    <button type="button" title="90° sola çevir" disabled={locked} onClick={() => rotation.turn(item, -1)}><RotateCcw size={17}/></button>
    <button type="button" title="90° sağa çevir" disabled={locked} onClick={() => rotation.turn(item, 1)}><RotateCw size={17}/></button>
    {move && count > 1 && <button type="button" title="Bir yer sonraya çək" disabled={locked || index === count - 1}
      onClick={() => move(index, index + 1)}><ChevronRight size={19}/></button>}
  </div>;
}

export function PhotoGrid<T extends Photo>({ items, change, remove, rotation, disabled, cover }: {
  items: T[]; change: (next: T[]) => void; remove: (item: T) => void; rotation: Rotation; disabled?: boolean; cover?: boolean;
}) {
  const locked = disabled || !!rotation.busy;
  const order = useDragReorder(items, change, locked);
  if (!items.length) return null;
  return <div className={s.gallery}>
    <div className={s.grid}>
      {items.map((item, i) => <div key={item.id} {...order.bind(i, s.tile)} role="group" aria-label={`Şəkil ${i + 1} / ${items.length}`}>
        <button type="button" className={s.picture} disabled={locked || !i}
          aria-label={i ? (cover ? "Ön şəkil et" : "Birinci yerə çək") : (cover ? "Ön şəkil" : "Birinci şəkil")}
          onClick={() => order.move(i, 0)}>
          <img src={item.url} alt={item.name} draggable={false}/>
          <span>{!i && cover ? "Ön şəkil" : i + 1}</span>
        </button>
        <button type="button" className={s.remove} disabled={locked} aria-label="Şəkli sil" onClick={() => remove(item)}><X size={17}/></button>
        <PhotoTools item={item} rotation={rotation} disabled={disabled} move={order.move} index={i} count={items.length}/>
      </div>)}
    </div>
    {items.length > 1 && <p>Şəkli birinci yerə çəkmək üçün üzərinə toxunun. Sıranı oxlarla da dəyişə bilərsiniz.</p>}
  </div>;
}
