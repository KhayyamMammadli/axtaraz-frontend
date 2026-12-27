import { useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, ChevronDown, ChevronRight } from "lucide-react";
import { BusinessDialog } from "./business-dialog";
import { manat, type PackageQuote } from "./package-match";
import { PackageContents } from "./package-difference";
import { DifferencesToggle } from "./package-differences-toggle";
import { PackagePeriod } from "./package-switcher";
import styles from "./package-services.module.css";

type Feature = PackageQuote["eligible"][number];
type PeriodChoice = { periods: number[]; onDays: (days: number) => void };

function FeatureValue({ feature }: { feature: Feature }) {
  return <>
    <p><b>Faydası nədir?</b> {feature.benefit}</p>
    {feature.example && <details className={styles.moreInfo}>
      <summary>Nümunə və nəticə <ChevronDown size={15} aria-hidden/></summary>
      {feature.highlights?.map(({ title, text }) => <p key={title}><b>{title}</b> {text}</p>)}
      <p><b>Məsələn</b> {feature.example}</p>
      <p><b>Nə vaxt faydalıdır?</b> {feature.when}</p>
      <p><b>Nəticəni necə yoxlamaq olar?</b> {feature.measure}</p>
    </details>}
  </>;
}

type Service = PackageQuote["items"][number];

export function ServiceBenefits({ service, members = service.members }: { service: Service; members?: Service["members"] }) {
  return <div className={styles.benefits}>
    {members.map(feature => <details key={feature.id} className={styles.feature} open={members.length === 1}>
      <summary>
        <span className={styles.number}>{service.position}.{service.members.indexOf(feature) + 1}</span>
        <span>{feature.name === service.name ? "Faydası və nümunə" : feature.name}</span>
        <ChevronDown size={16} aria-hidden/>
      </summary>
      <FeatureValue feature={feature}/>
    </details>)}
  </div>;
}

export function ServiceNumber({ service }: { service: Service }) {
  return <span className={styles.number}>{service.position}</span>;
}

export function IncludedServices({ plan }: { plan: PackageQuote }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" className={styles.included} aria-haspopup="dialog" onClick={() => setOpen(true)}>
      {plan.count} xidmət · {plan.ids.size} funksiya <ChevronRight size={14} aria-hidden/>
    </button>
    {open && createPortal(<BusinessDialog title={plan.name + " · " + plan.count + " xidmət"}
      subtitle={"Paketə daxil olan " + plan.ids.size + " funksiya"} onClose={() => setOpen(false)}>
      <div className={styles.includedList}>
        <p>Xidmətin adına toxunun, nəyə yaradığını görün.</p>
        <ServiceList plan={plan} compact/>
      </div>
    </BusinessDialog>, document.body)}
  </>;
}

function ServiceRow({ service, lower }: { service: Service; lower?: ReadonlySet<number> }) {
  const members = lower ? service.members.filter(member => !lower.has(member.id)) : service.members;
  return <li><details className={styles.explain}>
    <summary>
      <ServiceNumber service={service}/>
      <span>{service.name}
        <small>{service.level && service.level + " · "}{members.length} {lower ? "yeni funksiya" : "funksiya"}</small>
      </span>
      <ChevronDown size={16} aria-hidden/>
    </summary>
    <ServiceBenefits service={service} members={members}/>
  </details></li>;
}

export function ServiceList({ plan, lower, compact = false }: { plan: PackageQuote; lower?: PackageQuote; compact?: boolean }) {
  const [onlyChanges, setOnlyChanges] = useState(false);
  const changed = !compact && lower !== undefined && onlyChanges;
  const included = plan.items.filter(item => lower && !item.added);
  const additions = plan.items.filter(item => !lower || item.added);
  const groups = [
    ...(!changed && lower ? [{ name: lower.name + " paketinə də daxildir", items: included }] : []),
    { name: lower ? plan.name + " paketinin əlavələri" : plan.name + " paketinə daxil olanlar", items: additions },
  ];

  return <div className={styles.services} data-compact={compact}>
    {!compact && <>
      <PackageContents plan={plan}/>
      {plan.who && <details className={styles.guide}>
        <summary>Kimə uyğundur? <ChevronDown size={16} aria-hidden/></summary>
        {[plan.who, plan.examples, plan.goal, plan.example].map(text => text && <p key={text}>{text}</p>)}
        {plan.measure && <p><b>Nəticəni necə ölçmək olar?</b> {plan.measure}</p>}
      </details>}
      <div className={styles.tools}>
        <h3>Xidmətlər</h3>
        {lower && <DifferencesToggle checked={onlyChanges} onChange={setOnlyChanges}/>}
      </div>
      {changed && <p className={styles.delta} role="status">
        {lower.name} ilə müqayisədə <b>+{manat(Math.round((plan.price - lower.price) * 100) / 100)}</b> · {plan.eligible.filter(feature => !lower.ids.has(feature.id)).length} yeni funksiya
      </p>}
    </>}
    {groups.map(group => group.items.length > 0 &&
      <section key={group.name} className={styles.section}>
        {!changed && <h4>{group.name}</h4>}
        <ul>
          {group.items.map(service => <ServiceRow key={service.id} service={service} lower={changed ? lower.ids : undefined}/>)}
        </ul>
      </section>)}
  </div>;
}

export function PackageServices({ plan, lower, periods, onDays, onClose, onStart }: PeriodChoice & {
  plan: PackageQuote;
  lower?: PackageQuote;
  onClose: () => void;
  onStart: () => void;
}) {
  return <BusinessDialog className={styles.dialog} title={plan.name + " · " + plan.days + " gün"}
    subtitle={plan.count + " xidmət · " + plan.ids.size + " funksiya"} onClose={onClose}
    footer={<div className={styles.total}>
      <div role="status" aria-atomic="true">
        <span>Yekun qiymət</span>
        <strong>{manat(plan.price)}</strong>
      </div>
      <button type="button" onClick={onStart}>Davam et <ArrowRight size={16} aria-hidden/></button>
    </div>}>
    <PackagePeriod days={plan.days} periods={periods} onDays={onDays}/>
    <ServiceList plan={plan} lower={lower}/>
  </BusinessDialog>;
}
