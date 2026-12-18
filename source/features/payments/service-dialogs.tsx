"use client";

import { useEffect, useRef, useState } from "react";
import { ListingLevelIcon } from "@/features/listings/listing-level-icon";
import { PremiumCrown } from "@/features/listings/premium-crown";
import { X } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { BusinessPackageIcon } from "@/features/ownerships/business-package-icon";
import { businessPlanLook, currentBalance, loadAccountBusiness } from "@/features/ownerships/business-plans";
import { formatAzn, loadAnnouncementServices, loadBusinessChosenServices, packageListings, type AnnouncementService, type BusinessChosenService, type PaymentRequest } from "./api";
import { useBusinessPackages } from "./use-business-packages";
import { PaymentFlow } from "./payment-flow";
import styles from "./service-dialogs.module.css";

function useModal() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; };
  }, []);
  return dialog;
}

const serviceDescriptions = {
  vip: "Elan VIP bölməsində göstərilir və VIP nişanı alır.",
  premium: "Elan ana səhifədə Premium bölməsində göstərilir.",
  urgent: "Elan Təcili bölməsində göstərilir və təcili nişanı alır.",
};

export function PromoteListingDialog({ listing, onClose, onPaid }: { listing: { id: string | number; title: string }; onClose: () => void; onPaid?: () => void }) {
  const [services, setServices] = useState<AnnouncementService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [type, setType] = useState("");
  const [optionId, setOptionId] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    loadAnnouncementServices(controller.signal).then(data => {
      if (controller.signal.aborted) return;
      const usable = data.filter(service => service.options.length);
      setServices(usable);
      setType(current => usable.some(item => item.type === current) ? current : usable[0]?.type || "");
    }).catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Xidmətlər yüklənmədi."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);
  const service = services.find(item => item.type === type);
  const option = service?.options.find(item => item.id === optionId) ?? service?.options[0];
  const request: PaymentRequest | undefined = option
    ? { purpose: "announcement_service", product_id: Number(listing.id), item_type_id: option.id }
    : undefined;

  return <PaymentFlow request={request} listedPrice={option?.amount_azn} onClose={onClose} onPaid={onPaid} selection={{
    title: "Elanını reklam et",
    contents: <>
      <p className={styles.subject}>{listing.title}</p>
      {loading ? <LoadingSpinner label="Xidmətlər yüklənir"/> : error ? (
        <p className={styles.error} role="alert">{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button></p>
      ) : service ? <>
        <h3 className={styles.fieldLabel}>Xidmət</h3>
        <div className={styles.types} role="group" aria-label="Xidmət">
          {services.map(item => (
            <button type="button" key={item.type} data-type={item.type} aria-pressed={item.type === type}
              className={item.type === type ? styles.active : ""} onClick={() => { setType(item.type); setOptionId(0); }}>
              {item.title}
            </button>
          ))}
        </div>
        <div className={styles.sample}>
          {service.type === "premium" ? <PremiumCrown/> : <ListingLevelIcon level={service.type}/>}
          <div><strong>{listing.title}</strong><p className={styles.serviceDescription}>{serviceDescriptions[service.type]}</p></div>
        </div>
        <h3 className={styles.fieldLabel}>Müddət və qiymət</h3>
        <div className={styles.options} role="group" aria-label="Müddət və qiymət">
          {service.options.map(item => (
            <button type="button" key={item.id} aria-pressed={item.id === option?.id}
              className={item.id === option?.id ? styles.active : ""} onClick={() => setOptionId(item.id)}>
              <strong>{item.days} gün</strong><span>{formatAzn(item.amount_azn)} AZN</span>
              {item.days > 0 && <small>{(Number(item.amount_azn) / item.days).toLocaleString("az-AZ", { maximumFractionDigits: 2 })} ₼ / gün</small>}
            </button>
          ))}
        </div>
      </> : <p className={styles.error} role="status">Hazırda ödənişli xidmət yoxdur.</p>}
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
  const dialog = useModal();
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
  const dialog = useModal();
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
