import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react";
import { bakuDate } from "./business-time";
import { sectionIssue } from "./section-options";
import { findPhoto, GalleryChoice, type SectionPhotos } from "./gallery-choice";
import { blockKeys, consentKeys, jobDays, sectionLabels, standardBlockKeys, type BlockKey, type Blocks, type ExtraRow, type SectionRule } from "./business-form";
import type { OwnerSection, SectionKey } from "./page-api";
import type { ProfileRows } from "./section-list";
import styles from "./business-form.module.css";

/** Where the list the owner sent last stands */
export function SectionState({ section }: { section?: Pick<OwnerSection, "status" | "reason" | "published"> }) {
  if (section?.status !== "pending" && section?.status !== "rejected") return null;
  return <span className={styles.state} data-status={section.status} role="status">
    {section.status === "pending" ? "Son dəyişiklik təsdiq gözləyir." : "Son dəyişiklik təsdiqlənmədi." + (section.reason ? " Səbəb: " + section.reason : "")}
    {section.published.length ? " Səhifədə əvvəlki məlumat görünür." : " Bölmə hələ səhifədə görünmür."}
  </span>;
}

const photoLabels: Partial<Record<BlockKey, string>> = { team: "Əməkdaşın şəkli", partners: "Tərəfdaşın loqosu", certificates: "Sənədin şəkli" };
const consentLabels: Partial<Record<BlockKey, string>> = { team: "Əməkdaşın razılığı var", partners: "Tərəfdaşın razılığı var" };

export function FormSections({ value, onChange, photos, rules, states }: {
  photos: SectionPhotos; rules: Record<SectionKey, SectionRule>; states?: Partial<Record<SectionKey, OwnerSection>>;
  value: Blocks; onChange: (next: Blocks) => void;
}) {
  const open = standardBlockKeys.filter(key => rules[key].allowed);
  const locked = standardBlockKeys.filter(key => !rules[key].allowed);
  return <section className={styles.sections}>
    <h3>Əlavə bölmələr</h3>
    <p>Yalnız lazım olan bölmələri doldurun. Hər dəyişiklik yoxlanandan sonra səhifədə görünür.</p>
    {open.map(key => {
      const [title, field, detail, note] = sectionLabels[key];
      const rows = value[key];
      const { max } = rules[key];
      const full = rows.length >= max;
      const consent = consentKeys.includes(key);
      function move(from: number, to: number) {
        const ordered = [...rows];
        ordered.splice(to, 0, ...ordered.splice(from, 1));
        onChange({ ...value, [key]: ordered });
      }
      return <details key={key} id={"extra-" + key}>
        <summary>{title} {rows.length > 0 && <small>{rows.length}</small>}<ChevronDown size={16}/></summary>
        <SectionState section={states?.[key]}/>
        {key === "branches" && <p>{rows.length} / {max} filial · {full ? "Paket limiti dolub" : "Hər filial üçün ayrıca əlaqə nömrəsi yaza bilərsiniz."}</p>}
        {key === "jobs" && <p>Son gündən sonra iş elanı səhifədən özü çıxır. Müddət ən çox {jobDays} gündür.</p>}
        {rows.map((row, index) => {
          const update = (name: keyof ExtraRow, text: string | boolean) => onChange({ ...value,
            [key]: rows.map((item, i) => i === index ? { ...item, [name]: text, ...(consent && name === "title" ? { consent: false } : {}) } : item) });
          const issue = sectionIssue(key, row);
          return <div key={index} className={styles.row}>
            <label>{field} *<input value={row.title} maxLength={key === "team" ? 100 : 120} onChange={e => update("title", e.target.value)}/></label>
            <label>{detail} *<input value={row.detail} maxLength={key === "videos" ? 250 : key === "team" ? 100 : 180} onChange={e => update("detail", e.target.value)}/></label>
            {key === "branches" && <label>Filialın telefonu<input inputMode="tel" type="tel" value={row.phone ?? ""} maxLength={22}
              onChange={e => update("phone", e.target.value.replace(/[^+0-9 ()-]/g,""))}/></label>}
            {key === "partners" && <label>Saytın linki<input type="url" placeholder="https://" value={row.link ?? ""} maxLength={350} onChange={e => update("link", e.target.value)}/></label>}
            {key === "certificates" && <label>Verilmə tarixi<input type="date" value={row.date ?? ""} max={bakuDate()} onChange={e => update("date", e.target.value)}/></label>}
            {key === "jobs" && <>
              <label>Maaş<input value={row.salary ?? ""} maxLength={80} placeholder="Məsələn, 900–1200 ₼" onChange={e => update("salary", e.target.value)}/></label>
              <label>Müraciət üçün son gün *<input type="date" value={row.end ?? ""} min={bakuDate()} max={bakuDate(Date.now() + jobDays * 86400000)} onChange={e => update("end", e.target.value)}/></label>
            </>}
            {photoLabels[key] && <GalleryChoice photos={photos} label={photoLabels[key]} value={row.image} change={image => update("image", image)}/>}
            {key === "jobs"
              ? <label>{note}<textarea rows={4} value={row.note} maxLength={2000} onChange={e => update("note", e.target.value)}/></label>
              : <label>{note}<input value={row.note} maxLength={360} onChange={e => update("note", e.target.value)}/></label>}
            {consent && <label className={styles.permission}><input type="checkbox" checked={row.consent === true} onChange={e => update("consent", e.target.checked)}/>{consentLabels[key]}</label>}
            {issue && row.title && row.detail && <small role="status">{issue}</small>}
            {rows.length > 1 && <div>
              <button type="button" aria-label={title + " · Yuxarı"} disabled={!index} onClick={() => move(index,index-1)}><ArrowUp size={16}/></button>
              <button type="button" aria-label={title + " · Aşağı"} disabled={index === rows.length-1} onClick={() => move(index,index+1)}><ArrowDown size={16}/></button>
            </div>}
            <button type="button" aria-label={title + " · " + (index + 1) + " sil"}
              onClick={() => onChange({ ...value, [key]: rows.filter((_, i) => i !== index) })}><Trash2 size={15}/>Sil</button>
          </div>;
        })}
        <button type="button" disabled={full} aria-label={title + " · Əlavə et"}
          onClick={() => onChange({ ...value, [key]: [...rows, { title: "", detail: "", note: "", ...(consent ? { consent: false } : {}) }] })}>
          <Plus size={16}/>Əlavə et
        </button>
      </details>;
    })}
    {locked.length > 0 && <p>Bu paketə daxil deyil: {locked.map(key => sectionLabels[key][0]).join(", ")}.</p>}
  </section>;
}

/** Filled rows of the form in the shape of the public page */
export function draftRows(blocks: Blocks, rules: Record<SectionKey, SectionRule>, photos: SectionPhotos): ProfileRows {
  return Object.fromEntries(blockKeys.map(key => [key, !rules[key].allowed ? [] : blocks[key]
    .filter(row => row.title.trim() && row.detail.trim() && !sectionIssue(key, row))
    .map(({ image, ...row }) => ({ ...row, image_url: findPhoto(photos, image)?.url }))]));
}
