"use client";

import { useRef, useState } from "react";
import { FileText, X } from "lucide-react";
import { LetterDraft } from "./reference-letters";
import card from "./profile-card.module.css";
import styles from "./portfolio.module.css";

export function LetterPreviewButton({ businessTitle }: { businessTitle: string }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  return <>
    <button type="button" aria-haspopup="dialog" className={card.launch} onClick={() => {
      setOpen(true);
      dialog.current?.showModal();
    }}>
      <FileText size={17} aria-hidden="true"/>Məktuba önbaxış
    </button>
    <dialog className={card.dialog} ref={dialog} onClose={() => setOpen(false)} aria-label="Tövsiyə məktubu">
      {open && <div className={styles.editor}>
        <header><h2>Tövsiyə məktubu</h2>
          <button type="button" aria-label="Bağla" onClick={() => dialog.current?.close()}><X size={19}/></button>
        </header>
        <LetterDraft businessTitle={businessTitle}/>
      </div>}
    </dialog>
  </>;
}
