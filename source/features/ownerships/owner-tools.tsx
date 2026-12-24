import { useState } from "react";
import { ChevronDown, Copy, Plus, X } from "lucide-react";
import { amountInCoins, campaignLink, money, report, type Member, type Workspace } from "./owner-workspace";
import type { Entry } from "./business-requests";
import type { profileTrust } from "./profile-trust";
import s from "./owner-workspace.module.css";

type Props = { work: Workspace; change: (patch: Partial<Workspace>) => void };

export function Questions({ work, change, simulation }: Props & { simulation: boolean }) {
  const [text, setText] = useState("");
  const [message, setMessage] = useState("");
  const questions = work.questions;
  function add() {
    const next = text.trim().replace(/\s+/g, " ");
    const key = (str: string) => str.toLocaleLowerCase("az").replace(/\s*\?+$/, "");
    if (!key(next)) return setMessage("Sualı yazın.");
    if (questions.some(item => key(item) === key(next))) return setMessage("Bu sual artıq var.");
    change({ questions: [...questions, next] });
    setText("");
    setMessage("Sual əlavə edildi.");
  }
  return <>
    <p>Qiymət soruşan müştəriyə ən çox üç qısa sual verin. Cavab vermək məcburi deyil.</p>
    {questions.map((q, i) => <div className={s.inline} key={q}><span>{i + 1}. {q}</span>
      <button type="button" aria-label={q + " · Sil"} onClick={() => { change({ questions: questions.filter(item => item !== q) }); setMessage(""); }}><X size={16}/></button>
    </div>)}
    {questions.length < 3 && <><label>Yeni sual<input maxLength={100} placeholder="Məsələn, neçə nəfər üçün?" value={text} onChange={e => { setText(e.target.value); setMessage(""); }}/></label>
      <button type="button" className={s.primary} onClick={add}><Plus size={17}/>Sual əlavə et</button></>}
    {message && <small role="status">{message}</small>}
    {simulation ? <p>Bu pəncərəni bağlayıb «Qiymət soruş» düyməsi ilə formaya baxa bilərsiniz.</p> :
      !!questions.length && <div className={s.card}>
        <strong>Müştərinin görəcəyi suallar</strong>
        {questions.map(q => <label key={q}>{q}<input readOnly placeholder="Cavabınız"/></label>)}
        <small>Önbaxış · Suallar hələ müştərilərə göstərilmir.</small>
      </div>}
  </>;
}

export function Reviews({ work, change, trust, simulation }: Props & { trust: ReturnType<typeof profileTrust>; simulation: boolean }) {
  const reviews = simulation ? [{ id: 1, author: "Nümunə rəy", text: "Məlumat faydalı oldu. Şənbə günü də müraciət edə bilərəm?", response: undefined }] : trust.reviews;
  const [text, setText] = useState<Record<number, string>>({});
  return <>
    <p>Cavabınızı müştərilərin görəcəyi formada yoxlayın. Şəxsi məlumat yazmayın.</p>
    {!reviews.length && <p>Hələ təsdiqlənmiş rəy yoxdur.</p>}
    {reviews.map(row => <section key={row.id} className={s.card}>
      <strong>{row.author || "Müştəri"}</strong><p>{row.text}</p>
      {row.response ? <p>{row.response.text}</p> : (simulation || trust.permissions.canRespond) && <>
        <label>Biznesin cavabı<textarea rows={3} maxLength={800} value={text[row.id] ?? work.replies[row.id] ?? ""}
          onChange={e => setText({ ...text, [row.id]: e.target.value })}/></label>
        <button type="button" disabled={!text[row.id]?.trim()} onClick={() => change({ replies: { ...work.replies, [row.id]: text[row.id].trim() } })}>Cavaba bax</button>
        {work.replies[row.id] && <div className={s.record}><small>Önbaxış · Dərc edilməyib</small><p>{work.replies[row.id]}</p></div>}
      </>}
    </section>)}
  </>;
}

const roles = ["Müraciətlərə cavab vermək", "Elanları dəyişmək", "Satış hesabatını görmək"];
export function Staff({ work, change, limit, custom }: Props & { limit: number; custom: boolean }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const members = work.members;
  function invite() {
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return setError("E-poçt ünvanını yoxlayın.");
    if (members.some(item => item.email === value)) return setError("Bu ünvan artıq siyahıdadır.");
    if (members.length >= limit) return setError("Əməkdaş limiti bitib.");
    change({ members: [...members, { email: value, accepted: false, rights: [roles[0]] }] });
    setEmail("");
    setError("");
  }
  function update(member: Member, patch: Partial<Member>) {
    change({ members: members.map(item => item === member ? { ...item, ...patch } : item) });
  }
  return <>
    <p>Sınaq üçün nümunə ünvan yazın. Dəvət göndərilmir və hesaba giriş verilmir.</p>
    <label>Əməkdaşın e-poçtu<input type="email" autoComplete="off" value={email} placeholder="ad@example.com" maxLength={120} onChange={e => setEmail(e.target.value)}/></label>
    <button type="button" className={s.primary} disabled={members.length >= limit} onClick={invite}>Dəvəti sına · {members.length}/{limit}</button>
    {error && <p role="alert">{error}</p>}
    {members.map(member => <div className={s.card} key={member.email}>
      <strong>{member.email}</strong><small>{member.accepted ? "Sınaq · Dəvət qəbul edildi" : "Sınaq · Gözləyir"}</small>
      {custom ? roles.map(role => <label className={s.check} key={role}>
        <input type="checkbox" checked={member.rights.includes(role)} onChange={e => update(member, { rights:
          e.target.checked ? [...member.rights, role] : member.rights.filter(right => right !== role) })}/>{role}
      </label>) : <p>{roles[0]}</p>}
      {member.accepted && <p>Əməkdaşın görə biləcəyi bölmələr · {["Müraciətlər", "Elanlar", "Satışlar"].filter((_, i) => member.rights.includes(roles[i])).join(", ") || "Heç biri"}</p>}
      {!member.accepted && <button type="button" onClick={() => update(member, { accepted: true })}>Qəbulu sına</button>}
      <button type="button" onClick={() => { change({ members: members.filter(item => item !== member) }); setError(""); }}>
        {member.accepted ? "Girişi bağla" : "Dəvəti ləğv et"}
      </button>
    </div>)}
  </>;
}

export function Campaigns({ work, change, rows, simulate, url }: Props & { rows: Entry[]; simulate?: () => void; url?: string }) {
  const [name, setName] = useState("");
  const [cost, setCost] = useState("");
  const [notice, setNotice] = useState("");
  function add() {
    const value = name.trim();
    const amount = amountInCoins(cost);
    if (!value || amount == null) return setNotice("Reklam adını və xərci yoxlayın.");
    if (work.campaigns.some(row => row.name.toLocaleLowerCase("az") === value.toLocaleLowerCase("az"))) return setNotice("Bu reklam artıq siyahıdadır.");
    change({ campaigns: [{ name: value, cost: amount, visits: 0 }, ...work.campaigns] });
    setCost(""); setName(""); setNotice("");
  }
  return <>
    <p>Reklamın xərcini yazın. Satışa çevrilən müraciətlərə görə gəliri hesablayın.</p>
    <label>Reklamın adı<input placeholder="Instagram · Yaz kampaniyası" value={name} maxLength={64} onChange={e => setName(e.target.value)}/></label>
    <label>Reklam xərci (₼)<input inputMode="decimal" placeholder="100" value={cost} onChange={e => setCost(e.target.value.replace(/[^0-9,.]/g, ""))}/></label>
    <button type="button" className={s.primary} onClick={add}>Reklam əlavə et</button>
    {notice && <small role="status">{notice}</small>}
    {work.campaigns.map(item => {
      const result = report(work, rows, item);
      const link = url && campaignLink(url, item.name);
      return <section className={s.card} key={item.name}>
        <strong>{item.name}</strong>
        <div className={s.metrics}>
          {simulate && <span>Keçid<b>{item.visits}</b></span>}
          <span>Müraciət<b>{result.leads}</b></span><span>Satış<b>{result.sales}</b></span>
        </div>
        <div className={s.inline}>Xərc<strong>{money(item.cost)}</strong></div>
        <div className={s.inline}>Satışdan gəlir<strong>{money(result.revenue)}</strong></div>
        <div className={s.inline}>Bir müraciətin xərci<strong>{result.perLead === undefined ? "—" : money(result.perLead)}</strong></div>
        {result.ratio && <p>Hər 1 ₼ reklam xərcinə {result.ratio} ₼ satış düşür. Digər xərclər çıxılmayıb.</p>}
        {link && <details><summary>Reklam linki<ChevronDown size={16}/></summary>
          <p>{link}</p>
          <button type="button" onClick={async () => {
            try { await navigator.clipboard.writeText(link); setNotice("Link kopyalandı."); }
            catch { setNotice("Linki seçib kopyalayın."); }
          }}><Copy size={15}/>Linki kopyala</button>
        </details>}
        {simulate && <button type="button" onClick={() => {
          change({ activeCampaign: item.name, campaigns: work.campaigns.map(row => row === item ? { ...row, visits: row.visits + 1 } : row) });
          simulate();
        }}>Keçidi sına və qiymət soruş</button>}
      </section>;
    })}
    <small>{simulate ? "Yalnız sınaq keçidləri sayılır." : "Reklamı satış mərhələsində seçin. Keçidlərin avtomatik hesablanması hələ bağlıdır."}</small>
  </>;
}
