"use client";

import { ContactRound, QrCode } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { Ownership } from "./api";
import styles from "./profile-card.module.css";

const ProfileCardDialog = dynamic(() => import("./profile-card-dialog").then(mod => mod.ProfileCardDialog), { ssr: false });

export type CardMode = "public" | "personal" | "qr";
type Props = {
  business: Ownership;
  editor?: boolean;
  compactOnMobile?: boolean;
  className?: string;
  mode?: CardMode;
  demoOwner?: boolean;
  onDownload?: () => void;
};

export function ProfileCardButton({ business, editor, compactOnMobile, className, mode = editor ? "personal" : "qr", demoOwner, onDownload }: Props) {
  const [open, setOpen] = useState(false);
  if (business.status !== "active" || !(business.id > 0 || business.localProfile?.slug)) return null;
  const label = { personal: "Vizit kartı hazırla", public: "Vizit kartı", qr: "Profilin QR kodu" }[mode];
  return <>
    <button type="button" title={label} aria-label={label} aria-haspopup="dialog"
      className={className ?? styles.launch} onClick={() => setOpen(true)}>
      {mode === "qr" ? <QrCode size={18} aria-hidden="true"/> : <ContactRound size={18} aria-hidden="true"/>}
      {compactOnMobile && mode === "qr" ? (
        <>
          <span className={styles.fullLabel}>{label}</span>
          <span className={styles.shortLabel}>QR</span>
        </>
      ) : label}
    </button>
    {open && <ProfileCardDialog business={business} initialMode={mode} demoOwner={demoOwner}
      onDownload={onDownload} onClose={() => setOpen(false)}/>}
  </>;
}
