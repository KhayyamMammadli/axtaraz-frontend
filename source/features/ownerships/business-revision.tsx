"use client";

import { useEffect, useRef } from "react";
import { ArrowLeft, Clock3 } from "lucide-react";
import { week } from "./business-schedule";
import { useOwnershipFormOptions } from "./use-ownership-form-options";
import { accountNetworks, menuLabels, socialLabels, type Revision } from "./profile-revision";
import { useProfileEditor, type ProfileEditor } from "./use-profile-editor";
import { useCardAccess } from "./use-card-access";
import type { Ownership } from "./api";
import { PublicPreview } from "@/components/public-preview";
import { BusinessProfile } from "./business-profile";
import { EditorPreview } from "@/components/editor-preview";
import { BusinessTextFields } from "./business-text-fields";
import { profileTemplate } from "./create-fields";
import editorLayout from "@/components/editor-layout.module.css";
import form from "./business-editor.module.css";
import styles from "./business-revision.module.css";

type Props = { editor: ProfileEditor };
type Field = Exclude<keyof Revision, "days" | "menu" | "logo" | "cover">;

function TextField({ editor, field, label, limit, rows, type = "text" }: Props & {
  field: Field; label: string; limit?: number; rows?: number; type?: string;
}) {
  const value = editor.state!.draft[field];
  const props = {
    id: "revision-" + field, value, maxLength: limit, disabled: editor.busy,
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      let next = event.target.value;
      if (field === "phone") next = next.replace(/[^0-9+]/g, "").replace(/(?!^)\+/g, "").slice(0, 13);
      editor.patch({ [field]: next });
    },
  };
  return <label className={styles.field}>
    <span>{label}{rows && limit && <small aria-hidden="true">{value.length}/{limit}</small>}</span>
    {rows ? <textarea {...props} rows={rows}/> : <input {...props} type={type}/>}
  </label>;
}

function Choices({ editor, field, options }: Props & { field: "menu" | "days"; options: string[] }) {
  const draft = editor.state!.draft;
  return <div className={styles.options} id={"revision-" + field} tabIndex={-1}>
    {options.map((key, i) => {
      const selected = field === "days" ? draft.days.includes(i + 1) : draft.menu.includes(key);
      return <button key={key} type="button" aria-pressed={selected} onClick={() => {
        if (field === "days") editor.patch({ days: selected ? draft.days.filter(day => day !== i + 1) : [...draft.days, i + 1] });
        else editor.patch({ menu: selected ? draft.menu.filter(id => id !== key) : [...draft.menu, key] });
      }}>{field === "days" ? key : menuLabels[key] ?? key}</button>;
    })}
  </div>;
}

function AccountMenu({ editor }: Props) {
  const options = useOwnershipFormOptions();
  if (options.error) return <button type="button" onClick={options.retry}>Menyu seçimlərini yenidən yüklə</button>;
  if (!options.data) return <p>Seçimlər yüklənir…</p>;
  return <Choices editor={editor} field="menu" options={options.data.menu_links}/>;
}

function RevisionDialog({ editor }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const modal = ref.current!;
    modal.showModal();
    return () => modal.close();
  }, []);
  const { dialog, changes, busy, error } = editor;
  const discard = dialog === "discard", receipt = dialog === "receipt";
  const title = discard ? "Dəyişikliklər silinsin?" : receipt ? "Sorğunun detalları" : "Dəyişiklikləri yoxlayın";
  return <dialog className={styles.dialog} ref={ref} aria-label={title}
    onCancel={event => { event.preventDefault(); editor.closeDialog(); }}>
    <h2>{title}</h2>
    {!discard && <>
      <p>Yeni məlumatlar yalnız admin təsdiqindən sonra ictimai profildə görünəcək.</p>
      {changes.map(change => <div className={styles.diff} key={change.field}>
        <strong>{change.label}</strong>
        {change.before.length > 100
          ? <details><summary>Əvvəlki mətn</summary><p>{change.before}</p></details>
          : <span className={styles.previous}>{change.before || "Boş"}</span>}
        {(change.field === "logo" || change.field === "cover") && editor.state
          ? <img src={editor.state.draft[change.field]} alt={change.after}/>
          : <ins>{change.after || "Silinir"}</ins>}
      </div>)}
    </>}
    {error && <p role="alert" className={styles.alert}>{error}</p>}
    <footer>
      <button type="button" disabled={busy} onClick={editor.closeDialog}>{receipt ? "Bağla" : "Geri"}</button>
      {!receipt && <button type="button" disabled={busy} className={styles.primary} onClick={editor.confirm}>
        {busy ? "Gözləyin…" : discard ? "Sil" : "Təsdiqə göndər"}
      </button>}
    </footer>
  </dialog>;
}

function BusinessFields({ editor }: Props) {
  const { business, state, patch } = editor;
  const { draft, social } = state!;
  const text = (field: "title" | "slogan" | "description") => ({
    id: "revision-" + field, value: draft[field],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => patch({ [field]: event.target.value }),
  });
  const gallery = business.images_full ?? business.images ?? [];
  return <>
    <h2>Biznes məlumatları</h2>
    <div className={styles.context}>
      {[business.category?.title, business.city?.title, business.subway?.title, business.package?.title].filter(Boolean).join(" · ")}
    </div>
    <h3>Ümumi məlumatlar</h3>
    <BusinessTextFields name={text("title")} slogan={text("slogan")} about={text("description")}/>
    <h3>Biznes səhifəsinin bölmələri</h3>
    <AccountMenu editor={editor}/>
    <h3>Vizual materiallar</h3>
    <div className={styles.images}>
      {(["logo", "cover"] as const).map(key => {
        const src = key === "logo" ? business.main_image_full || business.main_image : business.cover_image_full || business.cover_image;
        return <div key={key}>
          {src && <img src={src} alt={key === "logo" ? "Biznes loqosu" : "Örtük şəkli"}/>}
        </div>;
      })}
    </div>
    {gallery.length > 0 && <div className={form.thumbnails}>{gallery.map((src,i) =>
      <div key={i}><img src={src} alt={"Qalereya " + (i+1)}/></div>)}</div>}
    <h3>İş günləri</h3>
    <Choices editor={editor} field="days" options={week}/>
    <h3>Əlaqə məlumatları</h3>
    <TextField editor={editor} field="phone" label="İş telefonu" type="tel"/>
    <h3>Sosial şəbəkələr</h3>
    {social ? accountNetworks.map(field =>
      <TextField key={field} field={field} editor={editor} label={socialLabels[field]} limit={350}/>)
      : <p>Paket üzrə redaktə icazəsi təsdiqlənməyib. Mövcud keçidlər saxlanacaq.</p>}
    <details className={styles.fixed}>
      <summary>Dəyişməyən məlumatlar</summary>
      <p>Şablon · {profileTemplate(business.template).title}</p>
      {business.subdomain && <p>Subdomen · {business.subdomain}</p>}
      <p>{business.address}</p><p>{business.url}</p>
      <p>Kateqoriya, şəhər, şablon, subdomen və qalereya bu formada dəyişdirilmir.
        {" Şəkillər, ünvan və sayt da olduğu kimi saxlanacaq."}</p>
    </details>
  </>;
}

function ReviewForm({ editor }: Props) {
  const { business, busy, changes, error, dialog } = editor;
  const label = changes.length ? "Yoxla (" + changes.length + ")" : "Dəyişiklikləri yoxla";
  const disabled = busy || !changes.length;
  return <div className={form.layout}>
    <form id="business-editor-form" className={`${form.panel} ${form.form} ${editorLayout.form}`} noValidate inert={busy}
      onSubmit={event => { event.preventDefault(); editor.review(); }}>
      <BusinessFields editor={editor}/>
      <button type="submit" className={form.submit} disabled={disabled}>{label}</button>
    </form>
    <EditorPreview className={form.panel + " " + form.preview} formId="business-editor-form"
      title="Önbaxış" submitLabel={label} submitDisabled={disabled}>
      <PublicPreview>
        <BusinessProfile draft preview={false} offers={null} posts={[]} categories={[]} query="" page={1}
          business={{ ...business, id: 0 }}/>
      </PublicPreview>
    </EditorPreview>
    {error && !dialog && <p className={styles.alert} role="alert">{error}</p>}
  </div>;
}

export function BusinessRevision({ business }: { business: Ownership }) {
  const access = useCardAccess(business);
  const editor = useProfileEditor(business, access);
  const { submitted, editing, busy, error } = editor;
  return <div className={`${form.page} ${styles.page} ${editorLayout.editor}`} data-business-editor>
    <div className="page-shell">
      <div className={editorLayout.heading}>
        <button type="button" className={styles.back} aria-label="Profilə qayıt" disabled={busy && editing} onClick={editor.cancel}><ArrowLeft size={21}/></button>
        <h1>Biznesi redaktə et</h1>
      </div>
      {submitted ? <section className={form.panel + " " + styles.receipt}>
        <Clock3 size={25}/>
        <h2 role="status">Sorğu göndərildi</h2>
        <p>Dəyişikliklərin statusunu biznes kabinetində yoxlayın.</p>
        <button onClick={editor.cancel}>Biznesə qayıt</button>
        <button onClick={editor.receipt}>Sorğuya bax</button>
      </section> : editing ? <>
        <p className={styles.note}>Məlumatları yoxlayıb təsdiqə göndərin. Yenidən paket seçməyə ehtiyac yoxdur.</p>
        <ReviewForm editor={editor}/>
      </> : <div className={form.panel + " " + styles.receipt}>
        <p role="status">{error || (access.checking || busy || access.allowed ? "Biznes yüklənir…" :
          access.failed ? "Redaktə icazəsi yoxlanılmadı." : "Yalnız səlahiyyətli hesab biznesi redaktə edə bilər.")}</p>
        {error && <button onClick={editor.retry}>Yenidən cəhd et</button>}
        {access.failed && <button onClick={() => window.location.reload()}>Yenidən cəhd et</button>}
      </div>}
      {editor.dialog && editor.state && <RevisionDialog editor={editor}/>}
    </div>
  </div>;
}
