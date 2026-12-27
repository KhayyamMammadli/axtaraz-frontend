import { useEffect, useState } from "react";
import Link from "next/link";
import { readAllowance } from "./listing-allowance";
import styles from "./business-form.module.css";

export function ListingAllowanceHint({ businessId }: { businessId: number }) {
  const [attempt, setAttempt] = useState(0);
  const [value, setValue] = useState<number | "loading">();
  useEffect(() => {
    const controller = new AbortController();
    setValue("loading");
    readAllowance(businessId, AbortSignal.any([controller.signal, AbortSignal.timeout(6500)])).then(count => {
      if (!controller.signal.aborted) setValue(count);
    });
    return () => controller.abort();
  }, [businessId, attempt]);
  return <div className={styles.automatic} role="status">
    {value === "loading" ? "Elan limiti yoxlanılır…" : value === undefined ?
      "Qalan limit məlum deyil. Yerləşdirəndə yenidən yoxlanacaq." :
      value === 0 ? <>Elan limiti bitib. <Link href="/account/businesses" target="_blank" rel="noopener">Paketə bax ↗</Link></> :
      <>Qalan limit · {value} elan<strong>Dərcdən sonra {value - 1} elan yeri qalacaq.</strong></>}
    {(value === undefined || value === 0) && <button type="button" className={styles.inlineAction}
      onClick={() => setAttempt(n => n + 1)}>Yenidən yoxla</button>}
  </div>;
}
