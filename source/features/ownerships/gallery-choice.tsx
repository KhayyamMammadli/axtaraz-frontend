import { ImagePlus, X } from "lucide-react";
import type { Picture } from "./business-form";
import { pictureKey } from "./section-options";
import s from "./business-form.module.css";

/** Pictures a section row can use: the gallery, the ones already saved with sections, and new files */
export type SectionPhotos = {
  gallery: Picture[];
  saved: Picture[];
  /** Checks the file and keeps it with the form; undefined when it can't be used (the form shows why) */
  add: (file: File) => string | undefined;
};

export function findPhoto(photos: SectionPhotos, key?: string) {
  return key ? [...photos.gallery, ...photos.saved].find(picture => pictureKey(picture) === key) : undefined;
}

export function GalleryChoice({ photos, value, change, label }: {
  photos: SectionPhotos; value?: string; change: (key: string) => void; label: string;
}) {
  const photo = findPhoto(photos, value);
  return <div className={s.photoChoice}>
    <span>{label}</span>
    {photo ? <div className={s.photoPicked}>
      <img src={photo.url} width={72} height={54} alt={label}/>
      <button type="button" aria-label={label + " · sil"} onClick={() => change("")}><X size={15}/>Sil</button>
    </div> : <div className={s.photoTools}>
      <label className={s.photoFile}><ImagePlus size={16} aria-hidden="true"/>Şəkil yüklə
        <input type="file" accept="image/jpeg,image/png" aria-label={label + " · yüklə"} onChange={event => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          const key = file && photos.add(file);
          if (key) change(key);
        }}/>
      </label>
      {photos.gallery.length > 0 && <select className={s.photoSelect} aria-label={label + " · qalereyadan"} value="" onChange={event => change(event.target.value)}>
        <option value="">Qalereyadan seç</option>
        {photos.gallery.map((item, i) => <option key={item.id} value={pictureKey(item)}>{i + 1}. {item.name}</option>)}
      </select>}
    </div>}
  </div>;
}
