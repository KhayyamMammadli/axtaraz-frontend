import type { PromotionPlan } from "../payments/api";
import { serviceOption, type usePromotionCatalog } from "./use-promotion-catalog";
import { ArrowUp, Check, FileText } from "lucide-react";
import { ListingLevelIcon } from "./listing-level-icon";
import { promotionBenefit, promotionPrice, promotionDays, promotionLabels, promotionMoney, promotionEstimate, supportsBundle, toggleService, type Promotion, type PromotionDays } from "./promotion-tariffs";
import type { useListingBusiness } from "../ownerships/use-listing-business";
import styles from "./promotion.module.css";

const options = ["regular", "urgent", "vip", "premium", "bump"] as const;
export function PromotionPicker({ plan: quote, catalog, value, days, businessName, info, published = false, onChange }: {
  plan?: PromotionPlan | null;
  catalog: ReturnType<typeof usePromotionCatalog>;
  value: Promotion[];
  days: PromotionDays;
  businessName?: string;
  published?: boolean;
  info: ReturnType<typeof useListingBusiness>;
  onChange: (value: Promotion[], days: PromotionDays) => void;
}) {
  const plan = businessName ? info.plan : undefined;
  const discount = plan?.adDiscount ?? 0;
  const loading = !!businessName && info.loading;
  const summary = !businessName ? "Şəxsi elan · Standart qiymətlər"
    : loading ? "Paket yoxlanılır…"
    : plan ? plan.name + " · " + discount + "% endirim"
    : info.unknown ? "Paket təsdiqlənmədi. Standart qiymətlər göstərilir."
    : "Standart qiymətlər";
  const multiple = supportsBundle(catalog.rows);
  const estimate = promotionEstimate(catalog.rows, value, days, discount);
  const included = quote?.included ?? estimate.included;
  const extra = quote?.extra ?? (days * 3 - included);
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
    <div className={styles.guide}>{multiple
      ? "Bir neçə xidmət seçə bilərsiniz. Premium seçsəniz, elan VIP bölməsində də görünəcək."
      : "Bir reklam xidməti seçə bilərsiniz."}</div>
    {value.length > 0 && !catalog.loading && !catalog.error && !estimate.ready &&
      <p role="alert">Bu müddət üçün bəzi xidmətlər aktiv deyil. Seçimi dəyişin.</p>}
    <div className={styles.options}>
      {options.map(option => {
        if (published && option === "regular") return null;
        const covered = multiple && option === "vip" && value.includes("premium");
        const selected = option === "regular" ? !value.length : value.includes(option);
        const rate = option === "regular" ? undefined : serviceOption(catalog.rows, option, days);
        const { base, price } = promotionPrice(rate?.amount ?? 0, discount);
        const line = quote?.items?.find(item => item.type === option);
        const estimated = estimate.items.find(item => item.type === option);
        const single = selected && quote && !quote.items;
        const amount = line ? (line.price - line.saving) / 100
          : single && quote ? (quote.price - quote.saving) / 100
          : estimated ? estimated.net / 100 : price;
        const available = option === "regular" || !!rate;
        return <label key={option} className={styles.option}>
          <input type="checkbox" name="promotion" disabled={covered || (!available && !selected)} value={option} checked={selected || covered}
            aria-label={option === "regular" ? "Adi elan" : promotionLabels[option]}
            onChange={() => onChange(option === "regular" ? [] : multiple ? toggleService(value, option) : selected && value.length === 1 ? [] : [option], days)}/>
          <span aria-hidden="true">{option === "regular" ? <FileText size={18}/> : option === "bump" ? <ArrowUp size={19}/> : <ListingLevelIcon level={option}/>}</span>
          <span className={styles.name}>{option === "regular" ? "Adi elan" : promotionLabels[option]}</span>
          <strong>{option === "regular" ? "Ödənişsiz" : covered ? "Premium-a daxildir" : loading || catalog.loading ? "…" : !rate ? "Aktiv deyil" : <>
            {amount < base && <del>{promotionMoney(base)}</del>}
            {promotionMoney(amount)}
          </>}</strong>
          <i aria-hidden="true">{(selected || covered) && <Check size={12} strokeWidth={3}/>}</i>
          {option !== "regular" && !covered && (!published || selected) && <small className={styles.benefit}>
            {option === "bump" && selected && included > 0
              ? `Cəmi ${included + extra} dəfə. ${included} dəfə xidmətə daxildir. Yalnız ${extra} əlavə irəli çəkməyə görə ödəyirsiniz.`
              : promotionBenefit(option, days, catalog.rows.find(row => row.type === option)?.bonus_per_day ?? 0)}
          </small>}
        </label>;
      })}
    </div>
    {!published && <>
      {estimate.ready && !loading && <div className={styles.total} role="status">
        <span>{value.length} ödənişli xidmət · {days} gün</span><strong>{promotionMoney(estimate.total)}</strong>
      </div>}
      <p>{value.length > 1 && !multiple && !catalog.loading ? "Birgə ödəniş hazırda aktiv deyil. Bir xidmət seçin." : value.length
        ? "Elan təsdiqlənəndən sonra «Elanlarım»da seçdiyiniz xidmətləri bir ödənişlə aktivləşdirə bilərsiniz."
        : "Reklamı sonradan da seçə bilərsiniz."}</p>
    </>}
  </fieldset>;
}
