import { members } from "./members";
import styles from "./birlik.module.css";

export function Memberships() {
  return <section className={styles.memberships}>
    <h2>Birliyə üzvlük</h2>
    <p>Üzvlük haqqında məlumat üçün bizimlə əlaqə saxlayın.</p>
    <h2>Birliyin üzvləri</h2>
    <p>2026-cı ilin dekabr təqdimatında yer alan şirkət və təşkilatlar</p>
    <ul className={styles.members}>{members.map(({ name, logo }) =>
      <li key={name}><img src={logo.src} alt={name} loading="lazy"/></li>)}</ul>
  </section>;
}
