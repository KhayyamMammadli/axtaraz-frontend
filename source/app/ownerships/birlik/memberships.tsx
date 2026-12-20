import { ArrowRight, Check, ChevronDown, Minus } from "lucide-react";
import { members } from "./members";
import styles from "./birlik.module.css";

// Birlik membership prospectus, December 2026. Limits are annual.
const plans = ["Paket 1", "Paket 2", "Paket 3", "Paket 4"] as const;
type Limit = string | number | boolean;
type Row = [string, Limit, Limit, Limit, Limit];
const all = (title: string): Row => [title, true, true, true, true];
const fromSecond = (title: string): Row => [title, false, true, true, true];
const highest = (title: string): Row => [title, false, false, false, true];
const unlimited = "Limitsiz";
const visits: Row = ["Ofis ziyarəti", 10, 30, 48, unlimited];
const tribune: Row = ["Tribuna", 3, 8, 12, unlimited];
const training: Row = ["Akademiya təlimləri", 8, 15, 24, unlimited];
const benefits: Row[] = [
  visits, tribune, ["Biznes Karvanı", 5, 12, 18, unlimited], ["Vendor masası", 3, 10, 12, unlimited],
  ["Axtar.az-da xüsusi profil", "2 ay", "5 ay", "8 ay", unlimited],
  all("Xüsusi əməkdaşlıq görüşündə iştirak"), all("Expert Group görüşləri"), all("Birlik gecəsi"),
  all("Birlik Awards"), all("Birgə tədbirlər"), training, ["Fərdi biznes məsləhəti", 3, 10, 24, unlimited],
  all("Konfranslar"), all("Biznes səfərləri"), all("Grand CEO Tour / International Grand CEO Tour"),
  ["B2G tədbirlərində iştirak", 3, 5, 8, unlimited],
  fromSecond("Dövlət qurumlarının rəhbərləri və nümayəndələri ilə qapalı görüşlər"),
  all("Sahibkarlar qrupunda reklam"), all("Sosial şəbəkələrdə tanıtım"), all("Radioda çıxış"),
  fromSecond("TV-də iştirak"), all("Sahibkarın özəl tanıtım çəkilişi"),
  ["Xəbər, vakansiya və tədbir paylaşımları", 5, 12, 24, unlimited],
  all("birlikcemiyyeti.com saytında tərəfdaş kimi təqdimat"), fromSecond("Brandwall-da loqo nümayişi"),
  fromSecond("B2B görüşlərdə fonda loqo nümayişi"), ["Təqdimat", "5 dəq.", "15 dəq.", "Təqdimat", "Xüsusi təqdimat"],
  all("B2B özəl təqdimat hüququ"), all("Forum və sərgilərdə sponsorluq və stend"),
  all("Sponsorluq imkanlarından istifadə"), highest("Birlik tədbirlərində xüsusi baş sponsor"),
  ["Komitələr", "Üzv", "Rəhbər", "Rəhbər", "Rəhbər"], all("Səsvermə hüququ"),
  fromSecond("Komitə sədri və ya sədr müavini seçilmək hüququ"),
  ["Direktorlar Şurasına seçilmək hüququ", false, false, true, true],
  fromSecond("Azərbaycanın regionlarında şəhərlər üzrə nümayəndəlik"), fromSecond("Şəxsi əlaqələndirici"),
  highest("Birlik tədbirlərində VIP status"), highest("İllik xüsusi biznes təqdimatı"),
  all("Tərəfdaşlararası endirimlər"), all("Sosial fəaliyyətlərdə iştirak"), all("Üzvlük sertifikatı"),
  fromSecond("Törəmə şirkətlər üçün ödənişsiz üzvlük"),
];

export function Memberships() {
  return <section className={styles.memberships}>
    <h2>Üzvlük paketləri</h2>
    <p>İştirak limitləri bir il üçün nəzərdə tutulub.</p>
    <div className={styles.packages}>
      {plans.map((plan, i) => <article key={plan}>
        <h3>{plan}</h3>
        <dl>{[visits, tribune, training].map(row =>
          <div key={row[0]}><dt>{row[0]}</dt><dd>{row[i + 1]}</dd></div>)}</dl>
      </article>)}
    </div>
    <details>
      <summary>{benefits.length} üzvlük imkanını müqayisə et <ChevronDown size={18}/></summary>
      <div className={styles.matrix} role="region" aria-label="Üzvlük imkanları" tabIndex={0}>
        <table>
          <thead><tr><th scope="col">İmkanlar</th>{plans.map(plan => <th key={plan} scope="col">{plan}</th>)}</tr></thead>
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
