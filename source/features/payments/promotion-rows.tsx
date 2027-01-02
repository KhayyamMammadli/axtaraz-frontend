import type { PromotionPlan } from "./api";
import { promotionLabels, promotionMoney, isPromotion } from "../listings/promotion-tariffs";
import { paymentTime } from "./payment-review";
import styles from "./payment-flow.module.css";

export function PromotionRows({ plan, credit = false }: { plan?: PromotionPlan | null; credit?: boolean }) {
  if (!plan) return null;
  const totalMinutes = Math.ceil(plan.vip_seconds / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const carry = [Math.floor(hours / 24) && Math.floor(hours / 24) + " gün", hours % 24 && hours % 24 + " saat",
    minutes && minutes + " dəq"].filter(Boolean).join(" ");
  return <>
    {plan.items?.map(line => <div key={line.id}>
      <dt>{promotionLabels[line.type]}</dt><dd>{promotionMoney((line.price - line.saving) / 100)}</dd>
    </div>)}
    {Object.entries(plan.active).map(([type, end]) => isPromotion(type) && typeof end === "string" &&
      <div key={type}><dt>{promotionLabels[type]} · əvvəlki bitmə vaxtı</dt><dd>{paymentTime(end)}</dd></div>)}
    {plan.queued && <div><dt>VIP növbədədir</dt><dd>Premium bitdikdən sonra</dd></div>}
    {carry && <div><dt>Premium-dan sonra</dt><dd>{carry} VIP qalır</dd></div>}
    {plan.bonus > 0 && !plan.extra && <div><dt>Avtomatik irəli çəkmə</dt><dd>{plan.bonus} dəfə</dd></div>}
    {plan.extra > 0 && <div><dt>İrəli çəkmə sayı</dt><dd>{plan.included > 0 && (plan.included + " bonus + ")}{plan.extra} əlavə</dd></div>}
    {plan.items && plan.saving > 0 && credit && <div><dt>Xidmətlərdə təkrarlanan hissə</dt>
      <dd className={styles.discount}>−{promotionMoney(plan.saving / 100)}</dd></div>}
    {!plan.items && plan.saving > 0 && <>
      {!credit && <div><dt>Xidmətin qiyməti</dt><dd>{promotionMoney(plan.price / 100)}</dd></div>}
      <div><dt>{plan.extra ? "Daxil olan bonuslar" : "Qalan VIP müddəti"}</dt>
        <dd className={styles.discount}>−{promotionMoney(plan.saving / 100)}</dd></div>
    </>}
  </>;
}
