"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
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

/**
 * Paid service of an own ad: VIP / Premium / Təcili for a period. The choice is only ids; the price and the days
 * shown here are the server's, and the payment itself goes through PaymentFlow (warning -> payment center -> OK).
 */
export function PromoteListingDialog({ listing, onClose, onPaid }: { listing: { id: string | number; title: string }; onClose: () => void; onPaid?: () => void }) {
  const dialog = useModal();
  const [services, setServices] = useState<AnnouncementService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [type, setType] = useState("");
  const [optionId, setOptionId] = useState(0);
  const [request, setRequest] = useState<PaymentRequest | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError("");
    loadAnnouncementServices(controller.signal).then(data => {
      if (controller.signal.aborted) return;
      const usable = data.filter(service => service.options.length);
      setServices(usable);
      setType(current => current || usable[0]?.type || "");
    }).catch(reason => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Xidmətlər yüklənmədi."); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);
  const service = services.find(item => item.type === type);
  const option = service?.options.find(item => item.id === optionId) ?? service?.options[0];

  if (request) return <PaymentFlow request={request} onClose={onClose} onPaid={() => onPaid?.()}/>;

  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="promote-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <button type="button" className={styles.close} onClick={onClose} aria-label="Bağla"><X size={19}/></button>
    <h2 id="promote-title">Elanı irəli çək</h2>
    <p className={styles.subject}>{listing.title}</p>
    {loading ? <LoadingSpinner label="Xidmətlər yüklənir"/> : error ? <p className={styles.error} role="alert">{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button></p> : !services.length ? <p className={styles.error}>Hazırda ödənişli xidmət yoxdur.</p> : <>
      <div className={styles.types} role="group" aria-label="Xidmət növü">{services.map(item => <button type="button" key={item.type} data-type={item.type} aria-pressed={item.type === type} className={item.type === type ? styles.active : ""} onClick={() => { setType(item.type); setOptionId(0); }}>{item.title}</button>)}</div>
      <div className={styles.options} role="group" aria-label="Müddət">{service?.options.map(item => <button type="button" key={item.id} aria-pressed={item.id === option?.id} className={item.id === option?.id ? styles.active : ""} onClick={() => setOptionId(item.id)}><strong>{item.days} gün</strong><span>{formatAzn(item.amount_azn)} AZN</span></button>)}</div>
    </>}
    <div className={styles.actions}>
      <button type="button" onClick={onClose}>İmtina</button>
      <button type="button" className={styles.primary} disabled={!option} onClick={() => option && setRequest({ purpose: "announcement_service", product_id: Number(listing.id), item_type_id: option.id })}>Ödənişə keç</button>
    </div>
  </dialog>;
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
  const [days, setDays] = useState(0);
  const [request, setRequest] = useState<PaymentRequest | null>(null);
  const plan = plans.find(item => item.id === planId) ?? plans[0];
  const price = plan?.prices.find(item => item.days === days) ?? plan?.prices[0];

  if (request) return <PaymentFlow request={request} onClose={onClose} onPaid={() => onPaid?.()}/>;

  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="package-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <button type="button" className={styles.close} onClick={onClose} aria-label="Bağla"><X size={19}/></button>
    <h2 id="package-title">Biznes paketi</h2>
    <p className={styles.subject}>{business.title}</p>
    {loading ? <LoadingSpinner label="Paketlər yüklənir"/> : error ? <p className={styles.error} role="alert">{error} <button type="button" onClick={retry}>Yenidən cəhd et</button></p> : !plans.length ? <p className={styles.error}>Hazırda aktiv paket yoxdur.</p> : <>
      <div className={styles.types} role="group" aria-label="Paket">{plans.map(item => <button type="button" key={item.id} aria-pressed={item.id === plan?.id} className={item.id === plan?.id ? styles.active : ""} onClick={() => setPlanId(item.id)}>{item.title}</button>)}</div>
      <div className={styles.options} role="group" aria-label="Müddət">{plan?.prices.map(item => <button type="button" key={item.days} aria-pressed={item.days === price?.days} className={item.days === price?.days ? styles.active : ""} onClick={() => setDays(item.days)}><strong>{item.days} gün</strong><span>{formatAzn(item.price)} AZN</span></button>)}</div>
      {business.package?.status === "active" && business.package.id === plan?.id && <p className={styles.hint}>Bu paket hazırda aktivdir: yeni müddət mövcud müddətin sonuna əlavə olunacaq.</p>}
      {business.package?.status === "active" && business.package.id !== plan?.id && <div className={styles.hint}>
        <strong>Paket dəyişəndə nə baş verəcək:</strong>
        <ul style={{ margin: "6px 0 0", paddingLeft: 18, listStyle: "disc" }}>
          <li>Yeni paket ödənişdən dərhal sonra qüvvəyə minir və cari paketi əvəz edir.</li>
          <li>Əvvəl əlavə edilmiş elanlar qalır və öz vaxtı bitəndə saytdan çıxır.</li>
          <li>Əvvəlki paketdən qalan elan sayı yeni paketin üzərinə əlavə olunmur{packageListings(plan) != null ? `: yeni paketin limiti ${packageListings(plan)} elandır və mövcud elanlar bu limitdən çıxılır` : ": yeni paketin limiti əsas götürülür və mövcud elanlar ondan çıxılır"}.</li>
        </ul>
      </div>}
    </>}
    <div className={styles.actions}>
      <button type="button" onClick={onClose}>İmtina</button>
      <button type="button" className={styles.primary} disabled={!plan || !price} onClick={() => plan && price && setRequest({ purpose: "business_package", ownership_id: business.id, package_id: plan.id, days: price.days })}>Ödənişə keç</button>
    </div>
  </dialog>;
}
