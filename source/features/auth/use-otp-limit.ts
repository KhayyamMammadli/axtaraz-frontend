import { useEffect, useState } from "react";
import { AuthError } from "./client-api";

/** 45 san · 1 dəq 05 san · 23 saat 59 dəq */
export function formatWait(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const two = (value: number) => String(value).padStart(2, "0");
  if (minutes >= 60) return `${Math.floor(minutes / 60)} saat ${two(minutes % 60)} dəq`;
  return minutes ? `${minutes} dəq ${two(seconds % 60)} san` : `${seconds} san`;
}

// A missing Retry-After only affects the local countdown. The server enforces its own limit.
export function useOtpLimit() {
  const [until, setUntil] = useState(0);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!until) return;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setSeconds(left);
      if (!left) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [until]);

  function handleError(error: unknown) {
    if (error instanceof AuthError && error.status === 429) {
      const delay = error.retryAfter ?? 30;
      setUntil(Date.now() + delay * 1000);
      setSeconds(delay);
      // With the wait of the server its message is the reason; the countdown is shown next to it
      if (error.retryAfter) return error.message;
      return "Cəhd limiti aşılıb. Bir qədər sonra yenidən cəhd edin.";
    }
    if (error instanceof AuthError) return error.message;
    return "Cavab alınmadı. Bağlantını yoxlayıb yenidən cəhd edin.";
  }

  /** Another number has its own limit */
  function reset() { setUntil(0); setSeconds(0); }

  return { seconds, handleError, reset };
}
