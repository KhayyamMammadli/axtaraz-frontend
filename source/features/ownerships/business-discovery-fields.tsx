import { ArrowDown, ArrowUp, ChevronDown, CircleHelp, Globe, Plus, Trash2 } from "lucide-react";
import type { ExtraRow, FormData } from "./business-form";
import { questionIssue, searchSnippet, type discoveryFeatures } from "./business-discovery";
import styles from "./business-discovery.module.css";

type Props = {
  enabled: ReturnType<typeof discoveryFeatures>;
  data: FormData;
  rows: ExtraRow[];
  onQuestions: (rows: ExtraRow[]) => void;
  onText: (key: "searchTitle" | "searchDescription", value: string) => void;
};

function QuestionFields({ rows, onQuestions }: Pick<Props, "rows" | "onQuestions">) {
  const issue = questionIssue(rows);
  function update(index: number, field: "title" | "detail", value: string) {
    onQuestions(rows.map((row, i) => index === i ? { ...row, [field]: value } : row));
  }
  function change(next: ExtraRow[], focus: number) {
    onQuestions(next);
    requestAnimationFrame(() => document.getElementById(focus < 0 ? "faq-add" : "faq-" + focus + "-question")?.focus());
  }
  function move(index: number, target: number) {
    const next = [...rows];
    next.splice(target, 0, ...next.splice(index, 1));
    change(next, target);
  }
  return <details id="business-questions">
    <summary><CircleHelp size={19}/>Tez-tez verilən suallar{rows.length > 0 && <small>{rows.length}</small>}<ChevronDown size={17}/></summary>
    <p>Müştərilərin tez-tez soruşduğu sualları burada cavablandırın.</p>
    {rows.map((row, index) => <div className={styles.item} key={index}>
      <div className={styles.controls}>
        <strong>Sual {index + 1}</strong>
        {rows.length > 1 && <>
          <button type="button" aria-label={`Sual ${index + 1} · Yuxarı`} disabled={!index}
            onClick={() => move(index, index - 1)}><ArrowUp size={17}/></button>
          <button type="button" aria-label={`Sual ${index + 1} · Aşağı`} disabled={index === rows.length - 1}
            onClick={() => move(index, index + 1)}><ArrowDown size={17}/></button>
        </>}
        <button type="button" aria-label={`Sual ${index + 1} · Sil`}
          onClick={() => change(rows.filter((_, i) => i !== index), Math.min(index, rows.length - 2))}><Trash2 size={16}/></button>
      </div>
      <input id={`faq-${index}-question`} aria-label={`Sual ${index + 1}`} value={row.title} maxLength={160}
        placeholder="Sifariş neçə günə hazır olur?" onChange={e => update(index, "title", e.target.value)}/>
      <label>Cavab<textarea id={`faq-${index}-answer`} value={row.detail} maxLength={800} rows={3}
        placeholder="Məsələn, sifarişi 3 iş gününə hazırlayırıq." onChange={e => update(index, "detail", e.target.value)}/></label>
      {issue?.index === index && row.title.trim() && row.detail.trim() && <p role="alert">{issue.message}</p>}
    </div>)}
    <button type="button" className={styles.add} id="faq-add"
      onClick={() => change([...rows, { title: "", detail: "", note: "" }], rows.length)}>
      <Plus size={17}/>Sual əlavə et
    </button>
  </details>;
}

export function BusinessDiscovery({ enabled, data, onText, ...questions }: Props) {
  if (!enabled.faq && !enabled.search) return null;
  const snippet = searchSnippet(data);
  return <section className={styles.panel} aria-label="Müştərilər üçün məlumat">
    <h3>Müştərilər üçün məlumat</h3>
    {enabled.faq && <QuestionFields {...questions}/>}
    {enabled.search && <details id="business-google">
      <summary><Globe size={19}/>Google üçün başlıq və təsvir<ChevronDown size={17}/></summary>
      <p>Şəhərinizi və gördüyünüz işi yazın. Boş saxlasanız, biznesin adı və tanıtım mətni görünəcək.</p>
      <label>Başlıq<input value={data.searchTitle} maxLength={100} placeholder={data.name.trim() || "Məsələn, Gəncədə sifarişlə mebel"}
        onChange={e => onText("searchTitle", e.target.value)}/></label>
      <label>Qısa təsvir<textarea rows={3} value={data.searchDescription} maxLength={300}
        placeholder="Müştəriyə nə təklif edirsiniz?" onChange={e => onText("searchDescription", e.target.value)}/></label>
      <div className={styles.snippet} aria-label="Axtarış nəticəsinin önbaxışı">
        <small>axtar.az</small><strong>{snippet.title}</strong><span>{snippet.description}</span>
      </div>
      <p>Bu, önbaxışdır. Google fərqli mətn göstərə bilər.</p>
    </details>}
    <p>Bu məlumatlar yalnız bu brauzerdə saxlanır.</p>
  </section>;
}

export function QuestionsPreview({ rows }: Pick<Props, "rows">) {
  const complete = rows.filter(row => row.title.trim() && row.detail.trim());
  if (!complete.length || questionIssue(complete)) return null;
  return <section className={styles.preview} aria-label="Tez-tez verilən suallar">
    <h2>Tez-tez verilən suallar</h2>
    {complete.map(row => <details key={row.title} onToggle={event => {
      if (event.currentTarget.open) event.currentTarget.scrollIntoView({ block: "center" });
    }}>
      <summary>{row.title.trim()}<ChevronDown size={17}/></summary>
      <p>{row.detail.trim()}</p>
    </details>)}
  </section>;
}
