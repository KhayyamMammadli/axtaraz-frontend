import { useSyncExternalStore } from "react";

/** native: the phone's camera app opens; live: the camera is shown in the page (computers); none: no camera, no button */
export type CameraMode = "none" | "native" | "live";

let mode: CameraMode = "none";
const listeners = new Set<() => void>();

async function detect() {
  let found: CameraMode = "none";
  if (window.matchMedia("(hover: none) and (pointer: coarse)").matches) found = "native";
  else {
    // mediaDevices exists only on HTTPS and localhost
    const devices = await navigator.mediaDevices?.enumerateDevices().catch(() => []);
    if (devices?.some(device => device.kind === "videoinput")) found = "live";
  }
  if (found === mode) return;
  mode = found;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    navigator.mediaDevices?.addEventListener?.("devicechange", detect);
    void detect();
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) navigator.mediaDevices?.removeEventListener?.("devicechange", detect);
  };
}

export function useCameraMode() {
  return useSyncExternalStore(subscribe, () => mode, (): CameraMode => "none");
}
