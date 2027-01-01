"use client";

import { Camera } from "lucide-react";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CameraDialog } from "./camera-dialog";
import { fitCameraPhoto } from "./camera-photo";
import { useCameraMode } from "./use-camera";

type CameraButtonProps = {
  className?: string;
  disabled?: boolean;
  /** Runs on the click, before the camera opens */
  onOpen?: () => void;
  onPhoto: (file: File) => void;
};

/** "Şəkil çək": shown only when the device has a camera */
export function CameraButton({ className, disabled, onOpen, onPhoto }: CameraButtonProps) {
  const mode = useCameraMode();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [preparing, setPreparing] = useState(false);
  if (mode === "none") return null;

  async function take(file?: File) {
    if (!file) return;
    setPreparing(true);
    const photo = await fitCameraPhoto(file);
    setPreparing(false);
    onPhoto(photo);
  }

  return <>
    <button type="button" className={className} disabled={disabled || preparing} aria-busy={preparing} onClick={() => {
      onOpen?.();
      if (mode === "native") input.current?.click();
      else setOpen(true);
    }}>
      <Camera size={17} aria-hidden="true"/>{preparing ? "Hazırlanır…" : "Şəkil çək"}
    </button>
    {mode === "native" && <input ref={input} hidden type="file" accept="image/*" capture="environment" data-camera
      onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        void take(file);
      }}/>}
    {open && createPortal(<CameraDialog onClose={() => setOpen(false)} onPhoto={onPhoto}/>, document.body)}
  </>;
}
