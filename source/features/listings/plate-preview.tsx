import { plateLayoutLabels as layoutLabels, plateNumberText, type PlateLayout, type PlateNumber } from "./registration-plates";
import { plateArtwork } from "./plate-artwork";
import styles from "./plate-preview.module.css";

export function PlatePreview({ plate, layout, compact }: { plate: PlateNumber; layout: PlateLayout; compact?: boolean }) {
  const { source, width, height } = plateArtwork(plate, layout);
  return (
    <div className={styles.platePreview} data-plate-layout={layout} data-compact={compact || undefined} role="img" aria-label={`${layoutLabels[layout]} nömrə görünüşü: ${plateNumberText(plate)}`}>
      <img className={styles.plateImage} src={`data:image/svg+xml,${encodeURIComponent(source)}`}
        alt="" aria-hidden="true" width={width} height={height} draggable={false} />
    </div>
  );
}
