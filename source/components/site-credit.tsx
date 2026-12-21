import styles from "./site-credit.module.css";

/** "© <current year> Axtar.az - created by gentense.com": the bottom line of the footer and of the mobile menu */
export function SiteCredit({ className }: { className?: string }) {
  return (
    <span className={className}>
      © {new Date().getFullYear()} Axtar.az - created by{" "}
      <a className={styles.credit} href="https://gentense.com/" target="_blank" rel="noopener noreferrer">gentense.com</a>
    </span>
  );
}

export const siteCreditMenuClass = styles.menu;
