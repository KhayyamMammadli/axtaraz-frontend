"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { usePromotionCatalog } from "../listings/use-promotion-catalog";
import { PromotionPicker } from "../listings/promotion-picker";
import { useListingBusiness } from "../ownerships/use-listing-business";
import { promotionEstimate, selectedServices, isPromotionDays, type PromotionChoice, type PromotionDays } from "../listings/promotion-tariffs";
import { LoadingSpinner } from "@/components/loading-spinner";
import { BusinessPackageIcon } from "@/features/ownerships/business-package-icon";
import { businessPlanLook, currentBalance, loadAccountBusiness } from "@/features/ownerships/business-plans";
import { formatAzn, loadBusinessChosenServices, packageListings, type BusinessChosenService, type PaymentRequest } from "./api";
import { useBusinessPackages } from "./use-business-packages";
import { PaymentFlow } from "./payment-flow";
import { useAccountDialog } from "@/features/account/use-account-dialog";
import styles from "./service-dialogs.module.css";

export function PromoteListingDialog({ listing, onClose, onPaid, preferred, preferredDays }: {
  listing: { id: string | number; title: string; business?: { id: number; name?: string }; sellerType?: string };
  preferred?: PromotionChoice;
  preferredDays?: number;
  onClose: () => void;
  onPaid?: () => void;
}) {
  const info = useListingBusiness(listing.business?.id);
  const catalog = usePromotionCatalog();
  const [types, setTypes] = useState(() => selectedServices(preferred ?? "vip"));
  const [days, setDays] = useState<PromotionDays>(isPromotionDays(preferredDays) ? preferredDays : 1);
  const estimate = promotionEstimate(catalog.rows, types, days, info.plan?.adDiscount);
  const request: PaymentRequest | undefined = estimate.ready && !info.loading && !catalog.loading
    ? { purpose: "announcement_service", product_id: Number(listing.id),
      ...(estimate.ids.length > 1 ? { item_type_ids: estimate.ids } : { item_type_id: estimate.ids[0] }) }
    : undefined;
  const businessName = listing.business?.name || (listing.business || listing.sellerType === "business" ? "Biznes" : undefined);

  return <PaymentFlow request={request} onClose={onClose} onPaid={onPaid} selection={{
    title: "Elanı reklam et",
    estimate: estimate.total, days,
    contents: plan => <>
      <p className={styles.subject}>{listing.title}</p>
      <PromotionPicker plan={plan} catalog={catalog} published value={types} days={days} businessName={businessName} info={info}
        onChange={(next, duration) => { setTypes(next); setDays(duration); }}/>
      {catalog.loading && <LoadingSpinner label="Xidmətlər yüklənir"/>}
    </>,
  }}/>;
}

/**
 * Chosen level of an own business for a period: the business is shown on the home page. Apart from the package:
 * any package may buy it. Only the id of the period is sent; the price and the days are the server's.
 */
export function ChosenBusinessDialog({ business, onClose, onPaid }: {
  business: { id: number; title: string; chosen?: { active: boolean; ends_at: string | null } | null };
  onClose: () => void; onPaid?: () => void;
}) {
  const dialog = useAccountDialog();
  const [service, setService] = useState<BusinessChosenService | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [optionId, setOptionId] = useState(0);
  const [request, setRequest] = useState<PaymentRequest | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    loadBusinessChosenServices(controller.signal).then(data => { if (!controller.signal.aborted) setService(data); })
      .catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Xidmətlər yüklənmədi."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);
  const options = service?.options ?? [];
  const option = options.find(item => item.id === optionId) ?? options[0];

  if (request) return <PaymentFlow request={request} onClose={onClose} onPaid={() => onPaid?.()}/>;

  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="chosen-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <button type="button" className={styles.close} onClick={onClose} aria-label="Bağla"><X size={19}/></button>
    <h2 id="chosen-title">{service?.title || "Seçilmiş biznes"}</h2>
    <p className={styles.subject}>{business.title}</p>
    {loading ? <LoadingSpinner label="Xidmətlər yüklənir"/> : error ? <p className={styles.error} role="alert">{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button></p> : !options.length ? <p className={styles.error}>Hazırda bu xidmət mövcud deyil.</p> : <>
      <p className={styles.hint}>Seçilmiş biznes ana səhifədə göstərilir. Bu, paketdən asılı deyil: paketinizdə ana səhifə imkanı olmasa da seçilmiş ola bilərsiniz.</p>
      <div className={styles.options} role="group" aria-label="Müddət">{options.map(item => <button type="button" key={item.id} aria-pressed={item.id === option?.id} className={item.id === option?.id ? styles.active : ""} onClick={() => setOptionId(item.id)}><strong>{item.days} gün</strong><span>{formatAzn(item.amount_azn)} AZN</span></button>)}</div>
      {business.chosen?.active && business.chosen.ends_at && <p className={styles.hint}>Biznesiniz {business.chosen.ends_at} tarixinədək seçilmişdir: yeni müddət mövcud müddətin sonuna əlavə olunacaq.</p>}
    </>}
    <div className={styles.actions}>
      <button type="button" onClick={onClose}>İmtina</button>
      <button type="button" className={styles.primary} disabled={!option} onClick={() => option && setRequest({ purpose: "business_chosen", ownership_id: business.id, item_type_id: option.id })}>Ödənişə keç</button>
    </div>
  </dialog>;
}

/**
 * Package of an own business: buying the chosen one (not paid yet), extending it or moving to another package.
 */
export function BusinessPackageDialog({ business, onClose, onPaid }: {
  business: { id: number; title: string; package?: { id: number | null; status?: string | null } | null };
  onClose: () => void; onPaid?: () => void;
}) {
  const dialog = useAccountDialog();
  const { plans, loading, error, retry } = useBusinessPackages();
  const [planId, setPlanId] = useState<number | null>(business.package?.id ?? null);
  const [balance, setBalance] = useState<ReturnType<typeof currentBalance>>();
  useEffect(() => {
    setBalance(undefined);
    if (business.package?.status !== "active") return;
    const controller = new AbortController();
    void loadAccountBusiness(business.id, controller.signal).then(item => {
      if (!controller.signal.aborted && item.package?.id === business.package?.id) setBalance(currentBalance(item));
    }).catch(() => { /* A missing balance must never be replaced with an estimated number. */ });
    return () => controller.abort();
  }, [business.id, business.package?.id, business.package?.status]);
  const [days, setDays] = useState(0);
  const [request, setRequest] = useState<PaymentRequest | null>(null);
  const plan = plans.find(item => item.id === planId) ?? plans[0];
  const price = plan?.prices.find(item => item.days === days) ?? plan?.prices[0];

  if (request) return <PaymentFlow request={request} listedPrice={price?.price}
    packageInfo={{ remaining: balance?.remaining, limit: packageListings(plan) }} onClose={onClose} onPaid={() => onPaid?.()}/>;

  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="package-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <button type="button" className={styles.close} onClick={onClose} aria-label="Bağla"><X size={19}/></button>
    <h2 id="package-title">Biznes paketi</h2>
    <p className={styles.subject}>{business.title}</p>
    {loading ? <LoadingSpinner label="Paketlər yüklənir"/> : error ? <p className={styles.error} role="alert">{error} <button type="button" onClick={retry}>Yenidən cəhd et</button></p> : !plans.length ? <p className={styles.error}>Hazırda aktiv paket yoxdur.</p> : <>
      <div className={`${styles.types} ${styles.packageTypes}`} role="group" aria-label="Paket">
        {plans.map(item => {
          const look = businessPlanLook(item);
          const selected = item.id === plan?.id;
          return <button type="button" key={item.id} aria-pressed={selected} className={selected ? styles.active : ""}
            onClick={() => setPlanId(item.id)}>
            <BusinessPackageIcon tier={look.tier} size={17}/>{item.title}
          </button>;
        })}
      </div>
      <div className={styles.options} role="group" aria-label="Müddət">{plan?.prices.map(item => <button type="button" key={item.days} aria-pressed={item.days === price?.days} className={item.days === price?.days ? styles.active : ""} onClick={() => setDays(item.days)}><strong>{item.days} gün</strong><span>{formatAzn(item.price)} AZN</span></button>)}</div>
      {business.package?.status === "active" && <div className={styles.hint} aria-live="polite">
        {balance && <p>Cari paketdə qalan elan sayı · {balance.remaining}{balance.end && ` · Son tarix ${balance.end}`}</p>}
        {plan && packageListings(plan) != null && <p>Seçilmiş paketin ümumi limiti · {packageListings(plan)} elan</p>}
        <p>{business.package.id === plan?.id ? "Mövcud paketi uzadırsınız." : "Cari paketi dəyişirsiniz."} Yekun qalıq və bitmə tarixi hələ təsdiqlənməyib.</p>
      </div>}
    </>}
    <div className={styles.actions}>
      <button type="button" onClick={onClose}>İmtina</button>
      <button type="button" className={styles.primary} disabled={!plan || !price} onClick={() => plan && price && setRequest({ purpose: "business_package", ownership_id: business.id, package_id: plan.id, days: price.days })}>Ödənişə keç</button>
    </div>
  </dialog>;
}
