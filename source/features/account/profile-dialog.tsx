"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UserRound, X } from "lucide-react";
import { formatMobileNumber, formattedPhoneInput } from "@/features/auth/phone";
import { saveDraft } from "@/features/messages/thread-drafts";
import { profileLabels, profileRequest, type ProfileField, type ProfileValues } from "./profile-change";
import styles from "./account-cabinet.module.css";

type Props = { customer: ProfileValues & { id: number }; onClose: () => void };

export function ProfileDialog({ customer, onClose }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<ProfileValues>(() => ({
    name: customer.name, last_name: customer.last_name, email: customer.email,
    mobile_number: formatMobileNumber(customer.mobile_number),
  }));
  const [submitted, setSubmitted] = useState(false);
  const { errors, contacts, message } = profileRequest(customer, values);
  useEffect(() => {
    dialog.current?.showModal();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, []);
  return <dialog ref={dialog} className={styles.profileDialog} onCancel={onClose}
    aria-labelledby="profile-dialog-title" aria-describedby="profile-dialog-note"
    onClick={event => {
      if (event.target !== event.currentTarget) return;
      const rect = event.currentTarget.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose();
    }}>
    <div className={styles.modalHeading}>
      <span className={styles.modalSymbol}><UserRound size={23}/></span>
      <div>
        <h2 id="profile-dialog-title">Şəxsi məlumatlar</h2>
        <p id="profile-dialog-note">Dəyişiklik üçün dəstəyə müraciət hazırlayın. Göndərməzdən əvvəl mətnə baxa bilərsiniz. Profil avtomatik dəyişmir.</p>
      </div>
      <button type="button" onClick={onClose} aria-label="Bağla"><X size={20}/></button>
    </div>
    <form noValidate onSubmit={event => {
      event.preventDefault();
      setSubmitted(true);
      if (!message) {
        const first = event.currentTarget.elements.namedItem(Object.keys(errors)[0]);
        if (first instanceof HTMLInputElement) first.focus();
        return;
      }
      const key = customer.id + ":support:profile";
      saveDraft(key + ":subject", "Profil məlumatlarının yenilənməsi");
      saveDraft(key, message);
      router.push("/messages?view=support&ticket=new&topic=profile");
    }}>
      {(Object.keys(profileLabels) as ProfileField[]).map(field => {
        const error = submitted && errors[field];
        return <label key={field}>{profileLabels[field]}
          <input name={field} type={field === "mobile_number" ? "tel" : field === "email" ? "email" : "text"}
            autoComplete={field === "mobile_number" ? "tel-national" : field === "name" ? "given-name" : field === "last_name" ? "family-name" : "email"}
            maxLength={field === "email" ? 254 : 100} value={values[field]} aria-invalid={!!error} aria-describedby={error ? "profile-error-" + field : undefined}
            onChange={event => {
              const value = field === "mobile_number" ? formattedPhoneInput(event.currentTarget) : event.target.value;
              setValues(current => ({ ...current, [field]: value }));
            }}/>
          {contacts.includes(field) && <small>Hazırda profildə · {customer[field] || "Göstərilməyib"}</small>}
          {error && <span role="alert" id={"profile-error-" + field}>{error}</span>}
        </label>;
      })}
      {contacts.length > 0 && <p role="status">Yeni əlaqə məlumatı yalnız müraciət mətninə əlavə olunur. Təsdiq kodu göndərilmir.</p>}
      {submitted && !message && !Object.keys(errors).length && <p role="status">Yeniləmək istədiyiniz məlumatı dəyişin.</p>}
      <button className={styles.profileRequest} type="submit">Müraciətə bax</button>
    </form>
    <Link prefetch={false} className={styles.profileAction} href="/messages?view=support">Dəstəyə yaz</Link>
  </dialog>;
}
