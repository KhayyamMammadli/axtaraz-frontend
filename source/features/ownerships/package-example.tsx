import { AdDiscount } from "./ad-discount";
import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { PreviewFrame } from "@/components/public-preview";
import { BusinessDialog } from "./business-dialog";
import { type PackageQuote } from "./package-match";
import { ServiceBenefits, ServiceList, ServiceNumber } from "./package-services";
import styles from "./package-example.module.css";

type Props = {
  plan: PackageQuote; plans: PackageQuote[]; select: (plan: PackageQuote) => void;
  onClose: () => void;
  children: ReactNode;
};

export function PackageExample({ plan, plans, select, onClose, children }: Props) {
  const [owner, setOwner] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  return <BusinessDialog wide title="Biznesinizin önbaxışı" subtitle="Önbaxış · Ödəniş və dərc yoxdur" onClose={onClose}
    footer={<div className={styles.bottom}>
      <div role="status"><b>{plan.name} · {plan.price} ₼</b><small>{plan.days} gün · {plan.ads} elan · {plan.count} xidmət · {plan.ids.size} funksiya</small></div>
      <button type="button" onClick={onClose}>Formaya qayıt</button>
    </div>}>
    <div className={styles.studio}>
      <aside>
        <div className={styles.bar}>
          <label className={styles.picker}>
            <select aria-label="Paket" value={plan.slug} onChange={e => {
              select(plans.find(item => item.slug === e.target.value)!);
            }}>
              {plans.map(p => <option value={p.slug} key={p.slug}>{p.name} · {p.price} ₼</option>)}
            </select><ChevronDown size={15}/>
          </label>
          <button type="button" aria-expanded={servicesOpen} onClick={() => setServicesOpen(open => !open)}>
            Xidmətlər <ChevronDown size={15}/>
          </button>
        </div>
        <div className={styles.scroll} data-open={servicesOpen}>
          {servicesOpen && <ServiceList key={plan.slug} plan={plan} compact/>}
          {!servicesOpen && <div className={styles.overview}>
            <h3>{plan.name}</h3><p>{plan.who}</p>
            <div><b>{plan.ads} elan</b> / {plan.days} gün</div>
            <p><AdDiscount plan={plan}/></p>
            <p>Hər paketin xidmətləri sabitdir.</p>
          </div>}
        </div>
      </aside>
      <section className={styles.surface}>
        <div className={styles.tabs}>
          {["Müştəri görür","Sahibkar görür"].map((label,i) => <button key={label} type="button" aria-pressed={owner === !!i} onClick={() => setOwner(!!i)}>{label}</button>)}
        </div>
        {owner ? <div className={styles.owner}>
          <h3>{plan.name} · {plan.days} gün</h3>
          <p>{plan.ads} elan · <AdDiscount plan={plan}/></p>
          <p>Bu siyahıda müştərinin görmədiyi idarəetmə alətləri də var.</p>
          {plan.items.map(item => <details key={item.id}><summary><ServiceNumber service={item}/> {item.name}</summary>
            <ServiceBenefits service={item}/>
          </details>)}
        </div> : <PreviewFrame className={styles.frame}>{children}</PreviewFrame>}
      </section>
    </div>
  </BusinessDialog>;
}
