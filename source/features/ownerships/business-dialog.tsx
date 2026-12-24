import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import styles from "./business-dialog.module.css";

type Props = {
  title: string;
  subtitle: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  className?: string;
  onClose: () => void;
};

export function BusinessDialog({ title, subtitle, children, footer, wide, className, onClose }: Props) {
  const heading = useId();
  const ref = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog className={[styles.dialog, className].filter(Boolean).join(" ")} data-wide={wide || undefined} ref={ref} aria-labelledby={heading}
    onCancel={event => { event.preventDefault(); event.stopPropagation(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <header>
      <div><span>{subtitle}</span><h2 id={heading}>{title}</h2></div>
      <button aria-label="Bağla" type="button" onClick={onClose}><X size={19}/></button>
    </header>
    <div className={styles.body}>{children}</div>
    {footer && <footer>{footer}</footer>}
  </dialog>;
}
