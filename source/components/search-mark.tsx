import styles from "./search-mark.module.css";

export function SearchMark({ size = 18, className }: { size?: number; className?: string }) {
  return <svg
    aria-hidden="true"
    width={size}
    height={size}
    className={className ? `${styles.mark} ${className}` : styles.mark}
  />;
}
