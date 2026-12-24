import { PackageSwitcher } from "./package-switcher";
import { CheckoutFooter, CheckoutProgress } from "./checkout-layout";
import { CheckoutDialog } from "./checkout-dialog";
import { checkoutStep } from "./package-checkout";
import { useReducer, useState, type ReactNode } from "react";
import { ArrowRight, Maximize2, Minimize2 } from "lucide-react";
import { PreviewFrame } from "@/components/public-preview";
import { BusinessDialog } from "./business-dialog";
import type { PackageQuote } from "./package-match";
import { ServiceList } from "./package-services";
import styles from "./offer-review.module.css";

type Props = {
  plan: PackageQuote;
  name: string;
  issue?: string;
  children: ReactNode;
  onClose: () => void;
  onSelect: (plan: PackageQuote) => void;
};

export function OfferReview({ plan, name, issue, children, onSelect, onClose }: Props) {
  const [services, setServices] = useState(false);
  const [wide, setWide] = useState(false);
  const [stage, send] = useReducer(checkoutStep, "review");
  if (stage !== "review") return <CheckoutDialog stage={stage} plan={plan} name={name} send={send} onClose={onClose}/>;
  const canSubmit = !!name && !issue;
  return <BusinessDialog wide className={styles.dialog} title="Son yoxlama" subtitle={<CheckoutProgress stage={stage}/>} onClose={onClose}
    footer={<>
      {issue && <p className={styles.hint} role="alert">{issue}</p>}
      <CheckoutFooter plan={plan} showPlan back={canSubmit ? onClose : undefined} backLabel="Formaya qayıt">
        <button type="button" onClick={() => canSubmit ? send("submit") : onClose()}>
          {issue ? "Məlumatları yoxla" : name ? "Təsdiqə göndər" : "Biznes adını əlavə et"}
          <ArrowRight size={16} aria-hidden/>
        </button>
      </CheckoutFooter>
    </>}>
    <div className={styles.review} data-services={services} data-wide={wide}>
      <div className={styles.switcher} role="group" aria-label="Yoxlama bölmələri">
        <button type="button" aria-pressed={!services} onClick={() => setServices(false)}>Önbaxış</button>
        <button type="button" aria-pressed={services} onClick={() => setServices(true)}>Xidmətlər və qiymət</button>
      </div>
      <section className={styles.profile} aria-label="Biznesin son görünüşü">
        <div className={styles.bar}>
          <h3>Səhifənin önbaxışı</h3>
          <button type="button" aria-pressed={wide} onClick={() => setWide(!wide)}>
            {wide ? <Minimize2 size={16}/> : <Maximize2 size={16}/>}{wide ? "Xidmətləri göstər" : "Geniş bax"}
          </button>
        </div>
        {!name && <p className={styles.hint}>Biznesin adını əlavə etmək üçün formaya qayıdın.</p>}
        <PreviewFrame className={styles.frame} close={onClose}>{children}</PreviewFrame>
      </section>
      <section className={styles.services} aria-label="Paket və xidmətlər">
        <div className={styles.bar}>
          <h3>{plan.name} · {plan.days} gün</h3>
          <span>{plan.count} xidmət · {plan.ids.size} funksiya</span>
        </div>
        <div className={styles.details} tabIndex={0}>
          <PackageSwitcher plan={plan} select={onSelect}/>
          <ServiceList key={plan.slug} plan={plan}/>
        </div>
      </section>
    </div>
  </BusinessDialog>;
}
