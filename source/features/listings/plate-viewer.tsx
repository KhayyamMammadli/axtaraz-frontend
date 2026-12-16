"use client";

import { useRef, useState } from "react";
import { PlatePreview } from "./plate-preview";
import { plateLayoutLabels, type PlateLayout, type PlateNumber } from "./registration-plates";
import styles from "./plate-preview.module.css";

export function PlateLayoutControl({ layout, onChange }: { layout: PlateLayout; onChange: (layout: PlateLayout) => void }) {
  return (
    <div className={styles.viewerChoices} role="group" aria-label="Nömrə görünüşü">
      {(["long", "short"] as const).map(format => (
        <button key={format} type="button" aria-pressed={layout === format} onClick={() => onChange(format)}>
          {plateLayoutLabels[format]}
        </button>
      ))}
    </div>
  );
}

export function PlateViewer({ plate, hidden, compact }: { plate: PlateNumber; hidden?: boolean; compact?: boolean }) {
  const [layout, setLayout] = useState<PlateLayout>("long");
  const dialog = useRef<HTMLDialogElement>(null);
  const [withChip, setWithChip] = useState(true);

  return (
    <div className={styles.viewer} hidden={hidden}>
      <div className={styles.viewerStage} data-compact-viewer={compact || undefined}><PlatePreview plate={plate} layout={layout} withChip={withChip} /></div>
      <div className={styles.viewerControls}>
        {!compact && <button className={styles.expand} type="button" onClick={() => dialog.current?.showModal()}>Böyüt</button>}
        <PlateLayoutControl layout={layout} onChange={setLayout} />
        <div className={styles.viewerChoices} role="group" aria-label="Çip görünüşü">
          <button type="button" aria-pressed={withChip} onClick={() => setWithChip(true)}>Çipli</button>
          <button type="button" aria-pressed={!withChip} onClick={() => setWithChip(false)}>Çipsiz</button>
        </div>
      </div>
      {!compact && <>
        <small className={styles.sample}>Çip yalnız görüntü nümunəsidir.</small>
        <dialog className={styles.expanded} ref={dialog} aria-label="Qeydiyyat nişanının iri görünüşü">
          <button className={styles.expand} type="button" onClick={() => dialog.current?.close()}>Bağla</button>
          <PlatePreview plate={plate} layout={layout} withChip={withChip}/>
          <PlateLayoutControl layout={layout} onChange={setLayout}/>
          <small className={styles.sample}>Çip yalnız görüntü nümunəsidir.</small>
        </dialog>
      </>}
    </div>
  );
}
