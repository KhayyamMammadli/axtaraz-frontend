import type { Picture } from "./business-form";
import { pictureKey } from "./section-options";
import s from "./business-form.module.css";

export function GalleryChoice({ gallery, value, change, label }: {
  gallery: Picture[]; value?: string; change: (key: string) => void; label: string;
}) {
  if (!gallery.length) return <small className={s.hint}>{label} üçün əvvəlcə qalereyaya şəkil əlavə edin.</small>;
  const photo = gallery.find(picture => pictureKey(picture) === value);
  return <label>{label}
    <select className={s.photoSelect} value={photo ? value : ""} onChange={event => change(event.target.value)}>
      <option value="">Şəkil seçilməyib</option>
      {gallery.map((item, i) => <option key={item.id} value={pictureKey(item)}>{i + 1}. {item.name}</option>)}
    </select>
    {photo?.url && <img src={photo.url} width={72} height={54} alt={label}/>}
  </label>;
}
