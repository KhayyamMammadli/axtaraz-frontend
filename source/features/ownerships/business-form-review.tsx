import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BusinessDialog } from "./business-dialog";
import { profileChanges, sectionChanges, sectionRows, sectionTitle, type Editing, type FormState } from "./business-form";
import { submitProfile, submitSection } from "./business-save";
import { homeBody, menuBody, savePageSettings, type PageSettings, type SectionKey } from "./page-api";
import { areaTitle } from "./sector-selection";
import type { MenuSettings } from "./profile-menu";
import styles from "./business-form.module.css";

type Options = {
  edit?: Editing; form: FormState; initial: FormState; setup: MenuSettings; home?: MenuSettings;
  allows: (key: SectionKey) => boolean; socials: boolean; menuAllowed: boolean; homeAllowed: boolean;
};

/** Choices of the owner that need no approval: menu, home page, fields of activity, delivery and credit */
export function settingsChanges({ edit, form, initial, setup, home, menuAllowed, homeAllowed }: Omit<Options, "allows" | "socials">) {
  const body: PageSettings = {};
  const labels: string[] = [];
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
  const areas = (setup.areas ?? []).map(String);
  if (!same((edit?.settings.areas ?? []).map(String), areas)) {
    body.areas = areas;
    labels.push("Fəaliyyət sahələri — " + (setup.areas ?? []).map(areaTitle).join(", "));
  }
  if (menuAllowed && !same(edit ? menuBody(edit.settings) : { order: [], hidden: [] }, menuBody(setup))) { body.menu = menuBody(setup); labels.push("Menyu"); }
  if (homeAllowed && home && !same(edit?.home && homeBody(edit.home), homeBody(home))) { body.home = homeBody(home); labels.push("Ana səhifə"); }
  const { delivery, credit } = form.data;
  if (delivery !== initial.data.delivery || credit !== initial.data.credit) {
    body.options = { delivery, credit };
    labels.push("Çatdırılma və kredit");
  }
  return { body, labels };
}

export function useBusinessChanges(options: Options) {
  const { edit, form, initial, allows, socials } = options;
  const [dialog, setDialog] = useState<"review" | "discard">();
  const [error, setError] = useState("");
  const [progress, setProgress] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState("");
  // What was accepted before an error: a second press sends only the rest
  const done = useRef(new Set<string>());
  const changes = edit ? profileChanges(initial, form) : [];
  const sections = edit ? sectionChanges(initial, form, allows) : [];
  const settings = edit ? settingsChanges(options) : { body: {}, labels: [] };
  const approval = changes.length + sections.length > 0;
  const dirty = !!edit && !receipt && (approval || settings.labels.length > 0);
  useEffect(() => {
    if (!dirty) return;
    function protect(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = true; }
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [dirty]);

  function review() {
    setError("");
    setDialog("review");
  }

  async function confirm() {
    if (!edit || busy || !dirty) return;
    setBusy(true);
    setError("");
    const id = edit.source.id;
    async function step(name: string, value: unknown, run: () => Promise<unknown>) {
      const key = name + JSON.stringify(value);
      if (done.current.has(key)) return;
      await run();
      done.current.add(key);
    }
    try {
      for (const key of sections) await step(key, sectionRows(key, form), () => submitSection(id, key, form, setProgress));
      if (settings.labels.length) await step("settings", settings.body, () => savePageSettings(id, settings.body));
      if (changes.length) {
        setProgress("Məlumatlar göndərilir…");
        await submitProfile(id, changes, form, socials, edit.source.updated_at, setProgress);
      }
      setReceipt(approval ? "Dəyişikliklər təsdiqə göndərildi." + (changes.length
        ? " Əsas məlumatlar yoxlanana qədər biznes səhifəniz müvəqqəti görünmür."
        : " Təsdiqə qədər səhifədə əvvəlki məlumat görünür.") : "Dəyişikliklər saxlanıldı.");
      setDialog(undefined);
      window.scrollTo({ top: 0, behavior: "instant" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Dəyişikliklər saxlanılmadı.");
    } finally { setBusy(false); setProgress(""); }
  }

  const close = () => { if (!busy) setDialog(undefined); };
  const discard = dialog === "discard";
  return {
    dirty, busy, review, cancel: () => setDialog("discard"),
    receipt: receipt && edit && <section className={styles.receipt}>
      <h1>Biznesi redaktə et</h1><p role="status">{receipt}</p>
      <Link prefetch={false} href={edit.back}>Geri qayıt</Link>
    </section>,
    modal: dialog && edit && <BusinessDialog title={discard ? "Dəyişikliklərdən imtina edilsin?" : "Dəyişiklikləri yoxlayın"}
      subtitle={edit.source.title} onClose={close} footer={<div className={styles.actions}>
        {error && <p role="alert">{error}</p>}
        {busy && progress && <p role="status">{progress}</p>}
        <button type="button" onClick={close} disabled={busy}>{discard ? "Redaktəyə davam et" : "Geri"}</button>
        {discard ? <Link prefetch={false} href={edit.back}>İmtina et</Link> :
          <button type="button" onClick={confirm} disabled={busy}>
            {busy ? "Göndərilir…" : approval ? "Təsdiqə göndər" : "Yadda saxla"}
          </button>}
      </div>}>
      {discard ? <p>Yadda saxlanmamış dəyişikliklər itəcək.</p> : <>
        {changes.length > 0 && <div className={styles.review}>
          <strong>Admin təsdiqinə göndəriləcək</strong>
          <ul>{changes.map(change => <li key={change.field}><strong>{change.label}</strong>
            {(change.before || change.after) && <><del>{change.before || "Boş"}</del>{change.after || "Silinir"}</>}</li>)}</ul>
          {(["logo", "cover"] as const).map(kind => {
            if (!changes.some(change => change.field === kind)) return null;
            const label = kind === "logo" ? "Loqo" : "Örtük";
            const image = form.pictures[kind][0];
            return <div className={styles.imageChange} key={kind}>{image && <img alt={label} src={image.url}/>}
              <span>{label} · {image?.name || "Silinir"}</span></div>;
          })}
          <p>Bu məlumatlar yoxlanana qədər biznes səhifəniz müvəqqəti görünməyəcək.</p>
        </div>}
        {sections.length > 0 && <div className={styles.review}>
          <strong>Təsdiqdən sonra yenilənəcək bölmələr</strong>
          <ul>{sections.map(key => <li key={key}>{sectionTitle(key)} · {sectionRows(key, form).length || "silinir"}</li>)}</ul>
          <p>Təsdiqə qədər səhifədə bu bölmələrin əvvəlki məlumatı görünür.</p>
        </div>}
        {settings.labels.length > 0 && <div className={styles.review}>
          <strong>Dərhal tətbiq olunacaq</strong>
          <p>{settings.labels.join(" · ")}</p>
        </div>}
      </>}
    </BusinessDialog>,
  };
}
