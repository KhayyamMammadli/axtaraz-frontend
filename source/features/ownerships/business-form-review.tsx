import { useEffect, useState } from "react";
import Link from "next/link";
import { BusinessDialog } from "./business-dialog";
import type { Editing, FormState } from "./business-form";
import { formRevision, initialForm, localChanges, pendingSocials, scheduleFor } from "./business-form";
import { revisionChanges, revisionIssue } from "./profile-revision";
import { sendRevision } from "./profile-revision-api";
import { areaTitle } from "./sector-selection";
import type { MenuSettings } from "./profile-menu";
import { storefrontKey } from "./storefront";
import { saveMenu } from "./profile-menu-editor";
import { saveForm } from "./business-form-store";
import styles from "./business-form.module.css";

export function useBusinessChanges(edit: Editing | undefined, form: FormState, initial: FormState, days: number[], menu: string[], setup: MenuSettings, home?: MenuSettings) {
  const [dialog, setDialog] = useState<"review" | "discard">();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState("");
  const [approved] = useState(() => initialForm(edit && { ...edit, draft: undefined }));
  const normalized = { ...form, schedule: scheduleFor(days, form.schedule) };
  const local = edit ? localChanges(normalized, { ...initial, schedule: scheduleFor(edit.base.days, initial.schedule) }).labels : [];
  const draft = edit && formRevision(edit.base, form.data, days, menu);
  const changes = edit && draft ? revisionChanges(edit.base, draft) : [];
  if (edit) {
    if (JSON.stringify(edit.settings.areas) !== JSON.stringify(setup.areas)) local.push("Fəaliyyət sahələri — " + (setup.areas ?? []).map(areaTitle).join(", "));
    if (JSON.stringify([edit.settings.order, edit.settings.hidden]) !== JSON.stringify([setup.order, setup.hidden])) local.push("Menyu");
    if (JSON.stringify(edit.home) !== JSON.stringify(home)) local.push("Vitrin");
    if (JSON.stringify(edit.settings.works) !== JSON.stringify(setup.works)) local.push("Portfolio");
  }
  const dirty = !!edit && !receipt && !!(changes.length || local.length);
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
    if (!edit || !draft || busy || !dirty) return;
    setBusy(true);
    setError("");
    let stored = false;
    try {
      if (changes.length && !edit.example) {
        const issue = revisionIssue(draft, edit.base, false);
        if (issue) throw new Error(issue[1]);
      }
      if (local.length || edit.example) {
        const snapshot = localChanges(normalized, approved).draft;
        // Preserve unselected suggestions when saving other edits.
        for (const { key, value } of pendingSocials(edit)) {
          if (!form.data[key].trim() && snapshot.data) snapshot.data[key] = value;
        }
        // A sandbox example has no account endpoint. It can never submit or start a payment.
        if (edit.example) {
          snapshot.data = form.data;
          snapshot.exampleDays = days;
          snapshot.exampleMenu = menu;
        }
        await saveForm(edit.key, snapshot);
        saveMenu(edit.key, setup);
        if (home) saveMenu(storefrontKey(edit.key)!, home);
        stored = true;
      }
      if (changes.length && !edit.example) await sendRevision(edit.source, edit.base, draft);
      setReceipt(changes.length && !edit.example
        ? "Dəyişikliklər təsdiqə göndərildi." + (stored ? " Əlavə sahələr yalnız bu brauzerdə saxlanıldı." : "")
        : "Yalnız bu brauzerdə saxlanıldı. İctimai profil dəyişməyib.");
      setDialog(undefined);
      window.scrollTo({ top: 0, behavior: "instant" });
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Dəyişikliklər saxlanılmadı.";
      setError((stored ? "Yerli qaralama saxlanıldı. " : "") + message);
    } finally { setBusy(false); }
  }

  const close = () => { if (!busy) setDialog(undefined); };
  const discard = dialog === "discard";
  return {
    dirty, busy, review, cancel: () => setDialog("discard"),
    receipt: receipt && edit && <section className={styles.receipt}>
      <h1>Biznesi redaktə et</h1><p role="status">{receipt}</p>
      <Link href={edit.back}>Geri qayıt</Link>
    </section>,
    modal: dialog && edit && <BusinessDialog title={discard ? "Dəyişikliklərdən imtina edilsin?" : "Dəyişiklikləri yoxlayın"}
      subtitle={edit.source.title} onClose={close} footer={<div className={styles.actions}>
        {error && <p role="alert">{error}</p>}
        <button type="button" onClick={close} disabled={busy}>{discard ? "Redaktəyə davam et" : "Geri"}</button>
        {discard ? <Link href={edit.back}>İmtina et</Link> :
          <button type="button" onClick={confirm} disabled={busy}>
            {busy ? "Saxlanır…" : changes.length && !edit.example ? "Təsdiqə göndər" : "Bu cihazda saxla"}
          </button>}
      </div>}>
      {discard ? <p>Yadda saxlanmamış dəyişikliklər itəcək.</p> : <>
        {changes.length > 0 && <div className={styles.review}>
          <strong>{edit.example ? "Sınaq · yalnız bu brauzerdə" : "Admin təsdiqinə göndəriləcək"}</strong>
          <ul>{changes.map(change => <li key={change.field}><strong>{change.label}</strong>
            <del>{change.before || "Boş"}</del>{change.after || "Silinir"}</li>)}</ul>
        </div>}
        {local.length > 0 && <div className={styles.review}>
          <strong>Yalnız bu brauzerdə saxlanılacaq</strong>
          <p>{local.join(" · ")}</p>
          {(["logo", "cover"] as const).map(kind => {
            const label = kind === "logo" ? "Loqo" : "Örtük";
            if (!local.includes(label)) return null;
            const image = form.pictures[kind][0];
            return <div className={styles.imageChange} key={kind}>{image && <img alt={label} src={image.url}/>}
              <span>{label} · {image?.name || "Silinir"}</span></div>;
          })}
          <p>Bu sahələr hələ təsdiqə göndərilmir və ziyarətçilərə görünmür.</p>
        </div>}
      </>}
    </BusinessDialog>,
  };
}
