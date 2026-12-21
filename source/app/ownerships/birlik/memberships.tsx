import { ArrowRight, Check, Minus } from "lucide-react";
import { members } from "./members";
import styles from "./birlik.module.css";
import { benefits, plans } from "./plans";
import { ListingCard } from "@/features/listings/listing-card";
import { membershipListings } from "./membership-listings";

export function Memberships() {
  return <section className={styles.memberships}>
    <h2>Üzvlük paketləri</h2>
    <p>İştirak limitləri bir il üçün nəzərdə tutulub.</p>
    <div className="listing-grid feed-grid">
      {membershipListings.map(listing => <ListingCard key={listing.id} listing={listing}/>)}
    </div>
    <details className={styles.comparison}>
      <summary>Paketləri müqayisə et</summary>
      <div className={styles.matrix} role="region" aria-label="Üzvlük imkanları" tabIndex={0}>
        <table aria-label="Üzvlük paketlərinin müqayisəsi">
          <thead><tr><th scope="col">İmkanlar ({benefits.length})</th>{plans.map(plan => <th key={plan} scope="col">{plan}</th>)}</tr></thead>
          <tbody>{benefits.map(([name, ...values]) => <tr key={name}>
            <th scope="row">{name}</th>
            {values.map((value, i) => <td key={plans[i]}>{value === true ? <Check size={17} aria-label="Daxildir"/>
              : value === false ? <Minus size={15} aria-label="Daxil deyil"/> : value}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
    </details>
    <p>Üzvlük şərtlərini öyrənmək istəyirsiniz? <a href="#business-contact">Əlaqə saxla <ArrowRight size={16} aria-hidden="true"/></a></p>
  </section>;
}

export function MemberPortfolio() {
  return <>
    <h3 className={styles.memberHeading}>Əməkdaşlıq etdiyimiz qurumların bir qismi</h3>
    <ul className={styles.members}>{members.map(({ name, logo }) =>
      <li key={name}><img src={logo.src} alt={name} loading="lazy"/></li>)}</ul>
  </>;
}
