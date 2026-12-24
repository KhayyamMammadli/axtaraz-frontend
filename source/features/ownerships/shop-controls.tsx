import { useState, type ReactNode } from "react";
import { Download } from "lucide-react";
import type { Shop } from "./shop-trial";
import s from "./owner-workspace.module.css";
import c from "./shop.module.css";

export type Controls = { shop: Shop; update: (next: Shop) => void };
export function ExportButton({ run, children }: { run: () => Promise<void>; children: ReactNode }) {
  const [progress, setProgress] = useState("");
  const busy = progress === "Hazırlanır…";
  return <div className={c.export}>
    <button disabled={busy} type="button" onClick={async () => {
      setProgress("Hazırlanır…");
      try { await run(); setProgress(""); }
      catch { setProgress("Fayl hazırlanmadı. Yenidən yoxlayın."); }
    }}><Download size={16}/>{children}</button>
    {progress && <p role="status">{progress}</p>}
  </div>;
}
export function Action({ children, disabled, click }: { children: ReactNode; disabled?: boolean; click: () => void }) {
  return <button type="button" disabled={disabled} className={s.primary} onClick={click}>{children}</button>;
}
