import { useCallback, useEffect, useRef, useState } from "react";

function cameraProblem(error: unknown) {
  const name = error instanceof Error ? error.name : "";
  if (name === "NotAllowedError") return "Kameraya icazə verilməyib. Brauzerin ünvan sətrindən kameraya icazə verin.";
  if (name === "NotFoundError") return "Kamera tapılmadı.";
  if (name === "NotReadableError") return "Kamera başqa proqramda istifadə olunur. Onu bağlayıb yenidən cəhd edin.";
  return "Kamera açılmadı. Yenidən cəhd edin.";
}

/** Shows the live camera in `video` until the component goes away. Only video recording requests a microphone. */
export function useCameraStream(width: number, height: number, microphone = false, paused = false) {
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [withSound, setWithSound] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let stream: MediaStream | undefined;
    const stop = () => stream?.getTracks().forEach(track => track.stop());
    setReady(false);
    setError("");
    setWithSound(false);
    if (paused) return;
    const camera = { facingMode: { ideal: "environment" }, width: { ideal: width }, height: { ideal: height } };
    async function open() {
      try {
        return await navigator.mediaDevices.getUserMedia({ video: camera, audio: microphone });
      } catch (problem) {
        if (!microphone || cancelled) throw problem;
        // A denied, missing or occupied microphone must not prevent silent recording.
        return navigator.mediaDevices.getUserMedia({ video: camera, audio: false });
      }
    }
    open().then(async result => {
      stream = result;
      if (cancelled || !video.current) { stop(); return; }
      const audio = result.getAudioTracks()[0];
      setWithSound(!!audio && audio.readyState === "live");
      if (audio) audio.onended = () => { if (!cancelled) setWithSound(false); };
      video.current.srcObject = result;
      await video.current.play();
    }).catch(problem => {
      stop();
      if (!cancelled) setError(cameraProblem(problem));
    });
    return () => { cancelled = true; stop(); };
  }, [attempt, width, height, microphone, paused]);

  const onPlaying = useCallback(() => setReady(true), []);
  const retry = useCallback(() => setAttempt(value => value + 1), []);
  return { video, ready, withSound, error, setError, onPlaying, retry };
}
