"use client";

import { ChevronDown, Gauge } from "lucide-react";
import { useEffect, useRef, useState, type RefObject, type ComponentPropsWithoutRef } from "react";
import styles from "./video-player.module.css";

const speeds = [0.5, 1, 1.25, 1.5, 2];
const label = (rate: number) => rate.toString().replace(".", ",") + "×";

type Props = ComponentPropsWithoutRef<"video"> & { videoRef?: RefObject<HTMLVideoElement | null> };

export function VideoPlayer({ videoRef, controls: nativeControls = true, ...props }: Props) {
  const local = useRef<HTMLVideoElement>(null);
  const player = videoRef ?? local;
  const controls = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [rate, setRate] = useState(1);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const root = controls.current;
    if (!open || !root) return;
    // The public preview renders inside its own document.
    const doc = root.ownerDocument;
    const dismiss = (event: Event) => {
      if (!root.contains(event.target as Node)) setOpen(false);
    };
    const dialog = root.closest("dialog");
    const reset = () => setOpen(false);
    dialog?.addEventListener("close", reset);
    doc.addEventListener("pointerdown", dismiss, true);
    doc.addEventListener("focusin", dismiss);
    return () => {
      dialog?.removeEventListener("close", reset);
      doc.removeEventListener("pointerdown", dismiss, true);
      doc.removeEventListener("focusin", dismiss);
    };
  }, [open]);

  function close() {
    setOpen(false);
    toggle.current?.focus({ preventScroll: true });
  }

  return <>
    <video {...props} controls={nativeControls} playsInline ref={player} onRateChange={event => {
      setRate(event.currentTarget.playbackRate);
      props.onRateChange?.(event);
    }}/>
    <div ref={controls} className={styles.controls} onKeyDown={event => {
      if (open && event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        close();
      }
    }}>
      <button type="button" data-preview-toggle ref={toggle} className={styles.toggle}
        aria-expanded={open} aria-label={`Oynatma sürəti, ${label(rate)}`}
        onClick={() => setOpen(!open)}>
        <Gauge size={17} aria-hidden="true"/>{label(rate)}<ChevronDown size={15} aria-hidden="true"/>
      </button>
      {open && <div className={styles.options} role="group" aria-label="Oynatma sürəti">
        {speeds.map(speed => <button key={speed} type="button" data-preview-toggle
          aria-pressed={rate === speed} onClick={() => {
            if (player.current) player.current.playbackRate = speed;
            close();
          }}>{label(speed)}</button>)}
      </div>}
    </div>
  </>;
}
