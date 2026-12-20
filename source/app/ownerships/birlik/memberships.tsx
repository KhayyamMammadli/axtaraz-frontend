import { members } from "./members";
import styles from "./birlik.module.css";

export function Memberships() {
  return <section className={styles.memberships}>
    <h2>Birliyə üzvlük</h2>
    <p>Üzvlük haqqında məlumat üçün bizimlə əlaqə saxlayın.</p>
  </section>;
}

export function MemberPortfolio() {
  return <>
    <h3 className={styles.memberHeading}>Əməkdaşlıq etdiyimiz qurumların bir qismi</h3>
    <ul className={styles.members}>{members.map(({ name, logo }) =>
      <li key={name}><img src={logo.src} alt={name} loading="lazy"/></li>)}</ul>
  </>;
}
