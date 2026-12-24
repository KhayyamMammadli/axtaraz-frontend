import { useState } from "react";
import { ArrowRight, Check, Minus, Building2, Users, Mic2, GraduationCap, Handshake, Presentation } from "lucide-react";
import shared from "@/features/ownerships/activity.module.css";
import styles from "./birlik.module.css";
import { membershipListings } from "./membership-listings";
import { BusinessListingGrid } from "@/features/ownerships/business-listing-grid";
import { birlikId } from "@/features/ownerships/business-cards";
import { benefits, plans } from "./plans";

export function MembershipPanel({ active, contact }: { active: string; contact: boolean }) {
  const events = active === "events";
  return <section className={styles.memberships}>
    {active === "membership" && <BusinessListingGrid items={membershipListings} profileId={birlikId}/>}
    {events ? <Events/> : <Comparison/>}
    {contact && <p>{events ? "Növbəti tədbirin tarixini öyrənmək istəyirsiniz?" : "Üzvlük şərtlərini öyrənmək istəyirsiniz?"}
      <a href="#business-contact">Əlaqə saxla <ArrowRight size={16} aria-hidden="true"/></a>
    </p>}
  </section>;
}

const eventTypes = [
  { name: "Ofis ziyarəti", icon: Building2, text: "Şirkətlərin fəaliyyəti ilə yerində tanışlıq və əməkdaşlıq görüşləri." },
  { name: "Tribuna", icon: Mic2, text: "Məhsul və xidmətlərinizi digər sahibkarlara təqdim etmək imkanı." },
  { name: "Akademiya təlimləri", icon: GraduationCap, text: "Biznesin inkişafı üçün praktiki təlimlər." },
  { name: "Biznes Karvanı", icon: Users, text: "Yeni işgüzar əlaqələr üçün sahibkarlarla görüşlər." },
  { name: "Vendor masası", icon: Handshake, text: "Təchizatçılar və potensial tərəfdaşlarla tanışlıq." },
  { name: "B2G tədbirlərində iştirak", icon: Presentation, text: "Biznes və dövlət qurumlarının nümayəndələri ilə görüşlər." },
];

function Events() {
  const [plan, setPlan] = useState(0);
  return <>
    <div className={shared.tools}>
      <h3 className={shared.subtitle}>İllik iştirak limitləri</h3>
      <div className={shared.filters} role="group" aria-label="Üzvlük paketi">
        {plans.map((name, index) => <button key={name} type="button" aria-pressed={plan === index}
          onClick={() => setPlan(index)}>{name}</button>)}
      </div>
    </div>
    <div className={shared.grid} aria-live="polite">
      {eventTypes.map(({name, icon: Icon, text}) => {
        const limit = benefits.find(row => row[0] === name)?.[plan + 1];
        if (!limit) return null;
        return <article key={name} className={shared.card}>
          <span className={shared.kicker}><Icon size={18} aria-hidden="true"/>{typeof limit === "number" ? `${limit} dəfə` : limit}</span>
          <h3>{name}</h3><p>{text}</p>
        </article>;
      })}
    </div>
  </>;
}

function Comparison() {
  return <details className={styles.comparison}>
      <summary>Paketləri müqayisə et</summary>
      <p>İştirak limitləri bir il üçün nəzərdə tutulub.</p>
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
  </details>;
}
