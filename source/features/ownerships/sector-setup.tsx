import { useState } from "react";
import { Plus, Trash2, Layers } from "lucide-react";
import { BusinessDialog } from "./business-dialog";
import { SectorPicker } from "./sector-picker";
import { changeAreas, selectedAreas, type Area } from "./sector-selection";
import { GalleryChoice, type SectionPhotos } from "./gallery-choice";
import { SectionState } from "./business-form-sections";
import type { OwnerSection } from "./page-api";
import extra from "./business-form.module.css";
import { emptyWork, limits, validWork, type Work } from "./sector-portfolio";
import { type MenuSettings } from "./profile-menu";
import styles from "./sector.module.css";

const labels = { client: "Müştəri və ya tərəfdaş", title: "Layihə", description: "Görülən iş", duration: "Müddət", result: "Nəticə" };
export function PortfolioFields({ rows, onChange, photos, max, state }: { photos: SectionPhotos; max: number; state?: OwnerSection; rows: Work[]; onChange: (rows: Work[]) => void }) {
  const [expanded, setExpanded] = useState<number>();
  return <div className={styles.projects}>
    <div className={styles.heading}><strong>Portfolio{rows.length ? " · " + rows.length : ""}</strong>
      <button type="button" disabled={rows.length >= max} onClick={() => {
        setExpanded(0);
        onChange([{ ...emptyWork, consent: false }, ...rows]);
      }}><Plus size={15}/>Layihə əlavə et</button>
    </div>
    <p className={styles.hint}>Gördüyünüz işləri və nəticələrini göstərin. Müştərinin adını yalnız razılığı ilə qeyd edin.</p>
    <SectionState section={state}/>
    {rows.map((row, index) => <div key={index} className={styles.work}>
      <div className={styles.heading}>
        <button type="button" aria-expanded={expanded === index} onClick={() => setExpanded(expanded === index ? undefined : index)}>
          {row.title.trim() || "Yeni layihə"} · {expanded === index ? "Yığ" : "Redaktə et"}
        </button>
        <button type="button" aria-label={"Layihə " + (index + 1) + " sil"} onClick={() => {
          setExpanded(undefined);
          onChange(rows.filter((_, i) => i !== index));
        }}><Trash2 size={16}/>Sil</button>
      </div>
      {expanded !== index && !validWork(row) && <p className={styles.hint}>Layihə məlumatları natamamdır.</p>}
      {expanded === index && <>
        <GalleryChoice photos={photos} value={row.image} label="Layihənin şəkli" change={image =>
          onChange(rows.map((item,i) => i === index ? {...item,image} : item))}/>
        <label className={extra.permission}><input type="checkbox" checked={row.consent === true}
          onChange={event => onChange(rows.map((item,i) => i === index ? {...item, consent:event.target.checked} : item))}/>Müştəri adının göstərilməsinə razıdır</label>
      </>}
      {expanded === index && (Object.keys(labels) as (keyof typeof labels)[]).map(key => {
        const control = {
          value: row[key], maxLength: limits[key],
          onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
            onChange(rows.map((work, i) => i === index ? { ...work, [key]: event.target.value, ...(key === "client" && work.client.trim() ? {consent:false} : {}) } : work)),
        };
        return <label key={key}>{labels[key]}{key === "duration" || key === "result" ? " (istəyə görə)" : " *"}
          {key === "description" ? <textarea rows={3} {...control}/> : <input {...control}/>}
        </label>;
      })}
    </div>)}
  </div>;
}

type Props = { settings: MenuSettings; suggested: Area; title: string; onSave: (settings: MenuSettings) => Promise<void> };
/** Fields of activity: shown under the name and used in the search, saved at once */
export function SectorSetup({ settings, suggested, title, onSave }: Props) {
  const [draft, setDraft] = useState<MenuSettings>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function save() {
    if (!draft || busy) return;
    setBusy(true);
    setMessage("");
    try {
      await onSave(draft);
      setDraft(undefined);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Yadda saxlamaq alınmadı."); }
    finally { setBusy(false); }
  }
  return <>
    <button className={styles.launch} type="button" aria-haspopup="dialog" onClick={() => {
      setDraft(settings);
      setMessage("");
    }}><Layers size={16}/>Fəaliyyət sahələri</button>
    {draft && <BusinessDialog title="Fəaliyyət sahələri" subtitle={title} onClose={() => !busy && setDraft(undefined)}
      footer={<div className={styles.actions}>
        {message && <p className={styles.hint} role="alert">{message}</p>}
        <button type="button" disabled={busy} onClick={() => setDraft(undefined)}>Ləğv et</button>
        <button type="button" disabled={busy} onClick={save}>{busy ? "Saxlanır…" : "Yadda saxla"}</button>
      </div>}>
      <SectorPicker value={selectedAreas(draft, suggested)} onChange={areas => setDraft(changeAreas(draft, areas))}/>
    </BusinessDialog>}
  </>;
}
