"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { adjustCrop, type Crop, type CropHandle } from "./crop";
import styles from "./image-search.module.css";

const handles = [
  { id: "top-left", label: "Yuxarı sol künc" },
  { id: "top-right", label: "Yuxarı sağ künc" },
  { id: "bottom-left", label: "Aşağı sol künc" },
  { id: "bottom-right", label: "Aşağı sağ künc" },
] as const;

export function CropEditor({ src, crop, onChange, onError, disabled }: {
  src: string;
  crop: Crop;
  onChange: (crop: Crop) => void;
  onError: () => void;
  disabled: boolean;
}) {
  const drag = useRef<{
    id: number; x: number; y: number; width: number; height: number; crop: Crop; handle: CropHandle;
  } | null>(null);
  const [ratio, setRatio] = useState<number>();
  const selection = {
    left: `${crop.left * 100}%`, top: `${crop.top * 100}%`,
    width: `${(crop.right - crop.left) * 100}%`, height: `${(crop.bottom - crop.top) * 100}%`,
  };

  function start(event: PointerEvent<HTMLDivElement>) {
    if (disabled || event.button !== 0) return;
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-crop-handle]");
    const handle = target?.dataset.cropHandle as CropHandle | undefined;
    if (!handle) return;
    const { width, height } = event.currentTarget.getBoundingClientRect();
    if (!width || !height) return;
    event.preventDefault();
    target?.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, width, height, crop, handle };
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current || current.id !== event.pointerId || disabled) return;
    onChange(adjustCrop(current.crop, current.handle,
      (event.clientX - current.x) / current.width, (event.clientY - current.y) / current.height));
  }

  function keyboard(event: KeyboardEvent, handle: CropHandle) {
    if (disabled) return;
    const directions = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (!Object.hasOwn(directions, event.key)) return;
    const [x, y] = directions[event.key as keyof typeof directions];
    event.preventDefault();
    event.stopPropagation();
    const step = event.shiftKey ? 0.05 : 0.01;
    onChange(adjustCrop(crop, handle, x * step, y * step));
  }

  return <div className={styles.cropStage}>
    <div className={styles.cropFrame} style={ratio ? { width: `min(100%, calc(var(--crop-height) * ${ratio}))`, aspectRatio: ratio } : undefined}
      onPointerDown={start} onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}>
      <img src={src} alt="Axtarış üçün seçilən şəkil" draggable={false} onError={onError}
        onLoad={event => setRatio(event.currentTarget.naturalWidth / event.currentTarget.naturalHeight)}/>
      <div className={styles.cropMask} aria-hidden="true">
        <div className={styles.cropShade} style={selection}/>
      </div>
      <div className={styles.cropSelection} data-crop-handle="move" tabIndex={disabled ? -1 : 0}
        role="group" aria-label="Axtarış sahəsi" onKeyDown={event => keyboard(event, "move")}
        style={selection}>
        {handles.map(({ id, label }) => <button key={id} type="button" disabled={disabled}
          className={styles.cropHandle} data-crop-handle={id} aria-label={label}
          onKeyDown={event => keyboard(event, id)}/>)}
      </div>
    </div>
  </div>;
}
