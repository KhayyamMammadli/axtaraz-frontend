import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import { businessPhoneNumber } from "./business-contact";
import { eventGroups, externalLink, pictureKey, sectionIssue } from "./section-options";
import { GalleryChoice } from "./gallery-choice";
import type { Picture, ExtraRow } from "./business-form";
import { hasBlock } from "./package-profile";
import { ChevronDown, Plus, Trash2 } from "lucide-react";
import { standardBlockKeys, sectionLabels, type Blocks } from "./business-form";
import styles from "./business-form.module.css";

export function FormSections({ value, onChange, education, ids, gallery, branchLimit }: { gallery: Picture[]; branchLimit?: number; ids?: ReadonlySet<number>; education: boolean; value: Blocks; onChange: (next: Blocks) => void }) {
  return <section className={styles.sections}>
    <h3>Əlavə bölmələr</h3>
    <p>Yalnız lazım olan bölmələri doldurun. Şəxslərin və tərəfdaşların məlumatlarını razılıqla əlavə edin.</p>
    {standardBlockKeys.filter(key => hasBlock(key, ids)).map(key => {
      const [title, field, detail, note] = sectionLabels[key];
      const rows = value[key];
      if (key === "groups" && !education && !rows.length) return null;
      const full = key === "branches" && branchLimit !== undefined && rows.length >= branchLimit;
      function move(from: number, to: number) {
        const ordered = [...rows];
        ordered.splice(to, 0, ...ordered.splice(from, 1));
        onChange({ ...value, [key]: ordered });
      }
      const type = key === "events" || key === "groups" ? "datetime-local" : key === "phones" ? "tel" : "text";
      return <details key={key} id={"extra-" + key}>
        <summary>{title} {rows.length > 0 && <small>{rows.length}</small>}<ChevronDown size={16}/></summary>
        {key === "branches" && branchLimit != null && <p>{rows.length} / {branchLimit} filial · {full ? "Paket limiti dolub" : "Hər filial üçün ayrıca əlaqə nömrəsi yaza bilərsiniz."}</p>}
        {key === "events" && <p>Bakı vaxtı ilə yazın. Bitmə vaxtı boşdursa, tədbir başlayanda arxivə keçir.</p>}
        {rows.map((row, index) => {
          const update = (name: keyof typeof row, text: string | boolean) => onChange({ ...value,
            [key]: rows.map((item, i) => i === index ? { ...item, [name]: text, ...(key === "partners" && name === "title" ? { consent: false } : {}) } : item) });
          const issue = sectionIssue(key, row);
          return <div key={index} className={styles.row}>
            <label>{field} *<input value={row.title} maxLength={120} onChange={e => update("title", e.target.value)}/></label>
            <label>{detail} *<input value={row.detail} type={type} maxLength={180} onChange={e => update("detail", e.target.value)}/></label>
            {key === "events" && <label>Bitmə vaxtı<input type="datetime-local" value={row.end ?? ""} onChange={e => update("end", e.target.value)}/></label>}
            {key === "branches" && <label>Filialın telefonu<input inputMode="tel" type="tel" value={row.phone ?? ""} maxLength={22}
              onChange={e => update("phone", e.target.value.replace(/[^+0-9 ()-]/g,""))}/></label>}
            {key === "partners" && <>
              <label>Saytın linki<input type="url" placeholder="https://" value={row.link ?? ""} maxLength={350} onChange={e => update("link", e.target.value)}/></label>
              <label className={styles.permission}><input type="checkbox" checked={row.consent === true} onChange={e => update("consent", e.target.checked)}/>Tərəfdaşın razılığı var</label>
            </>}
            {(key === "partners" || key === "team") && <GalleryChoice gallery={gallery} label={key === "team" ? "Əməkdaşın şəkli" : "Tərəfdaşın loqosu"}
              value={row.image} change={image => update("image", image)}/>}
            <label>{note}<input value={row.note} maxLength={360} onChange={e => update("note", e.target.value)}/></label>
            {issue && (row.detail || row.phone || row.link) && <small role="status">{issue}</small>}
            {rows.length > 1 && key !== "events" && <div>
              <button type="button" aria-label={title + " · Yuxarı"} disabled={!index} onClick={() => move(index,index-1)}><ArrowUp size={16}/></button>
              <button type="button" aria-label={title + " · Aşağı"} disabled={index === rows.length-1} onClick={() => move(index,index+1)}><ArrowDown size={16}/></button>
            </div>}
            <button type="button" aria-label={title + " · " + (index + 1) + " sil"}
              onClick={() => onChange({ ...value, [key]: rows.filter((_, i) => i !== index) })}><Trash2 size={15}/>Sil</button>
          </div>;
        })}
        <button type="button" disabled={full} aria-label={title + " · Əlavə et"}
          onClick={() => onChange({ ...value, [key]: [...rows, { title: "", detail: "", note: "", ...(key === "partners" ? {consent:false} : {}) }] })}>
          <Plus size={16}/>Əlavə et
        </button>
      </details>;
    })}
  </section>;
}

export function draftTabs(blocks: Blocks, ids?: ReadonlySet<number>) {
  return standardBlockKeys.flatMap(key => {
    if (!hasBlock(key, ids) || !blocks[key].some(row => row.title.trim() && row.detail.trim() && !sectionIssue(key,row))) return [];
    return [{ id: key, label: sectionLabels[key][0] }];
  });
}

export function DraftSections({ blocks, active, gallery }: {
  blocks: Blocks; active: string; gallery: Picture[];
}) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!blocks.events.length) return;
    const id = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(id);
  }, [blocks.events.length]);
  function render(row: ExtraRow, index: number, key: keyof Blocks) {
    const image = gallery.find(item => pictureKey(item) === row.image);
    const video = key === "videos";
    const href = video ? externalLink(row.detail, true) : row.link && externalLink(row.link);
    return <article key={index} className={styles.row}>
      {image?.url && <img src={image.url} alt="" width={64} height={64}/>}
      <strong>{row.title}</strong>
      {!video && <span>{row.detail.replace(/^(\d{4}-\d\d-\d\d)T/, "$1 ")}{row.end && " – " + row.end.replace("T"," ")}</span>}
      {row.phone && businessPhoneNumber(row.phone) && <a href={"tel:+" + businessPhoneNumber(row.phone)}>{row.phone}</a>}
      {href && <a href={href} target="_blank" rel="noopener noreferrer">{video ? "Videoya bax" : "Tərəfdaşın saytı"} ↗</a>}
      {row.note && <p>{row.note}</p>}
    </article>;
  }
  return <div className={styles.sections}>{standardBlockKeys.filter(key => key === active).map(key => {
    const rows = blocks[key].filter(row => row.title.trim() && row.detail.trim() && !sectionIssue(key,row));
    const groups = key === "events" ? eventGroups(rows,now) : [{title:sectionLabels[key][0],rows}];
    return groups.map(group => group.rows.length > 0 && <section key={group.title}>
      <h3>{group.title}</h3>{group.rows.map((row,index) => render(row,index,key))}
    </section>);
  })}</div>;
}
