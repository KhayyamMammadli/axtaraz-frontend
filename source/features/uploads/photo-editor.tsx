"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { ImageViewer } from "@/components/image-viewer";
import { usePhotoChecks } from "./use-photo-checks";
import { CircleAlert, Trash2, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, RotateCcw, RotateCw, X } from "lucide-react";
import { PhotoError, rotatePhoto } from "./rotate-photo";
import { useMediaTouch } from "./use-media-touch";
import { useDragReorder } from "./use-drag-reorder";
import { afterPhotoRemoval, mediaOrder, mediaSlots } from "./media-order";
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

function MediaGrid({ children, add, disabled, move }: {
  children: ReactNode[]; add: ReactNode; disabled: boolean; move: (from: number, to: number) => void;
}) {
  const track = useRef<HTMLDivElement>(null);
  useMediaTouch(track, !disabled && children.length > 1, move);
  const [limit, setLimit] = useState(6);
  const [expanded, setExpanded] = useState(false);
  useLayoutEffect(() => {
    const element = track.current!;
    const measure = () => setLimit(getComputedStyle(element).gridTemplateColumns.split(" ").length * 2);
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    measure();
    return () => observer.disconnect();
  }, []);
  const more = children.length + 1 > limit;
  const all = expanded && more;
  return <>
    <div className={s.strip} ref={track} data-overview={all || undefined} role="region" aria-label="Elanın şəkilləri və videosu">
      {all ? children : children.slice(0, limit - 1)}
      {add}
    </div>
    {more && <button type="button" className={s.more} aria-expanded={all} onClick={() => {
      setExpanded(!all);
      if (all) track.current?.scrollIntoView({ block: "nearest" });
    }}>
      {all ? "Yığ" : "Hamısına bax"}{all ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}
    </button>}
  </>;
}

type GridProps<T extends Photo> = {
  items: T[]; change: (next: T[]) => void; remove: (item: T) => void; rotation: Rotation; disabled?: boolean; cover?: boolean;
};

export function PhotoGrid<T extends Photo>({ items, change, remove, rotation, disabled, cover }: GridProps<T>) {
  const locked = disabled || !!rotation.busy;
  const order = useDragReorder(items, change, locked);
  if (!items.length) return null;
  return <div className={s.gallery}>
    <div className={s.grid}>{items.map((item, i) =>
      <div key={item.id} {...order.bind(i, s.tile)} role="group" aria-label={`Şəkil ${i + 1} / ${items.length}`}>
        <button type="button" className={s.picture} disabled={locked || !i}
          aria-label={i ? (cover ? "Ön şəkil et" : "Birinci yerə çək") : (cover ? "Ön şəkil" : "Birinci şəkil")}
          onClick={() => change([item, ...items.filter(photo => photo.id !== item.id)])}>
          <img src={item.url} alt={item.name} draggable={false}/>
          <span>{!i && cover ? "Ön şəkil" : i + 1}</span>
        </button>
        <button type="button" className={s.remove} disabled={locked} aria-label="Şəkli sil" onClick={() => remove(item)}><X size={17}/></button>
        <PhotoTools item={item} rotation={rotation} disabled={disabled} move={order.move} index={i} count={items.length}/>
      </div>)}</div>
    {items.length > 1 && <p role="status">Şəkli birinci yerə çəkmək üçün üzərinə toxunun. Sıranı oxlarla da dəyişə bilərsiniz.</p>}
  </div>;
}

export function ListingPhotoGrid<T extends Photo>({ items, change, remove, rotation, disabled, video, add, cameras }: GridProps<T> & {
  add: ReactNode; cameras: ReactNode;
  video?: { position?: number; change: (position: number) => void; picture: ReactNode; open: () => void; remove: () => void; sound: ReactNode };
}) {
  const [viewer, setViewer] = useState<number | null>(null);
  const warnings = usePhotoChecks(items);
  const [showAll, setShowAll] = useState(false);
  const issues = warnings.flatMap((message, index) => message ? [{message, index}] : []);
  const locked = disabled || !!rotation.busy;
  const slots = mediaSlots(items, video);
  const count = slots.length;
  const order = useDragReorder(slots, next => {
    const { photos, position } = mediaOrder(next);
    change(photos);
    video?.change(position);
  }, locked);
  function move(from: number, to: number) {
    order.move(from, to);
    reveal(to);
  }
  const gallery = useRef<HTMLDivElement>(null);
  function reveal(index: number) {
    requestAnimationFrame(() => gallery.current?.querySelectorAll<HTMLElement>("[role=group]")[index]
      ?.scrollIntoView({ block: "nearest", inline: "nearest" }));
  }
  if (!count) return null;
  function deletePhoto(item: T, slot: number) {
    if (video) video.change(afterPhotoRemoval(video.position, slot));
    remove(item);
  }
  const close = () => setViewer(null);
  return <div className={s.gallery} ref={gallery} data-compact="">
    <MediaGrid add={add} disabled={locked} move={order.move}>
      {slots.map((item, i) => {
        const index = item ? items.indexOf(item) : -1;
        const warning = warnings[index];
        const badge = !i ? (item ? "Ön şəkil" : "Ön video") : "";
        return <div key={item?.id ?? "video"} data-slot={i} {...order.bind(i, s.tile)} role="group"
          aria-label={`${item ? "Şəkil" : "Video"}, sıra nömrəsi ${i+1}`} data-video-tile={item ? undefined : ""} data-cover={!i || undefined}>
          <button type="button" data-handle="" className={s.picture} disabled={locked}
            aria-label={item ? `Şəkli böyüt: ${i+1}` : "Videonu izlə"}
            title={item ? warning || "Şəkli böyüt və düzəlt" : "Videonu izlə və yerini dəyiş"}
            onClick={() => item ? setViewer(index) : video?.open()}>
            {item ? <img loading={i > 5 ? "lazy" : undefined} src={item.url} alt={item.name} draggable={false}/> : video?.picture}
            {badge && <span>{badge}</span>}
            {warning && <i className={s.flag}><CircleAlert size={14}/></i>}
          </button>
          <button className={s.discard} type="button" disabled={locked}
            aria-label={item ? "Şəkli sil" : "Videonu sil"} title={item ? "Şəkli sil" : "Videonu sil"}
            onClick={() => item ? deletePhoto(item, i) : video?.remove()}><X/></button>
          {item ? <>
            <button className={s.left} type="button" title="90° sola çevir" disabled={locked}
              onClick={() => rotation.turn(item, -1)}><RotateCcw/></button>
            <button className={s.right} type="button" title="90° sağa çevir" disabled={locked}
              onClick={() => rotation.turn(item, 1)}><RotateCw/></button>
          </> : video?.sound}
        </div>;
      })}
    </MediaGrid>
    {count > 1 && <p className={s.sortHint}>
      <span>Sıranı dəyişmək üçün basıb saxlayın və sürüşdürün.</span>
      <span>Sıranı dəyişmək üçün şəkli və ya videonu sürükləyin.</span>
    </p>}
    {cameras}
    <div role="status">
      {!!issues.length && <div className={s.warnings}>
        <div className={s.issues}>
          {issues.slice(0,showAll ? undefined : 2).map(({message, index}) =>
            <button key={items[index].id} type="button" onClick={() => setViewer(index)}>
              <img src={items[index].url} alt=""/>{message}<ChevronRight size={16}/>
            </button>)}
        </div>
        {issues.length > 2 && <button type="button" onClick={() => setShowAll(!showAll)} aria-expanded={showAll}>
          {showAll ? "Daha az göstər" : `Daha ${issues.length - 2} xəbərdarlıq`}
        </button>}
      </div>}
    </div>
    {viewer !== null && items.length > 0 && createPortal(
      <ImageViewer title="Şəkillər" images={items.map(item => ({ src: item.url, alt: item.name }))}
        initialIndex={viewer} onClose={close} renderTools={(index, select) => {
          const item = items[index];
          if (!item) return null;
          const slot = slots.indexOf(item);
          function movePhoto(to: number) {
            const next = [...slots];
            next.splice(slot, 1);
            next.splice(to, 0, item);
            move(slot, to);
            select(mediaOrder(next).photos.indexOf(item));
          }
          return <>
            {(rotation.error || warnings[index]) && <div className={s.reason}>{rotation.error || warnings[index]}</div>}
            <div className={s.actions}>
              <PositionControls index={slot} count={count} disabled={locked} move={movePhoto}/>
              <button type="button" title="90° sola çevir" disabled={locked} onClick={() => rotation.turn(item, -1)}><RotateCcw size={19}/></button>
              <button type="button" title="90° sağa çevir" disabled={locked} onClick={() => rotation.turn(item, 1)}><RotateCw size={19}/></button>
              <button type="button" title="Şəkli sil" disabled={locked} onClick={() => {
                close();
                deletePhoto(item, slot);
              }}><Trash2 size={19}/></button>
            </div>
            {count > 1 && <button type="button" className={s.cover} disabled={locked || slot === 0} onClick={() => movePhoto(0)}>
              {slot === 0 ? "Ön şəkil" : "Ön şəkil et"}
            </button>}
          </>;
        }}/>, document.body)}
  </div>;
}

export function PositionControls({ index, count, disabled, move }: {
  index: number; count: number; disabled: boolean; move: (to: number) => void;
}) {
  if (count < 2) return null;
  return <div className={s.position}>
    <button type="button" title="Bir yer əvvələ çək" disabled={disabled || index === 0} onClick={() => move(index-1)}><ChevronLeft size={20}/></button>
    <span aria-live="polite">Sıra {index+1}</span>
    <button type="button" title="Bir yer sonraya çək" disabled={disabled || index === count-1} onClick={() => move(index+1)}><ChevronRight size={20}/></button>
  </div>;
}
