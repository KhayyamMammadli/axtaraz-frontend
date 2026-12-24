import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChevronLeft, Download, FileText, Trash2 } from "lucide-react";
import { BusinessDialog } from "./business-dialog";
import { bakuDate } from "./business-time";
import { displayDate } from "./reservation-forms";
import s from "./owner-workspace.module.css";
import c from "./reservation.module.css";

const types = { 24: "Sertifikat və ya icazə", 25: "Nailiyyət", 27: "Müştəri üçün PDF" };
type Item = { id: number; type: keyof typeof types; name: string; source: string; day: string; file?: File };

export async function validPdf(file: File) {
  if (!/\.pdf$/i.test(file.name) || file.size > 5 * 1024 * 1024 || (file.type && file.type !== "application/pdf")) return false;
  return (await file.slice(0, 5).text()) === "%PDF-" && (await file.slice(-1024).text()).includes("%%EOF");
}

async function sameFile(first?: File, second?: File) {
  if (!first || !second) return first === second;
  if (first.size !== second.size) return false;
  const a = new Uint8Array(await first.arrayBuffer());
  const b = new Uint8Array(await second.arrayBuffer());
  return a.every((value, index) => value === b[index]);
}

function download(file: File) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

type Props = { open: boolean; title: string; has: (id: number) => boolean; close: () => void; back: () => void };
export function BusinessFiles({ open, title, has, close, back }: Props) {
  const [items, setItems] = useState<Item[]>([]);
  const [error, setError] = useState("");
  const [type, setType] = useState<Item["type"]>(24);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const sequence = useRef(0);
  const [, refresh] = useState(0);
  useEffect(() => {
    if (!open) return;
    const tick = () => refresh(n => n + 1);
    const timer = window.setInterval(tick, 30000);
    window.addEventListener("focus", tick);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", tick); };
  }, [open]);
  if (!open) return null;
  const today = bakuDate();
  const visible = items.filter(item => has(item.type) && (!preview || item.type !== 24 || item.day >= today));

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    event.stopPropagation();
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("title") ?? "").trim();
    const source = String(data.get("source") ?? "").trim();
    const day = String(data.get("day") ?? "");
    const file = data.get("file");
    setError("");
    if (!name || (type !== 27 && !source)) return setError("Adı və mənbəni yoxlayın.");
    if (type === 25 && day > today) return setError("Nailiyyətin tarixini yoxlayın.");
    if (items.length >= 15) return setError("Sınaqda ən çox 15 sənəd saxlamaq olur.");
    try {
      setBusy(true);
      if (type !== 25 && (!(file instanceof File) || !await validPdf(file))) return setError("5 MB-dək PDF faylı seçin.");
      for (const item of items) {
        if (item.type === type && item.name === name && item.source === source && item.day === day &&
          await sameFile(item.file, file instanceof File ? file : undefined)) return setError("Bu məlumat artıq siyahıdadır.");
      }
      if (!form.isConnected) return;
      const item = { id: ++sequence.current, name, day, source, type, file: file instanceof File ? file : undefined };
      setItems(prev => [item, ...prev]);
      form.reset();
    } catch {
      setError("Faylı oxumaq mümkün olmadı.");
    } finally { setBusy(false); }
  }

  return <BusinessDialog title={preview ? "Müştəri görünüşü" : "Sənədlər və nailiyyətlər"} subtitle={title} onClose={close}>
    <div className={s.panel}>
      <button type="button" className={s.back} onClick={preview ? () => setPreview(false) : back}><ChevronLeft size={16}/>{preview ? "Sənədlər" : "Biznes alətləri"}</button>
      {!preview && <>
        <p>Sınaq üçün nümunə fayl seçin. Sənədlər serverə göndərilmir və səhifəni yeniləyəndə silinir.</p>
        <label>Bölmə<select disabled={busy} value={type} onChange={e => { setType(Number(e.target.value) as Item["type"]); setError(""); }}>
          {Object.entries(types).filter(([key]) => has(Number(key))).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select></label>
        <form className={c.form} onSubmit={add} key={type}>
          <label>Başlıq<input name="title" required maxLength={90}/></label>
          {type !== 27 && <>
            <label>{type === 24 ? "Sənədi verən qurum" : "Mənbə"}<input name="source" maxLength={100} required/></label>
            <label>{type === 24 ? "Etibarlılığın son günü" : "Tarix"}<input type="date" name="day" required max={type === 25 ? today : undefined}/></label>
          </>}
          {type !== 25 && <label>PDF faylı · 5 MB-dək<input type="file" accept=".pdf,application/pdf" name="file" required/></label>}
          {error && <p role="alert">{error}</p>}
          <button disabled={busy} className={s.primary}>Əlavə et</button>
        </form>
        {!!items.length && <button type="button" onClick={() => setPreview(true)}>Müştəri kimi bax</button>}
      </>}
      {preview && !visible.length && <p>Göstəriləcək sənəd yoxdur.</p>}
      {visible.map(item => <div className={s.card} key={item.id}>
        <small>{types[item.type]}</small><strong>{item.name}</strong>
        {item.source && <p>{item.source}</p>}
        {item.day && <p>{displayDate(item.day)}{item.type === 24 && (item.day < today ? " · Vaxtı bitib" : " tarixinədək etibarlıdır")}</p>}
        {item.file && <button type="button" onClick={() => { if (!preview || item.type !== 24 || item.day >= bakuDate()) download(item.file!); }}>{preview ? <Download size={16}/> : <FileText size={16}/>}PDF-i yüklə</button>}
        {!preview && <button type="button" onClick={() => setItems(items.filter(row => row.id !== item.id))}><Trash2 size={16}/>Sil</button>}
      </div>)}
    </div>
  </BusinessDialog>;
}
