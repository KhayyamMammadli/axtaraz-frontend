"use client";

import { useState } from "react";
import { PlatePreview } from "./plate-preview";
import { plateLayoutLabels, type PlateLayout, type PlateNumber } from "./registration-plates";
import styles from "./plate-preview.module.css";

export function PlateViewer({ plate, hidden }: { plate: PlateNumber; hidden?: boolean }) {
  const [layout, setLayout] = useState<PlateLayout>("long");
  const [withChip, setWithChip] = useState(true);

  return (
    <div className={styles.viewer} hidden={hidden}>
      <div className={styles.viewerStage}><PlatePreview plate={plate} layout={layout} withChip={withChip} /></div>
      <div className={styles.viewerControls}>
        <div className={styles.viewerChoices} role="group" aria-label="Nömrə görünüşü">
          {(["long", "short"] as const).map(format => (
            <button key={format} type="button" aria-pressed={layout === format} onClick={() => setLayout(format)}>
              {plateLayoutLabels[format]}
            </button>
          ))}
        </div>
        <div className={styles.viewerChoices} role="group" aria-label="Çip görünüşü">
          <button type="button" aria-pressed={withChip} onClick={() => setWithChip(true)}>Çipli</button>
          <button type="button" aria-pressed={!withChip} onClick={() => setWithChip(false)}>Çipsiz</button>
        </div>
      </div>
    </div>
  );
}
