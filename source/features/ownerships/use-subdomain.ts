import { useEffect, useState } from "react";
import { checkBusinessSubdomain } from "./check-subdomain";
import { subdomainPattern } from "./create-fields";

type Result = { name: string; available?: boolean; choices?: string[] };

export function useSubdomain(name: string, unchanged: boolean) {
  const [result, setResult] = useState<Result>();
  const [attempt, setAttempt] = useState(0);
  const checking = !unchanged && subdomainPattern.test(name);
  const current = checking && result?.name === name ? result : undefined;

  useEffect(() => {
    if (!checking) return;
    const controller = new AbortController();
    const { signal } = controller;
    const timer = setTimeout(async () => {
      try {
        const { available } = await checkBusinessSubdomain(name, signal);
        if (signal.aborted) return;
        setResult({ name, available });
        if (available) return;
        const candidates = ["az", "01"].map(suffix => name.slice(0, 28) + suffix).filter(value => value !== name);
        const choices = await Promise.all(candidates.map(async value => {
          const check = await checkBusinessSubdomain(value, signal).catch(() => null);
          return check?.available ? [value] : [];
        }));
        if (!signal.aborted) setResult({ name, available, choices: choices.flat() });
      } catch {
        if (!signal.aborted) setResult({ name });
      }
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [name, checking, attempt]);

  const status = !name ? "empty" : unchanged ? "assigned" : !checking ? "invalid"
    : !current ? "pending" : current.available === undefined ? "error" : current.available ? "free" : "taken";
  const messages = {
    empty: "Yalnız adı yazın. Sonuna .axtar.az avtomatik əlavə olunur.",
    assigned: "Bu ünvan hazırda biznesinizə aiddir.",
    invalid: "5–30 kiçik latın hərfi və rəqəm yazın. Nöqtə və boşluq işlətməyin.",
    pending: "Ünvan yoxlanır…",
    error: "Ünvanı yoxlamaq mümkün olmadı. Yenidən cəhd edin.",
    free: name + ".axtar.az hazırda boşdur. Ünvan yalnız təsdiqdən sonra sizə ayrılır.",
    taken: "Bu ünvanı seçmək olmur. Başqa ad yazın.",
  };
  return {
    status, message: messages[status], choices: current?.choices ?? [],
    reset: () => setResult(undefined),
    retry: () => { setResult(undefined); setAttempt(n => n + 1); },
    taken: (value: string) => setResult({ name: value, available: false }),
  };
}
