import { Check, ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import type { CheckoutStage } from "./package-checkout";
import type { PackageQuote } from "./package-match";
import styles from "./checkout-layout.module.css";

const steps = ["Yoxlama", "Təsdiq", "Ödəniş"];
const positions: Record<CheckoutStage, number> = {
  review: 0, pending: 1, revision: 1, payment: 2, failed: 2, complete: 3,
};

export function CheckoutProgress({ stage }: { stage: CheckoutStage }) {
  const current = positions[stage];
  return <span className={styles.progress}>
    {steps.map((label, index) => <span key={label} aria-current={index === current ? "step" : undefined}
      data-passed={index < current}>
      {index < current && <Check size={13} strokeWidth={2.5} aria-hidden/>}{label}
    </span>)}
  </span>;
}

type FooterProps = {
  plan: PackageQuote;
  children: ReactNode;
  back?: () => void;
  backLabel?: string;
  busy?: boolean;
  done?: boolean;
  showPlan?: boolean;
};

export function CheckoutFooter({ plan, children, back, backLabel, busy, done, showPlan }: FooterProps) {
  return <div className={styles.footer}>
    <div className={styles.amount} aria-atomic="true" role="status">
      <span>Yekun qiymət</span>
      <strong>{plan.price} ₼</strong>
    </div>
    <small>{showPlan && <>{plan.name} · {plan.days} gün · </>}Sınaq rejimi · {done ? "Pul tutulmadı." : "Pul tutulmur."}</small>
    <div className={styles.buttons}>
      {back && <button type="button" disabled={busy} aria-label={backLabel} onClick={back}>
        <ChevronLeft size={17} aria-hidden/><span>{backLabel}</span>
      </button>}
      {children}
    </div>
  </div>;
}
