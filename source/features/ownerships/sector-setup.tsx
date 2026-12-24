import { useState } from "react";
import { Plus, Trash2, Layers } from "lucide-react";
import { BusinessDialog } from "./business-dialog";
import { SectorPicker } from "./sector-picker";
import { changeAreas, selectedAreas, type Area } from "./sector-selection";
import { GalleryChoice } from "./gallery-choice";
import type { Picture } from "./business-form";
import extra from "./business-form.module.css";
import { editableWorks, emptyWork, limits, validWork, type Work } from "./sector-portfolio";
import { type Portfolio } from "./portfolio";
import { type MenuSettings } from "./profile-menu";
import { saveMenu } from "./profile-menu-editor";
import styles from "./sector.module.css";

const labels = { client: "Müştəri və ya tərəfdaş", title: "Layihə", description: "Görülən iş", duration: "Müddət", result: "Nəticə" };
export function PortfolioFields({ rows, onChange, gallery }: { gallery?: Picture[]; rows: Work[]; onChange: (rows: Work[]) => void }) {
  const [expanded, setExpanded] = useState<number>();
  return <div className={styles.projects}>
    <div className={styles.heading}><strong>Portfolio{rows.length ? " · " + rows.length : ""}</strong>
      <button type="button" onClick={() => {
        setExpanded(0);
        onChange([{ ...emptyWork, consent: false }, ...rows]);
      }}><Plus size={15}/>Layihə əlavə et</button>
    </div>
    <p className={styles.hint}>Gördüyünüz işləri və nəticələrini göstərin. Müştərinin adını yalnız razılığı ilə qeyd edin.</p>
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
        {gallery && <GalleryChoice gallery={gallery} value={row.image} label="Layihənin şəkli" change={image =>
          onChange(rows.map((item,i) => i === index ? {...item,image} : item))}/>}
        <label className={extra.permission}><input type="checkbox" checked={row.consent ?? true}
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

type Props = { settings: MenuSettings; storageKey: string; suggested: Area; title: string; portfolio: Portfolio };
export function SectorSetup({ settings, storageKey, suggested, title, portfolio }: Props) {
  const [draft, setDraft] = useState<MenuSettings>();
  const [message, setMessage] = useState("");
  function save() {
    if (!draft) return;
    if (draft.works && !draft.works.every(validWork)) {
      setMessage("Hər layihədə müştərini, layihəni və görülən işi qeyd edin. < və > işarələrindən istifadə etməyin.");
      return;
    }
    try {
      saveMenu(storageKey, draft);
      setDraft(undefined);
      setMessage("Bu brauzerdə saxlanıldı.");
    } catch { setMessage("Yadda saxlamaq alınmadı. Brauzer icazələrini yoxlayın."); }
  }
  return <>
    <button className={styles.launch} type="button" aria-haspopup="dialog" onClick={() => {
      setDraft(settings);
      setMessage("");
    }}><Layers size={16}/>Sahələr və portfolio</button>
    {!draft && message && <span role="status" className={styles.hint}>{message}</span>}
    {draft && <BusinessDialog title="Sahələr və portfolio" subtitle={title} onClose={() => setDraft(undefined)}
      footer={<div className={styles.actions}>
        <p className={styles.hint} role="status">{message || "Yalnız bu brauzerdə saxlanır. İctimai profil dəyişmir."}</p>
        <button type="button" onClick={() => setDraft(undefined)}>Ləğv et</button>
        <button type="button" onClick={save}>Yadda saxla</button>
      </div>}>
      <SectorPicker value={selectedAreas(draft, suggested)} onChange={areas => setDraft(changeAreas(draft, areas))}/>
      <PortfolioFields rows={draft.works ?? editableWorks(portfolio)} onChange={works => setDraft({ ...draft, works })}/>
    </BusinessDialog>}
  </>;
}
