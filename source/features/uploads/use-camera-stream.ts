import { useCallback, useEffect, useRef, useState } from "react";

function cameraProblem(error: unknown) {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError") return "Kameraya icazə verilməyib. Brauzerin ünvan sətrindən kameraya icazə verin.";
  if (name === "NotFoundError") return "Kamera tapılmadı.";
  if (name === "NotReadableError") return "Kamera başqa proqramda istifadə olunur. Onu bağlayıb yenidən cəhd edin.";
  return "Kamera açılmadı. Yenidən cəhd edin.";
}

/** Shows the live camera in `video` until the component goes away. No sound is taken: the site keeps none. */
export function useCameraStream(width: number, height: number) {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | undefined;
    const stop = () => stream?.getTracks().forEach(track => track.stop());
    setReady(false);
    setError("");
    navigator.mediaDevices.getUserMedia({
      audio: false,
      video: { facingMode: { ideal: "environment" }, width: { ideal: width }, height: { ideal: height } },
    }).then(async result => {
      stream = result;
      if (cancelled || !video.current) { stop(); return; }
      video.current.srcObject = result;
      await video.current.play();
    }).catch(problem => {
      stop();
      if (!cancelled) setError(cameraProblem(problem));
    });
    return () => { cancelled = true; stop(); };
  }, [attempt, width, height]);

  const onPlaying = useCallback(() => setReady(true), []);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  return { video, ready, error, setError, onPlaying, retry };
}
