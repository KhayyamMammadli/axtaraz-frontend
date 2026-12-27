"use client";

import { PhotoTools, type usePhotoRotation } from "@/features/uploads/photo-editor";
import { Fragment, useRef } from "react";
import { ImagePlus, RefreshCw, X } from "lucide-react";
import { CameraButton } from "@/features/uploads/camera-button";
import { imageSlot, insertPhoto, maxPostImages } from "./article-images";
import styles from "./article-editor.module.css";

export type Picture = { id: string; url: string; name: string; file: File; uploadedName?: string; uploadedTrace?: string };

type Props = {
  rotation: ReturnType<typeof usePhotoRotation>;
  content: string;
  pictures: (Picture | null)[];
  gallerySize: number;
  onChange: (text: string, pictures: (Picture | null)[]) => void;
  prepare: (file: File) => Picture | null;
  release: (picture: Picture) => void;
};

export function ArticleEditor({ rotation, content, pictures, gallerySize, onChange, prepare, release }: Props) {
  const segments = content.split(imageSlot);
  const inputs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const picker = useRef<HTMLInputElement>(null);
  const selection = useRef({ index: 0, cursor: 0, replace: false });
  const count = segments.length - 1;

  /** Remembers where the next photo goes */
  function place(index: number, replace = false) {
    const field = inputs.current[index];
    selection.current = { index, replace, cursor: field?.selectionStart ?? segments[index].length };
  }

  function pick(index: number, replace = false) {
    place(index, replace);
    picker.current?.click();
  }

  function add(file: File) {
    const { index, cursor, replace } = selection.current;
    if (index >= segments.length || (!replace && count + gallerySize >= maxPostImages - 1)) return;
    const picture = prepare(file);
    if (!picture) return;
    const next = [...pictures];
    if (replace) {
      const old = next[index];
      if (old) release(old);
      next[index] = picture;
    } else {
      segments[index] = insertPhoto(segments[index], cursor);
      next.splice(index, 0, picture);
    }
    onChange(segments.join(imageSlot), next);
    if (!replace) requestAnimationFrame(() => {
      const input = inputs.current[index + 1];
      input?.focus();
      input?.setSelectionRange(0, 0);
    });
  }

  function move(from: number, to: number) {
    const next = [...pictures];
    const [picture] = next.splice(from, 1);
    next.splice(to, 0, picture);
    onChange(content, next);
  }

  function remove(index: number) {
    const picture = pictures[index];
    if (picture) release(picture);
    const joined = segments.slice(index, index + 2).filter(Boolean).join("\n\n");
    segments.splice(index, 2, joined);
    onChange(segments.join(imageSlot), pictures.filter((_, i) => i !== index));
  }

  return <section className={styles.editor} aria-label="Məqalə mətni">
    <div className={styles.top}><label htmlFor="article-0">Məqalə mətni <em>*</em></label>
      <small>{(content.length - count).toLocaleString("az-AZ")} simvol</small>
    </div>
    <input hidden ref={picker} type="file" accept="image/jpeg,image/png" aria-label="Mətn üçün şəkil seçin"
      onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) add(file);
      }} />
    <p className={styles.hint}>Kursoru şəklin görünəcəyi yerə qoyun və «Şəkil əlavə et» düyməsinə basın.</p>
    {segments.map((text, i) => <Fragment key={i}>
      <textarea id={"article-" + i} ref={node => { inputs.current[i] = node; }}
        aria-label={i === 0 ? "Məqalə mətni" : i + "-ci şəkildən sonrakı mətn"}
        required={!count} value={text} rows={count ? 3 : 6}
        placeholder={i === 0 ? "Mətni yazın" : "Mətnə davam edin…"}
        onChange={event => {
          segments[i] = event.target.value.replaceAll(imageSlot, "");
          onChange(segments.join(imageSlot), pictures);
        }}/>
      <div className={styles.actions}>
        <button type="button" className={styles.insert} disabled={count + gallerySize >= maxPostImages - 1} onClick={() => pick(i)}>
          <ImagePlus size={17}/>Şəkil əlavə et
        </button>
        <CameraButton className={styles.insert} disabled={count + gallerySize >= maxPostImages - 1}
          onOpen={() => place(i)} onPhoto={add}/>
      </div>
      {i < count && <div className={styles.slot}>
        {pictures[i] ? <img alt={pictures[i]?.name} src={pictures[i]?.url}/> : <p>Şəkli yenidən seçin</p>}
        <div>
          {pictures[i] && <PhotoTools rotation={rotation} item={pictures[i]} move={move} index={i} count={pictures.length}/>}
          <button type="button" onClick={() => pick(i, true)} aria-label={i + 1 + "-ci mətn şəklini dəyiş"}><RefreshCw size={15}/>{pictures[i] ? "Dəyiş" : "Seç"}</button>
          <button type="button" onClick={() => remove(i)} aria-label={i + 1 + "-ci mətn şəklini sil"}><X size={17}/>Sil</button>
        </div>
      </div>}
    </Fragment>)}
    {count + gallerySize >= maxPostImages - 1 && <small>Üz qabığı ilə birlikdə 40 şəkil həddinə çatdınız.</small>}
  </section>;
}
