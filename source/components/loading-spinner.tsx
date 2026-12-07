import { LoaderCircle } from "lucide-react";
import styles from "./loading-spinner.module.css";

export function LoadingSpinner({ label = "Yüklənir", size = "section" }: {
  label?: string;
  size?: "inline" | "section" | "page";
}) {
  return <span className={styles.spinner} data-size={size} role="status">
    <LoaderCircle aria-hidden="true"/>
    <span className={styles.screenReader}>{label}</span>
  </span>;
}
