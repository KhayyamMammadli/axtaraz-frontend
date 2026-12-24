import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import type { Listing } from "../listings/data";
import { appendAnswers } from "./owner-workspace";
import { BusinessDialog } from "./business-dialog";
import { bakuDate } from "./business-time";
import { prepareRequest, type RequestFields, type RequestKind } from "./business-requests";
import { submitBusinessRequest } from "./business-requests-api";
import styles from "./business-requests.module.css";

type Props = {
  questions: string[];
  kind: RequestKind; title: string; businessId: number; catalog: Listing[]; close: () => void;
  demo?: (text: string, phone?: string) => void; openInbox: () => void;
};

export function RequestForm({ questions, kind, title, businessId, catalog, close, demo, openInbox }: Props) {
  const [answers, setAnswers] = useState<string[]>([]);
  const [values, setValues] = useState<RequestFields>({ kind, subject: "", note: "", phone: "", date: bakuDate(), time: "", consent: false });
  const [selected, select] = useState<Listing>();
  const listing = kind === "price" && catalog.find(item => item.id === selected?.id && item.title === values.subject);
  const listingNumber = listing && /^[1-9]\d*$/.test(listing.id) ? listing.id : undefined;
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const formId = useId();
  const sendingLock = useRef<AbortController | null>(null);
  useEffect(() => () => sendingLock.current?.abort(), []);
  const price = kind === "price";
  function change<K extends keyof RequestFields>(key: K, value: RequestFields[K]) {
    setError("");
    setValues(prev => ({ ...prev, [key]: value }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (sent || sendingLock.current) return;
    const result = prepareRequest(values);
    if (!result.text) return setError(result.error || "Məlumatları yoxlayın.");
    const text = listingNumber ? result.text + "\nElan № " + listingNumber : result.text;
    const controller = new AbortController();
    sendingLock.current = controller;
    setSending(true);
    setError("");
    try {
      if (demo) demo(price ? appendAnswers(text, questions, answers) : text, result.phone);
      else await submitBusinessRequest(businessId, text, controller.signal);
      if (!controller.signal.aborted) setSent(true);
    } catch (reason) {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Göndərilmədi. Yenidən yoxlayın.");
    } finally {
      if (!controller.signal.aborted) setSending(false);
      sendingLock.current = null;
    }
  }

  const suggestions = price && !listing ? catalog.filter(item =>
    item.title.toLocaleLowerCase("az").includes(values.subject.toLocaleLowerCase("az"))).slice(0, 8) : [];
  const heading = price ? "Qiymət soruş" : "Geri zəng sifarişi";
  return <BusinessDialog title={heading} subtitle={title} onClose={close} footer={sent ?
    demo ? <button type="button" className={styles.primary} onClick={openInbox}>Sahibkar kimi bax<ArrowRight size={18}/></button> :
      <a className={styles.primary} href={"/messages?business_id=" + businessId}>Söhbəti aç<ArrowRight size={18}/></a> :
    <button className={styles.primary} form={formId} type="submit" disabled={sending}>
      {sending ? "Göndərilir…" : demo ? "Sınaq sorğusu yarat" : price ? "Qiymət sorğusunu göndər" : "Zəng sifariş et"}
    </button>}>
    {sent ? <div className={styles.success} role="status">
      <CheckCircle2 size={32}/><strong>{demo ? "Sınaq sorğusu yaradıldı" : "Müraciət göndərildi"}</strong>
      <p>{demo ? "Sorğunu yalnız bu səhifədə görə bilərsiniz. Heç kimə mesaj getmədi." :
        price ? "Cavabı «Mesajlar»da görə bilərsiniz." : "İstəyiniz biznesə göndərildi. Zəng vaxtı hələ təsdiqlənməyib."}</p>
    </div> : <form id={formId} className={styles.form} onSubmit={submit} noValidate>
      <p className={styles.hint}>{demo ? "Sınaq rejimi · Nümunə məlumat yazın. Sorğu göndərilmir və səhifə yenilənəndə silinir." :
        "Müraciətiniz bu biznesə Axtar.az mesajı kimi gedəcək."}</p>
      {price ? <>
        <label>Məhsul və ya xidmət
          <input required value={values.subject} maxLength={200} placeholder={catalog.length ? "Adını yazın və ya elanı seçin" : "Məhsulun və ya xidmətin adını yazın"}
            onChange={event => { select(undefined); change("subject", event.target.value); }}/>
        </label>
        {listing && <small>{listingNumber && "Elan № " + listingNumber + " · "}Sorğu seçdiyiniz elana aiddir.</small>}
        {!!suggestions.length && <div className={styles.suggestions} aria-label="Biznesin elanları">
          {suggestions
            .map(item => <button type="button" key={item.id} onClick={() => { select(item); change("subject", item.title); }}>{item.title}{/^[1-9]\d*$/.test(item.id) && " · № " + item.id}</button>)}
        </div>}
      </> : <>
        <label>Telefon nömrəniz<input type="tel" inputMode="tel" autoComplete="off" placeholder="050 000 00 00" maxLength={22}
          value={values.phone} required onChange={event => change("phone", event.target.value.replace(/[^+0-9 ()-]/g, ""))}/></label>
        <div className={styles.when}>
          <label>Gün<input type="date" min={bakuDate()} required value={values.date} onChange={event => change("date", event.target.value)}/></label>
          <label>Saat (Bakı vaxtı)<input type="time" required value={values.time} onChange={event => change("time", event.target.value)}/></label>
        </div>
      </>}
      {price && questions.map((q, index) => <label key={q}>{q} <small>İstəyə görə</small>
        <input value={answers[index] ?? ""} maxLength={200} onChange={event => {
          const next = [...answers];
          next[index] = event.target.value;
          setAnswers(next);
        }}/>
      </label>)}
      <label>Əlavə məlumat <small>İstəyə görə</small>
        <textarea rows={3} maxLength={700} placeholder={price ? "Məsələn, neçə ədəd lazımdır?" : "Nə barədə danışmaq istəyirsiniz?"}
          value={values.note} onChange={event => change("note", event.target.value)}/></label>
      {!price && <label className={styles.consent}>
        <input type="checkbox" checked={values.consent} onChange={event => change("consent", event.target.checked)}/>
        Zəng üçün nömrəmi bu bizneslə paylaşmağa razıyam.
      </label>}
      {error && <p className={styles.error} role="alert">{error}</p>}
    </form>}
  </BusinessDialog>;
}
