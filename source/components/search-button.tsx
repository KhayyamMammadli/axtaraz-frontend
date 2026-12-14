import { SearchMark } from "@/components/search-mark";
import styles from "./search-button.module.css";

export function SearchButton({ label = "Axtar", pending }: { label?: string; pending?: boolean }) {
  return (
    <button type="submit" className={styles.button} aria-label={label} disabled={pending}>
      <svg className={styles.wordmark} width="56" height="15" viewBox="90 70 1574 420" fill="currentColor" aria-hidden="true">
        <use href="/img/logo.svg#axtar-wordmark" />
      </svg>
      <span className={styles.mark}><SearchMark size={19} /></span>
    </button>
  );
}
