import { mobileNumberGroups, mobileNumberText, type MobileNumber } from "./mobile-numbers";
import styles from "./mobile-number.module.css";

export function MobileNumberPreview({ number }: { number: MobileNumber }) {
  return <div className={styles.numberPreview} role="img" aria-label={`Mobil nömrə ${mobileNumberText(number)}`}>
    <span className={styles.previewLabel} aria-hidden="true">Mobil nömrə</span>
    <span className={styles.previewDigits} aria-hidden="true">
      {mobileNumberGroups(number).map((group, index) => <span key={index}>{group}</span>)}
    </span>
  </div>;
}
