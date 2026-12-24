import { members } from "./members";
import styles from "./birlik.module.css";

export function MemberPortfolio() {
  return <>
    <h3 className={styles.memberHeading}>Əməkdaşlıq etdiyimiz qurumların bir qismi</h3>
    <ul className={styles.members}>{members.map(({ name, logo }) =>
      <li key={name}><img src={logo.src} alt={name} loading="lazy"/></li>)}</ul>
  </>;
}
