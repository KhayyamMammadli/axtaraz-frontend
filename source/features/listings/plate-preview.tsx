import { plateLayoutLabels as layoutLabels, plateNumberText, type PlateLayout, type PlateNumber } from "./registration-plates";
import { plateTypeface } from "./plate-typeface";
import styles from "./plate-preview.module.css";

export function PlatePreview({ plate, layout, compact }: { plate: PlateNumber; layout: PlateLayout; compact?: boolean }) {
  return (
    <div className={styles.platePreview} data-plate-layout={layout} data-compact={compact || undefined} role="img" aria-label={`${layoutLabels[layout]} nömrə görünüşü: ${plateNumberText(plate)}`}>
      <div className={`${styles.plateFace} ${plateTypeface.className}`} aria-hidden="true">
        <span className={styles.country}>
          <span className={styles.flag} />
          <span>AZ</span>
        </span>
        <span className={styles.region}>{plate.region}</span>
        <span className={styles.series}>{plate.series}</span>
        <span className={styles.serial}>{plate.serial}</span>
      </div>
    </div>
  );
}
