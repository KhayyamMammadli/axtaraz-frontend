"use client";

import { Video } from "lucide-react";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useCameraMode } from "./use-camera";
import { VideoCameraDialog } from "./video-camera-dialog";

type VideoCameraButtonProps = {
  maxSeconds: number;
  className?: string;
  disabled?: boolean;
  onVideo: (file: File) => void;
  beforeOpen?: (open: () => void) => void;
};

/** "Video çək": the phone's own camera app or a recorder in the page; shown only when the device has a camera */
export function VideoCameraButton({ className, disabled, maxSeconds, onVideo, beforeOpen }: VideoCameraButtonProps) {
  const mode = useCameraMode();
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  if (mode === "none" || (mode === "live" && typeof MediaRecorder === "undefined")) return null;

  function openCamera() {
    if (mode === "native") input.current?.click();
    else setOpen(true);
  }

  return <>
    <button type="button" className={className} disabled={disabled}
      onClick={() => beforeOpen ? beforeOpen(openCamera) : openCamera()}>
      <Video size={17} aria-hidden="true"/>Video çək
    </button>
    {mode === "native" && <input ref={input} hidden type="file" accept="video/*" capture="environment"
      onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) onVideo(file);
      }}/>}
    {open && createPortal(<VideoCameraDialog maxSeconds={maxSeconds} onClose={() => setOpen(false)} onVideo={onVideo}/>, document.body)}
  </>;
}
