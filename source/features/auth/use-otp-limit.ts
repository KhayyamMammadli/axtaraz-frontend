import { useEffect, useState } from "react";
import { AuthError } from "./client-api";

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
      return "Cəhd limiti aşılıb. Bir qədər sonra yenidən cəhd edin.";
    }
    if (error instanceof AuthError) return error.message;
    return "Cavab alınmadı. Bağlantını yoxlayıb yenidən cəhd edin.";
  }

  return { seconds, handleError };
}
