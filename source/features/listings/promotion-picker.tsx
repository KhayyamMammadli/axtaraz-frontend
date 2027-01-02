import type { PromotionPlan } from "../payments/api";
import { serviceOption, type usePromotionCatalog } from "./use-promotion-catalog";
import { ArrowUp, Check, FileText } from "lucide-react";
import { ListingLevelIcon } from "./listing-level-icon";
import { promotionBenefit, promotionPrice, promotionDays, promotionLabels, promotionMoney, type Promotion, type PromotionDays } from "./promotion-tariffs";
import type { useListingBusiness } from "../ownerships/use-listing-business";
import styles from "./promotion.module.css";

const options = ["regular", "bump", "urgent", "vip", "premium"] as const;
export function PromotionPicker({ plan: quote, catalog, value, days, businessName, info, published = false, onChange }: {
  plan?: PromotionPlan | null;
  catalog: ReturnType<typeof usePromotionCatalog>;
  value?: Promotion;
  days: PromotionDays;
  businessName?: string;
  published?: boolean;
  info: ReturnType<typeof useListingBusiness>;
  onChange: (value: Promotion | undefined, days: PromotionDays) => void;
}) {
  const plan = businessName ? info.plan : undefined;
  const discount = plan?.adDiscount ?? 0;
  const loading = !!businessName && info.loading;
  const summary = !businessName ? "Şəxsi elan · Standart qiymətlər"
    : loading ? "Paket yoxlanılır…"
    : plan ? plan.name + " · " + discount + "% endirim"
    : info.unknown ? "Paket təsdiqlənmədi. Standart qiymətlər göstərilir."
    : "Standart qiymətlər";
  return <fieldset className={styles.picker}>
    <legend>Elanın görünüşü</legend>
    <div className={styles.context} role="status">
      {businessName && <strong>{businessName}</strong>}
      <span>{summary}</span>
      {businessName && info.unknown && <button type="button" onClick={info.retry}>Yenidən yoxla</button>}
    </div>
    <div className={styles.days} role="group" aria-label="Reklam müddəti">
      {promotionDays.map(day => <button type="button" key={day} aria-pressed={days === day}
        onClick={() => onChange(value, day)}>{day} gün</button>)}
    </div>
    {catalog.error && <div className={styles.context} role="alert">{catalog.error}
      <button type="button" onClick={catalog.reload}>Yenidən yoxla</button></div>}
    {value && !catalog.loading && !catalog.error && !serviceOption(catalog.rows, value, days) &&
      <p role="alert">Bu müddət üçün xidmət aktiv deyil. Başqa müddət seçin.</p>}
    <div className={styles.options}>
      {options.map(option => {
        if (published && option === "regular") return null;
        const selected = (value ?? "regular") === option;
        const rate = option === "regular" ? undefined : serviceOption(catalog.rows, option, days);
        const { base, price } = promotionPrice(rate?.amount ?? 0, discount);
        const saving = selected && quote ? quote.saving : 0;
        return <label key={option} className={styles.option}>
          <input type="radio" name="promotion" disabled={option !== "regular" && !rate} value={option} checked={selected}
            onChange={() => onChange(option === "regular" ? undefined : option, days)}/>
          <span aria-hidden="true">{option === "regular" ? <FileText size={18}/> : option === "bump" ? <ArrowUp size={19}/> : <ListingLevelIcon level={option}/>}</span>
          <span className={styles.name}>{option === "regular" ? "Adi elan" : promotionLabels[option]}</span>
          <strong>{option === "regular" ? "Ödənişsiz" : loading || catalog.loading ? "…" : !rate ? "Aktiv deyil" : <>
            {(discount > 0 || saving > 0) && <del>{promotionMoney(base)}</del>}
            {promotionMoney(saving && quote ? (quote.price - saving) / 100 : price)}
          </>}</strong>
          <i aria-hidden="true">{selected && <Check size={12} strokeWidth={3}/>}</i>
          {option !== "regular" && (!published || selected) && <small className={styles.benefit}>
            {option === "bump" && quote?.included
              ? `Elanınız «Son elanlar»da və «Ən yenilər» üzrə axtarışda önə çəkilir. ${quote.included} dəfə artıq xidmətə daxildir. Yalnız ${quote.extra} əlavə irəlilətməyə görə ödəyirsiniz.`
              : promotionBenefit(option, days, catalog.rows.find(row => row.type === option)?.bonus_per_day ?? 0)}
          </small>}
        </label>;
      })}
    </div>
    {!published && <p aria-live="polite">{value
      ? "İndi ödəniş tutulmur. Elan təsdiqlənəndən sonra «Elanlarım»da reklamı aktivləşdirə bilərsiniz."
      : "Reklamı sonradan da seçə bilərsiniz."}</p>}
  </fieldset>;
}
