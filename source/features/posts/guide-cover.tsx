import type { BlogPost } from "./api";
import atlas from "@/components/catalog-photo-index.json";
import styles from "./guide-cover.module.css";

export const guideDesign = {
  apartment: { photos: [3, 20], color: "#8bc8ba", href: "/full-search?category=79", label: "Mənzil elanlarına bax" },
  photo: { photos: [5, 102], color: "#efaa8b", href: "/ad/create", label: "Telefon elanı yerləşdir" },
  washer: { photos: [9, 93], color: "#96bde4", href: "/full-search?category=117&title=paltaryuyan", label: "Paltaryuyanları müqayisə et" },
  course: { photos: [94, 107], color: "#beb0ed", href: "/ownerships/aveo-academy", label: "Təlim proqramlarına bax" },
} as const;

export function GuideCover({ topic, hero }: { topic: NonNullable<BlogPost["localGuide"]>; hero?: boolean }) {
  const { color, photos } = guideDesign[topic];
  return <div aria-hidden="true" className={hero ? styles.hero : styles.cover} style={{ backgroundColor:color }}>
    {photos.map(id => {
      const { file, columns, rows, cell } = atlas[id];
      return <span key={id} style={{ backgroundImage: "url(" + file + ")",
        backgroundSize: columns * 100 + "% " + rows * 100 + "%",
        backgroundPosition: (cell % columns) * 100 / (columns - 1) + "% " + Math.floor(cell / columns) * 100 / (rows - 1) + "%",
      }}/>;
    })}
  </div>;
}
