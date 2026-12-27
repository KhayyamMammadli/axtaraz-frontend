import { useState } from "react";
import { ArrowUpRight, Clock, MapPin, Phone, Play } from "lucide-react";
import { businessPhoneNumber } from "./business-contact";
import { blockKeys, sectionLabels, type BlockKey, type ExtraRow } from "./business-form";
import { externalLink } from "./section-options";
import styles from "./business-form.module.css";

export type SectionRow = Omit<ExtraRow, "image"> & { image_url?: string; image_min?: string; phone_mask?: string };

/** Rows of the sections a page shows */
export type ProfileRows = Partial<Record<BlockKey, SectionRow[]>>;
export function sectionTabs(rows: ProfileRows) {
  return blockKeys.flatMap(key => rows[key]?.length ? [{ id: key as string, label: key === "faq" ? "Suallar" : sectionLabels[key][0] as string }] : []);
}

function date(value?: string) {
  return value && /^\d{4}-\d\d-\d\d$/.test(value) ? value.split("-").reverse().join(".") : "";
}

/** The player is loaded only after a click: a page with ten videos opens at once and sends nothing to YouTube */
function Video({ row }: { row: SectionRow }) {
  const [open, setOpen] = useState(false);
  const url = externalLink(row.detail, true);
  if (!url) return null;
  const youtube = new URL(url).searchParams.get("v");
  const player = youtube ? "https://www.youtube-nocookie.com/embed/" + youtube + "?autoplay=1" : "https://player.vimeo.com/video/" + url.split("/").pop() + "?autoplay=1";
  return open
    ? <iframe className={styles.video} src={player} title={row.title} allow="autoplay; fullscreen; picture-in-picture" allowFullScreen/>
    : <button type="button" className={styles.play} aria-label={row.title + " · videoya bax"} onClick={() => setOpen(true)}>
      {youtube && <img src={"https://i.ytimg.com/vi/" + youtube + "/hqdefault.jpg"} alt="" loading="lazy" referrerPolicy="no-referrer"/>}
      <Play size={40} fill="currentColor" aria-hidden="true"/>
    </button>;
}

/** Cards of a section, the same on the public page and in the preview of the form */
export function SectionList({ section, rows, onPhone, onImage }: {
  section: BlockKey; rows: SectionRow[]; onPhone?: () => void; onImage?: (src: string) => void;
}) {
  return <div className={styles.list} data-section={section}>
    {rows.map((row, index) => {
      const image = row.image_min || row.image_url;
      const site = row.link && externalLink(row.link);
      const phone = row.phone && businessPhoneNumber(row.phone);
      return <article key={index} className={styles.item}>
        {section === "videos" && <Video row={row}/>}
        {image && (onImage && row.image_url && section === "certificates"
          ? <button type="button" aria-label={row.title + " · böyüt"} onClick={() => onImage(row.image_url!)}><img src={image} alt={row.title} height={150} loading="lazy"/></button>
          : <img src={image} alt="" loading="lazy"/>)}
        <strong>{row.title}</strong>
        {section === "branches" ? <a href={"https://www.google.com/maps/dir/?" + new URLSearchParams({ api: "1", destination: row.detail })} target="_blank" rel="noopener noreferrer">
          <MapPin size={16} aria-hidden="true"/>{row.detail}</a> : section !== "videos" && <span>{row.detail}</span>}
        {row.salary && <span>Maaş · {row.salary}</span>}
        {row.note && (section === "branches" ? <small><Clock size={13} aria-hidden="true"/> {row.note}</small> : <p>{row.note}</p>)}
        {date(row.date) && <small>Verilmə tarixi · {date(row.date)}</small>}
        {date(row.end) && <small>Müraciət üçün son gün · {date(row.end)}</small>}
        {phone ? <a href={"tel:+" + phone}><Phone size={16} aria-hidden="true"/>{phone.replace(/^(\d{3})(\d{2})(\d{3})(\d{2})(\d{2})$/, "+$1 $2 $3 $4 $5")}</a>
          : row.phone_mask && onPhone && <button type="button" onClick={onPhone}><Phone size={16} aria-hidden="true"/>{row.phone_mask} · Nömrəni göstər</button>}
        {site && <a href={site} target="_blank" rel="noopener noreferrer">Tərəfdaşın saytı <ArrowUpRight size={14} aria-hidden="true"/></a>}
      </article>;
    })}
  </div>;
}
