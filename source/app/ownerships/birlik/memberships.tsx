import { ArrowRight } from "lucide-react";
import { members } from "./members";
import styles from "./birlik.module.css";

export function Memberships() {
  return <section className={styles.memberships}>
    <div>
      <h2>Birliyə üzvlük</h2>
      <p>Biznesinizə uyğun üzvlük paketini seçmək üçün bizimlə əlaqə saxlayın.</p>
    </div>
    <a href="#business-contact">Əlaqə saxla <ArrowRight size={17} aria-hidden="true"/></a>
  </section>;
}

export function MemberPortfolio() {
  return <>
    <h3 className={styles.memberHeading}>Əməkdaşlıq etdiyimiz qurumların bir qismi</h3>
    <ul className={styles.members}>{members.map(({ name, logo }) =>
      <li key={name}><img src={logo.src} alt={name} loading="lazy"/></li>)}</ul>
  </>;
}
