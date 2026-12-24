import { useTrial } from "./package-trial";
import { publishSnapshot } from "./trial-publication";
import Link from "next/link";
import { useState } from "react";
import { activateTrial, businessKey } from "./trial-membership";
import { useTrialMemberships } from "./use-trial-memberships";
import { BadgeCheck, CircleAlert, Clock3, CreditCard, FilePenLine, ChevronDown } from "lucide-react";
import { CheckoutFooter, CheckoutProgress } from "./checkout-layout";
import { PackageMetrics } from "./package-difference";
import { IncludedServices } from "./package-services";
import { BusinessDialog } from "./business-dialog";
import type { CheckoutStage, CheckoutAction } from "./package-checkout";
import type { PackageQuote } from "./package-match";
import styles from "./checkout-dialog.module.css";

const screens = {
  pending: {
    icon: Clock3, title: "Təsdiq gözlənilir", action: "approve", button: "Təsdiqi sına",
    text: "Məlumatlar təsdiqlənəndən sonra ödənişə keçə bilərsiniz.",
  },
  revision: {
    icon: FilePenLine, title: "Düzəliş tələb olunur", action: null, button: "Məlumatları düzəlt",
    text: "Nümunə rəy · Əlaqə nömrəsini yoxlayıb biznesi yenidən təsdiqə göndərin.",
  },
  payment: {
    icon: CreditCard, title: "Paketin ödənişi", action: "pay", button: "Ödənişi sına",
    text: "Biznes təsdiqləndi. Paket ödənişdən sonra aktiv olacaq.",
  },
  failed: {
    icon: CircleAlert, title: "Ödəniş alınmadı", action: "retry", button: "Yenidən cəhd et",
    text: "Paket aktivləşmədi. Biznes artıq təsdiqlənib. Ödənişi yenidən sınayın.",
  },
  complete: {
    icon: BadgeCheck, title: "Sınaq paketi aktivdir", action: null, button: "Formaya qayıt",
    text: "Qalan günlərə və reklam balansına «Bizneslərim»də baxın.",
  },
} as const;

type Props = {
  stage: Exclude<CheckoutStage, "review">;
  plan: PackageQuote;
  name: string;
  send: (action: CheckoutAction) => void;
  onClose: () => void;
};

export function CheckoutDialog({ stage, plan, name, send, onClose }: Props) {
  const { ready, rows: memberships, save, href } = useTrialMemberships();
  const [error, setError] = useState("");
  const { icon: Icon, title, action, button, text } = screens[stage];
  const savings = plan.standardPrice - plan.price;
  const done = stage === "complete";
  const { trial } = useTrial();
  const [busy, setBusy] = useState(false);
  async function proceed() {
    if (!action) return onClose();
    setError("");
    if (action === "pay") {
      if (busy || !trial || trial.name.trim() !== name) return setError("Biznes məlumatlarını yoxlayın.");
      setBusy(true);
      const previous = memberships.find(item => businessKey(item.name) === businessKey(name))?.profile;
      const failure = await publishSnapshot(trial, previous, profile => save(rows => {
        const next = activateTrial(rows, name, plan, Date.now());
        if (!next || next[0].profile?.version !== previous?.version) return;
        next[0] = { ...next[0], profile };
        return next;
      }, "Bu adda biznesin artıq aktiv sınaq paketi var. Onu «Bizneslərim» bölməsində yeniləyə bilərsiniz."));
      setBusy(false);
      if (failure) return setError(failure);
    }
    send(action);
  }
  return <BusinessDialog key={stage} className={styles.dialog} title={title}
    subtitle={<CheckoutProgress stage={stage}/>} onClose={() => { if (!busy) onClose(); }}
    footer={<CheckoutFooter plan={plan} busy={busy} done={done}
      back={done ? onClose : action ? () => send("back") : undefined}
      backLabel={done ? "Formaya qayıt" : "Son yoxlamaya qayıt"}>
      {done ? <Link href={href}>Bizneslərimə keç</Link> :
        <button type="button" disabled={action === "pay" && (!ready || busy)} onClick={proceed}>
          {busy ? "Yoxlanılır…" : button}
        </button>}
    </CheckoutFooter>}>
    <div className={styles.body}>
      <div className={styles.note}><Icon size={20} aria-hidden/><p>{text}</p></div>
      <section className={styles.summary} aria-label="Seçilmiş paket">
        <h3>{name}</h3>
        <div className={styles.plan}>
          <strong>{plan.name} · {plan.days} gün</strong>
          <IncludedServices plan={plan}/>
        </div>
        <PackageMetrics plan={plan}/>
      </section>
      {savings > 0 && <dl className={styles.bill} aria-label="Qiymətin hesablanması">
        <div><dt>İlkin qiymət</dt><dd>{plan.standardPrice} ₼</dd></div>
        <div><dt>Müddətə görə güzəşt</dt><dd>−{savings} ₼</dd></div>
      </dl>}
      <p className={styles.credit}>
        <b>{plan.credit} ₼ reklam balansı</b> paketə daxildir.
        {" "}«İrəli çək», Təcili, VIP və Premium xidmətlərinə ilk gündən {plan.adDiscount}% endirim tətbiq olunur.
      </p>
      {error && <p role="alert" className={styles.error}>{error} <Link href={href}>Bizneslərim</Link></p>}
      {(stage === "pending" || stage === "payment") && <details className={styles.options}>
        <summary>Digər sınaq variantları <ChevronDown size={16} aria-hidden/></summary>
        <button type="button" disabled={busy} onClick={() => {
          setError("");
          send(stage === "pending" ? "revise" : "decline");
        }}>
          {stage === "pending" ? "Düzəliş tələbini sına" : "Uğursuz ödənişi sına"}
        </button>
      </details>}
      <p className={styles.disclaimer}>Məlumatlar yalnız bu brauzerdə qalır. Kart məlumatları tələb olunmur.</p>
    </div>
  </BusinessDialog>;
}
