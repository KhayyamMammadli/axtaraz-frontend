"use client";

import { useEffect, useRef, useState } from "react";
import { Eye, EyeOff, TriangleAlert, X } from "lucide-react";
import { estimatedRestoreDate } from "@/features/auth/restore-period";
import styles from "./account-cabinet.module.css";

/**
 * Account deletion: shows what will happen, deletes only after the customer accepts and confirms with the password.
 */
export function DeleteAccountDialog({ onClose, onConfirm }: { onClose: () => void; onConfirm: (password: string) => Promise<void> }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const lock = useRef(false);
  const [until] = useState(() => estimatedRestoreDate());
  const [accepted, setAccepted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    dialog.current?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);
  const close = () => { if (!pending) onClose(); };
  return <dialog ref={dialog} className={`${styles.profileDialog} ${styles.deleteAccountDialog}`} aria-labelledby="delete-account-title" aria-busy={pending}
    onCancel={event => { event.preventDefault(); close(); }}>
    <div className={styles.modalHeading}>
      <span className={`${styles.modalSymbol} ${styles.dangerSymbol}`}><TriangleAlert size={23}/></span>
      <div><h2 id="delete-account-title">Hesabı silmək istəyirsiniz?</h2><p>Davam etməzdən əvvəl nələrin baş verəcəyini oxuyun.</p></div>
      <button type="button" onClick={close} disabled={pending} aria-label="Bağla"><X size={20}/></button>
    </div>
    <ul className={styles.deleteConsequences}>
      <li>Hesabınız dərhal deaktiv olunacaq və çıxış edəcəksiniz.</li>
      <li>Bütün elanlarınız, biznesləriniz və bloq yazılarınız saytdan və axtarışdan çıxarılacaq.</li>
      <li><strong>14 gün</strong> ərzində (təxminən {until} tarixinədək) nömrəniz və şifrənizlə yenidən daxil olub hesabı bərpa edə bilərsiniz — elanlar, bizneslər və yazılar da geri qayıdacaq.</li>
      <li>14 gün keçdikdən sonra bərpa mümkün olmayacaq, nömrəniz və e-poçtunuz azad ediləcək.</li>
    </ul>
    <form onSubmit={async event => {
      event.preventDefault();
      if (!accepted || lock.current) return;
      lock.current = true;
      const password = String(new FormData(event.currentTarget).get("password") || "");
      setPending(true); setError("");
      try { await onConfirm(password); }
      catch (failure) { lock.current = false; setError(failure instanceof Error ? failure.message : "Hesab silinmədi."); setPending(false); }
    }}>
      <label>Təsdiq üçün şifrəniz<span className={styles.passwordField}>
        <input name="password" type={visible ? "text" : "password"} autoComplete="current-password" required disabled={pending} placeholder="Cari şifrəniz"/>
        <button type="button" onClick={() => setVisible(value => !value)} aria-label={visible ? "Şifrəni gizlət" : "Şifrəni göstər"} aria-pressed={visible}>{visible ? <EyeOff size={19}/> : <Eye size={19}/>}</button>
      </span></label>
      <label className={styles.acceptRow}>
        <input type="checkbox" checked={accepted} onChange={event => setAccepted(event.currentTarget.checked)} disabled={pending}/>
        <span>Yuxarıdakı nəticələri oxudum, başa düşdüm və hesabımın silinməsini qəbul edirəm.</span>
      </label>
      {error && <p className={styles.formError} role="alert">{error}</p>}
      <div className={styles.modalFooter}>
        <button type="button" onClick={close} disabled={pending}>İmtina et</button>
        <button type="submit" className={styles.dangerSubmit} disabled={!accepted || pending}>{pending ? "Silinir…" : "Hesabı sil"}</button>
      </div>
    </form>
  </dialog>;
}
