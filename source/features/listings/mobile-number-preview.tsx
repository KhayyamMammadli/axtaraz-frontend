import { localMobileNumberText, type MobileNumber } from "./mobile-numbers";
import styles from "./mobile-number.module.css";

export function MobileNumberPreview({ number, compact }: { number: MobileNumber; compact?: boolean }) {
  const text = localMobileNumberText(number);
  return <div className={styles.numberPreview} data-compact={compact || undefined} role="img" aria-label={`Mobil nömrə ${text}`}>
    <span className={styles.previewDigits} aria-hidden="true">{text}</span>
  </div>;
}
