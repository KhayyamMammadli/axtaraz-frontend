import { useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, ChevronDown, ChevronRight } from "lucide-react";
import { BusinessDialog } from "./business-dialog";
import { packageQuotes, type PackageQuote } from "./package-match";
import { PackageContents } from "./package-difference";
import { DifferencesToggle } from "./package-differences-toggle";
import { PackagePeriod } from "./package-switcher";
import styles from "./package-services.module.css";

type Feature = PackageQuote["eligible"][number];

function FeatureValue({ feature }: { feature: Feature }) {
  return <>
    <p><b>Faydası nədir?</b> {feature.benefit}</p>
    <details className={styles.moreInfo}>
      <summary>Nümunə və nəticə <ChevronDown size={15} aria-hidden/></summary>
      {feature.highlights?.map(({ title, text }) => <p key={title}><b>{title}</b> {text}</p>)}
      <p><b>Məsələn</b> {feature.example}</p>
      <p><b>Nə vaxt faydalıdır?</b> {feature.when}</p>
      <p><b>Nəticəni necə yoxlamaq olar?</b> {feature.measure}</p>
    </details>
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

function ServiceRow({ service, tier }: { service: Service; tier?: number }) {
  const members = tier === undefined ? service.members : service.members.filter(member => member.tier === tier);
  return <li><details className={styles.explain}>
    <summary>
      <ServiceNumber service={service}/>
      <span>{service.name}
        <small>{service.level && service.level + " · "}{members.length} {tier === undefined ? "funksiya" : "yeni funksiya"}</small>
      </span>
      <ChevronDown size={16} aria-hidden/>
    </summary>
    <ServiceBenefits service={service} members={members}/>
  </details></li>;
}

export function ServiceList({ plan, compact = false }: { plan: PackageQuote; compact?: boolean }) {
  const [onlyChanges, setOnlyChanges] = useState(false);
  const lower = plan.tier > 0 ? packageQuotes(plan.days)[plan.tier - 1] : undefined;
  const changed = !compact && lower !== undefined && onlyChanges;
  const included = plan.items.filter(item => !item.expanded);
  const additions = plan.items.filter(item => item.expanded);
  const groups = [
    ...(!changed && lower ? [{ name: lower.name + " paketinə də daxildir", items: included }] : []),
    { name: lower ? plan.name + " paketinin əlavələri" : "Start paketinə daxil olanlar", items: additions },
  ];

  return <div className={styles.services} data-compact={compact}>
    {!compact && <>
      <PackageContents plan={plan}/>
      <details className={styles.guide}>
        <summary>Kimə uyğundur? <ChevronDown size={16} aria-hidden/></summary>
        <p>{plan.who}</p><p>{plan.examples}</p><p>{plan.goal}</p><p>{plan.example}</p>
        <p><b>Nəticəni necə ölçmək olar?</b> {plan.measure}</p>
      </details>
      <div className={styles.tools}>
        <h3>Xidmətlər</h3>
        {lower && <DifferencesToggle checked={onlyChanges} onChange={setOnlyChanges}/>}
      </div>
      {changed && <p className={styles.delta} role="status">
        {lower.name} ilə müqayisədə <b>+{plan.price - lower.price} ₼</b> · {plan.ids.size - lower.ids.size} yeni funksiya
      </p>}
    </>}
    {groups.map(group => group.items.length > 0 &&
      <section key={group.name} className={styles.section}>
        {!changed && <h4>{group.name}</h4>}
        <ul>
          {group.items.map(service => <ServiceRow key={service.id} service={service} tier={changed ? plan.tier : undefined}/>)}
        </ul>
      </section>)}
    {!compact && plan.eligible.some(feature => feature.setup > 0) &&
      <p className={styles.setup}>İstəyə bağlı birdəfəlik quraşdırma xərcləri yekun qiymətə daxil deyil.</p>}
  </div>;
}

export function PackageServices({ plan, onClose, onPreview, onSelect }: {
  plan: PackageQuote;
  onSelect: (plan: PackageQuote) => void;
  onClose: () => void;
  onPreview: () => void;
}) {
  return <BusinessDialog className={styles.dialog} title={plan.name + " · " + plan.days + " gün"}
    subtitle={plan.count + " xidmət · " + plan.ids.size + " funksiya"} onClose={onClose}
    footer={<div className={styles.total}>
      <div role="status" aria-atomic="true">
        <span>Yekun qiymət</span>
        <strong>{plan.price} ₼</strong>
      </div>
      <button type="button" onClick={onPreview}>Önbaxış <ArrowRight size={16} aria-hidden/></button>
    </div>}>
    <PackagePeriod plan={plan} select={onSelect}/>
    <ServiceList plan={plan}/>
  </BusinessDialog>;
}
