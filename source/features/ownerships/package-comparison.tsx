import { useState, useSyncExternalStore } from "react";
import { Check, ChevronDown, Minus } from "lucide-react";
import { adServices, examplePrice, vipExample } from "./ad-discount";
import type { PackageQuote } from "./package-match";
import { comparisonPartner, hasDifference, priceDifference, serviceGroups, type ComparisonRow, type ComparisonValue } from "./package-comparison-data";
import { DifferencesToggle } from "./package-differences-toggle";
import styles from "./package-comparison.module.css";

const narrowScreen = "(max-width: 860px)";
function subscribe(notify: () => void) {
  const media = window.matchMedia(narrowScreen);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}
const compactView = () => window.matchMedia(narrowScreen).matches;
const desktopView = () => false;

function overview(plans: PackageQuote[]): ComparisonRow[] {
  return [
    { label: "Elan limiti", values: plans.map(p => p.ids.has(9) ? p.ads : false) },
    { label: "Reklam balansı", values: plans.map(p => p.credit + " ₼") },
    { label: "Reklam endirimi", values: plans.map(p => p.adDiscount + "%") },
    { label: "VIP nümunəsi", note: examplePrice + " ₼ əvəzinə", values: plans.map(p => vipExample(p.adDiscount).price) },
    { label: "Xidmət sayı", values: plans.map(p => p.count) },
    { label: "Funksiya sayı", values: plans.map(p => p.ids.size) },
    { label: "Əməkdaş hesabı", values: plans.map(p => p.ids.has(54) ? p.staff : false) },
    { label: "Filial sayı", values: plans.map(p => p.ids.has(55) ? p.branches : false) },
  ];
}

function CellValue({ value }: { value: ComparisonValue }) {
  if (value === true) return <span className={styles.included} role="img" aria-label="Daxildir"><Check size={14} strokeWidth={2.5}/></span>;
  if (value === false) return <span className={styles.absent} role="img" aria-label="Daxil deyil"><Minus size={16}/></span>;
  return value;
}

type Props = {
  quotes: PackageQuote[];
  selected: PackageQuote;
  onSelect: (plan: PackageQuote) => void;
};

type RowProps = {
  plans: PackageQuote[];
  selected: PackageQuote;
  row: ComparisonRow & { features?: ComparisonRow[] };
  detail?: boolean;
};

function PlanRow({ plans, selected, row, detail }: RowProps) {
  const [open, setOpen] = useState(false);
  const expandable = Boolean(row.features?.length);
  const label = <>
    {row.position && <span className={styles.number}>{row.position}</span>}
    <span>{row.label}{row.note && <small>{row.note}</small>}</span>
  </>;
  return <>
    <tr className={detail ? styles.detail : undefined}>
      <th scope="row">
        {expandable ? <button type="button" className={styles.expand} aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className={styles.label}>{label}</span><ChevronDown size={14} aria-hidden/>
        </button> : <div className={styles.label}>{label}</div>}
      </th>
      {plans.map((plan, index) => <td key={plan.slug} data-selected={plan.slug === selected.slug}>
        <CellValue value={row.values[index]}/>
      </td>)}
    </tr>
    {open && row.features?.map(feature =>
      <PlanRow key={feature.label} plans={plans} selected={selected} row={feature} detail/>)}
  </>;
}

export function PackageComparison({ quotes, selected, onSelect }: Props) {
  const compact = useSyncExternalStore(subscribe, compactView, desktopView);
  const [differences, setDifferences] = useState(false);
  const [alternative, setAlternative] = useState<string>();
  const partner = comparisonPartner(quotes, selected, alternative);
  const plans = compact ? [selected, partner] : quotes;
  const rows = overview(plans).filter(row => !differences || hasDifference(row));
  const groups = serviceGroups(plans, differences);

  if (differences) rows.unshift(priceDifference(plans, selected));

  function choose(slug: string) {
    const plan = quotes.find(item => item.slug === slug);
    if (!plan) return;
    if (plan.slug === partner.slug) setAlternative(selected.slug);
    onSelect(plan);
  }

  return <section id="package-comparison" className={styles.comparison} aria-label="Paketlərin müqayisəsi">
    <div className={styles.tools}>
      <h2>Müqayisə</h2>
      <DifferencesToggle checked={differences} onChange={setDifferences}/>
    </div>
    <div className={styles.scroll} tabIndex={0} role="region" aria-label="Paketlərin qiymət və xidmət cədvəli">
      <table aria-label={selected.days + " günlük paketlərin müqayisəsi"}>
        <thead><tr>
          <th scope="col">Paketin qiyməti<small>{selected.days} gün üçün</small></th>
          {plans.map((plan, index) => {
            const current = selected.slug === plan.slug;
            return <th key={compact ? index : plan.slug} scope="col" data-selected={current}>
              {compact ? <label className={styles.dropdown}>
                <small>{current ? "Seçiminiz" : "Digər paket"}</small>
                <span>{plan.name} <ChevronDown size={13} aria-hidden/></span>
                <strong>{plan.price} ₼</strong>
                <select value={plan.slug} aria-label={current ? "Seçilmiş paket" : "Müqayisə üçün paket"}
                  onChange={event => current ? choose(event.target.value) : setAlternative(event.target.value)}>
                  {quotes.filter(item => current || item.slug !== selected.slug).map(item =>
                    <option key={item.slug} value={item.slug}>{item.name}</option>)}
                </select>
              </label> : <button type="button" className={styles.plan} aria-pressed={current} onClick={() => onSelect(plan)}>
                <span>{current && <Check size={14} strokeWidth={2.5} aria-hidden/>}{plan.name}</span>
                <strong>{plan.price} ₼</strong>
              </button>}
            </th>;
          })}
        </tr></thead>
        <tbody className={styles.overview}>{rows.map(row =>
          <PlanRow key={row.label} plans={plans} selected={selected} row={row}/>)}</tbody>
        {groups.map(group => <tbody key={group.title}>
          <tr><th className={styles.section} scope="rowgroup" colSpan={plans.length + 1}>{group.title}</th></tr>
          {group.rows.map(row => <PlanRow key={row.position} plans={plans} selected={selected} row={row}/>)}
        </tbody>)}
      </table>
    </div>
    <p className={styles.note}>Endirim {adServices} xidmətlərinə aiddir.</p>
  </section>;
}
