import Link from "next/link";
import type { useListingBusiness } from "./use-listing-business";
import styles from "./business-form.module.css";

export function ListingAllowanceHint({ info }: { info: ReturnType<typeof useListingBusiness> }) {
  const value = info.loading ? "loading" : info.remaining;
  return <div className={styles.automatic} role="status">
    {value === "loading" ? "Elan limiti yoxlanılır…" : value === undefined ?
      "Qalan limit məlum deyil. Yerləşdirəndə yenidən yoxlanacaq." :
      value === 0 ? <>Elan limiti bitib. <Link href="/account/businesses" target="_blank" rel="noopener">Paketə bax ↗</Link></> :
      <>Qalan limit · {value} elan<strong>Dərcdən sonra {value - 1} elan yeri qalacaq.</strong></>}
    {(value === undefined || value === 0) && <button type="button" className={styles.inlineAction}
      onClick={info.retry}>Yenidən yoxla</button>}
  </div>;
}
