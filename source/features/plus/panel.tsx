"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import styles from "./plus.module.css";

export function Panel({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return createPortal(<dialog ref={ref} className={styles.panel} aria-labelledby={id}
    onCancel={close} onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className={styles.content}>
      <header><h2 id={id}>{title}</h2>
        <button type="button" aria-label="Bağla" className={styles.close} onClick={close}><X size={19}/></button>
      </header>
      {children}
    </div>
  </dialog>, document.body);
}
