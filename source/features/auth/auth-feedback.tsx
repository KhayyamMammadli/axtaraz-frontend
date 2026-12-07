"use client";

import { CircleAlert, CircleCheck, X } from "lucide-react";
import styles from "./login.module.css";

export function AuthFeedback({ error, success, onDismiss }: { error?: string; success?: string; onDismiss: () => void }) {
  const message = error || success;
  if (!message) return null;
  const Icon = error ? CircleAlert : CircleCheck;
  return <div className={styles.registerToast} data-kind={error ? "error" : "success"}>
    <div role={error ? "alert" : "status"} className={styles.registerToastContent}>
      <Icon size={20} aria-hidden="true"/>
      <ul>{message.split("\n").map((line, index) => <li key={index}>{line}</li>)}</ul>
    </div>
    <button type="button" aria-label="Bildirişi bağla" onClick={onDismiss}><X size={18} aria-hidden="true"/></button>
  </div>;
}
