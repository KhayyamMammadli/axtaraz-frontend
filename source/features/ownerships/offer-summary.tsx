import { AdDiscount } from "./ad-discount";
import { ChevronDown } from "lucide-react";
import { type PackageQuote } from "./package-match";
import { ServiceBenefits, ServiceNumber } from "./package-services";
import styles from "./offer-summary.module.css";

export function SelectedServices({ plan }: { plan: PackageQuote }) {
  return <ul>
    {plan.items.map(service =>
      <li key={service.id}><details className={styles.service}>
        <summary>
          <ServiceNumber service={service}/>
          <span>{service.name}
            {service.level && <small>{service.level}</small>}
          </span>
          <ChevronDown size={14} aria-hidden/>
        </summary>
        <ServiceBenefits service={service}/>
      </details></li>
    )}
  </ul>;
}

export function OfferSummary({ plan }: { plan: PackageQuote }) {
  return <div className={styles.summary}>
    <div className={styles.head} role="status"><strong>{plan.name} · {plan.days} gün</strong><strong>{plan.price} ₼</strong></div>
    <details>
      <summary>{plan.count} xidmət · {plan.ids.size} funksiya <ChevronDown size={16} aria-hidden/></summary>
      <SelectedServices plan={plan}/>
    </details>
    <p>{plan.days} günlük limit · {plan.ads} elan. Hamısını ilk gün yerləşdirə bilərsiniz. Hər elan 30 gün aktiv qalır. Biznes adı kartda yalnız paket aktiv olduğu müddətdə görünür.</p>
    <p><AdDiscount plan={plan}/></p>
    <p>Bu seçim sınaq üçündür. Biznes dərc edilmir və ödəniş tutulmur.</p>
  </div>;
}
