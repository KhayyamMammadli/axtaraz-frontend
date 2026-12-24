"use client";

import { useEffect, useState } from "react";
import { Plus, Store } from "lucide-react";
import { ListingLevelIcon } from "../listings/listing-level-icon";
import { BusinessDialog } from "../ownerships/business-dialog";
import { activeVip, adEnd, validRate, trialAdCost, trialBumpPrice, vipEnd, type TrialCharge, type TrialAd, type TrialVipRate } from "../ownerships/trial-ads";
import { applyTrialAction, membershipSummary, currentMembership, type TrialMembership } from "../ownerships/trial-membership";
import { useTrialMemberships } from "../ownerships/use-trial-memberships";
import { loadAnnouncementServices } from "../payments/api";
import { paymentTime } from "../payments/payment-review";
import styles from "./trial-businesses.module.css";

const money = (value: number) => value.toFixed(2).replace(".", ",") + " ₼";
const date = (at: number) => paymentTime(new Date(at).toISOString()).split(",")[0];
const exampleTitle = "Banan, 1 kq";

type DialogProps = { business: TrialMembership; close: () => void };

function Publish({ business, remaining, close }: DialogProps & { remaining: number }) {
  const { save } = useTrialMemberships();
  const [id] = useState(() => crypto.randomUUID());
  const sample = business.name === "Bağ Market";
  const [title, setTitle] = useState(sample ? exampleTitle : "");
  const [category, setCategory] = useState<NonNullable<TrialAd["kind"]>>("product");
  const [price, setPrice] = useState(sample ? "3,50" : "");
  const [error, setError] = useState("");
  const amount = Math.round(Number(price.replace(",", ".")) * 100);
  return <BusinessDialog title="Sınaq elanı yerləşdir" subtitle={business.name} onClose={close}
    footer={<div className={styles.actions}>
      <button type="button" onClick={close}>Ləğv et</button>
      <button type="submit" form={id} disabled={!title.trim() || !amount || !remaining} className={styles.primary}>Elanı yerləşdir</button>
    </div>}>
    <form id={id} className={styles.renew} onSubmit={event => {
      event.preventDefault();
      const failure = save(rows => applyTrialAction(rows, business, { kind: "publish", category, id, title, price: amount }, Date.now()),
        "Elan yerləşdirilmədi. Paketin müddətini və qalan limiti yoxlayın.");
      if (failure) setError(failure);
      else close();
    }}>
      <label>Elanın adı<input value={title} maxLength={100} required onChange={e => setTitle(e.target.value)}/></label>
      <label>Elan növü<select value={category} onChange={e => setCategory(e.target.value as typeof category)}>
        <option value="product">Məhsul</option><option value="service">Xidmət</option>
        {membershipSummary(business,Date.now()).plan.ids.has(41) && <option value="job">Vakansiya</option>}
      </select></label>
      <label>{category === "job" ? "Aylıq maaş" : "Qiymət"} (₼)<input value={price} inputMode="decimal" required onChange={e => {
        if (/^\d{0,8}([.,]\d{0,2})?$/.test(e.target.value)) setPrice(e.target.value);
      }}/></label>
      <dl>
        <div><dt>Aktiv müddət</dt><dd>30 gün</dd></div>
        <div><dt>Qalan elan limiti</dt><dd>{remaining} → {Math.max(0, remaining - 1)}</dd></div>
      </dl>
      <p>Elan yalnız bu brauzerdə görünəcək. Reklam balansı dəyişməyəcək.</p>
      {error && <p role="alert">{error}</p>}
    </form>
  </BusinessDialog>;
}

function PromotionDialog({ business, ad, balance, discount, close, bump }: DialogProps & {
  ad: TrialAd; balance: number; discount: number; bump?: boolean;
}) {
  const { save } = useTrialMemberships();
  const [rates, setRates] = useState<TrialVipRate[]>();
  const [days, setDays] = useState(7);
  const [error, setError] = useState("");
  useEffect(() => {
    if (bump) return;
    const controller = new AbortController();
    loadAnnouncementServices(controller.signal).then(services => {
      if (controller.signal.aborted) return;
      const options = services.find(s => s.type === "vip")?.options.filter(rate =>
        validRate(rate) && vipEnd({ ...rate, at: Date.now() }) <= adEnd(ad)) ?? [];
      setRates(options);
      if (!options.some(option => option.days === 7)) setDays(options[0]?.days ?? 0);
      if (!options.length) setError("Elanın qalan müddətinə uyğun VIP tarifi yoxdur.");
    }).catch(() => {
      if (!controller.signal.aborted) setError("VIP tarifləri yüklənmədi. Pəncərəni bağlayıb yenidən cəhd edin.");
    });
    return () => controller.abort();
  }, [ad, bump]);
  const rate = rates?.find(option => option.days === days);
  const amount = bump ? trialBumpPrice : rate?.amount;
  const cost = amount === undefined ? undefined : trialAdCost(balance, amount, discount);
  const action = bump ? "İrəli çək" : "VIP et";
  return <BusinessDialog title={bump ? "Elanı irəli çək" : "Elanı VIP et"} subtitle={ad.title + " · Sınaq rejimi"} onClose={close}
    footer={<div className={styles.actions}>
      <button type="button" onClick={close}>Ləğv et</button>
      <button type="button" className={styles.primary} disabled={!cost} onClick={() => {
        if (!cost || (!rate && !bump)) return;
        const payment = { id: ad.id, confirmedExtra: Math.round(cost.payable * 100) };
        const failure = save(rows => applyTrialAction(rows, business, rate
          ? { ...payment, kind: "vip", rate }
          : { ...payment, kind: "bump" }, Date.now()),
          "Ödəniş alınmadı. Elanı və balansı yenidən yoxlayın.");
        if (failure) setError(failure);
        else close();
      }}>{cost?.payable ? "Ödənişi sına · " + money(cost.payable) : action + (cost ? " · " + money(cost.discounted) : "")}</button>
    </div>}>
    <div className={styles.renew}>
      {!bump && !rates && !error && <p role="status">Tariflər yüklənir…</p>}
      {bump && <p>Elanınız sınaq siyahısında bir dəfə yuxarı qalxacaq. Elanın bitmə tarixi və VIP statusu dəyişməyəcək.</p>}
      {rates && rate && !bump && <>
        <h3>VIP müddəti</h3>
        <div className={styles.terms} role="group" aria-label="VIP müddəti">
          {rates.map(option => <button key={option.days} type="button" aria-pressed={days === option.days}
            onClick={() => { setDays(option.days); setError(""); }}>{option.days} gün</button>)}
        </div>
      </>}
      {amount !== undefined && cost && <>
        <dl aria-live="polite">
          <div><dt>{bump ? "Bir dəfə irəli çəkmək" : "VIP tarifi"}</dt><dd>{money(amount / 100)}</dd></div>
          <div><dt>Paket endirimi · {discount}%</dt><dd>−{money(amount / 100 - cost.discounted)}</dd></div>
          <div><dt>Endirimli qiymət</dt><dd>{money(cost.discounted)}</dd></div>
          {cost.payable > 0 ? <>
            <div><dt>Balansdan çıxılacaq</dt><dd>{money(cost.debit)}</dd></div>
            <div><dt>Qalan reklam balansı</dt><dd>{money(cost.remaining)}</dd></div>
            <div><dt>Əlavə ödəniş</dt><dd>{money(cost.payable)}</dd></div>
          </> : <>
            <div><dt>Reklam balansı</dt><dd>{money(balance)}</dd></div>
            <div><dt>Balansdan çıxılacaq</dt><dd>{money(cost.debit)}</dd></div>
            <div><dt>Qalan balans</dt><dd>{money(cost.remaining)}</dd></div>
          </>}
        </dl>
        <p>{cost.payable > 0
          ? "Balans bitsə də, paket bitənədək endirim qalır. Bu sınaqda pul tutulmur."
          : "Elan limitiniz dəyişmir. Məbləğ yalnız sınaq balansından çıxılır."}</p>
      </>}
      {error && <p role="alert">{error}</p>}
    </div>
  </BusinessDialog>;
}

function Receipt({ item, label }: { item: TrialCharge; label: string }) {
  return <div className={styles.receipt}>
    <span>
      <span>{label} · {item.discount}% endirim</span>
      <b>{money((item.debit + (item.extra ?? 0)) / 100)}</b>
    </span>
    <span>Reklam balansından <b>{item.debit ? "−" : ""}{money(item.debit / 100)}</b></span>
    {!!item.extra && <span>Əlavə ödəniş · sınaq <b>{money(item.extra / 100)}</b></span>}
  </div>;
}

export function TrialListings({ business, now, available, remaining, balance, discount }: {
  business: TrialMembership; now: number; available: boolean; remaining: number; balance: number; discount: number;
}) {
  const [dialog, setDialog] = useState<{ business: TrialMembership; ad?: TrialAd; bump?: boolean }>();
  const close = () => setDialog(undefined);
  const ads = business.listings ?? [];
  const [expanded, setExpanded] = useState(false);
  return <section className={styles.listings} aria-label="Sınaq elanları">
    <div className={styles.listHead}>
      <h3>Sınaq elanları</h3>
      {available && <button type="button" disabled={!remaining} onClick={() => setDialog({ business: currentMembership(business, now) })}>
        <Plus size={16}/>{remaining ? "Elan yerləşdir" : "Limit bitib"}
      </button>}
    </div>
    {!ads.length && <p>Hələ sınaq elanı yoxdur.</p>}
    {(expanded ? ads : ads.slice(0, 3)).map(ad => {
      const vip = activeVip(ad, now);
      const live = adEnd(ad) > now;
      return <div className={styles.ad} key={ad.id}>
        <div className={styles.photo}>{ad.title === exampleTitle ? <img src="/img/product/product-2.jpg" alt=""/> : <Store size={20}/>}</div>
        <div className={styles.title}><strong>{ad.title}</strong>
          <p>{money(ad.price / 100)} · {live ? date(adEnd(ad)) + " tarixinədək" : "Müddəti bitib"}</p>
        </div>
        <div className={styles.tools}>
          {vip ? <span className={styles.vip}><ListingLevelIcon level="vip"/>VIP</span> :
            available && live && <button type="button" onClick={() => setDialog({ business: currentMembership(business, now), ad })}>VIP et</button>}
          {available && live && <button type="button" onClick={() => setDialog({ business: currentMembership(business, now), ad, bump: true })}>
            İrəli çək
          </button>}
        </div>
        <div className={styles.history}>
          <span>Elan yerləşdirildi <b>−1 elan</b></span>
          {ad.bumps?.map(item => <Receipt key={item.at} item={item} label="İrəli çək · 1 dəfə"/>)}
          {ad.promotions.map(item => <Receipt key={item.at} item={item}
            label={"VIP · " + item.days + " gün" + (item === vip ? " · " + date(vipEnd(item)) + " tarixinədək" : "")}/>)}
        </div>
      </div>;
    })}
    {ads.length > 3 && <button type="button" className={styles.showAds} aria-expanded={expanded}
      onClick={() => setExpanded(!expanded)}>{expanded ? "Daha az göstər" : "Bütün elanlar · " + ads.length}</button>}
    {dialog && (dialog.ad
      ? <PromotionDialog bump={dialog.bump} business={dialog.business} close={close} ad={dialog.ad} balance={balance} discount={discount}/>
      : <Publish business={dialog.business} close={close} remaining={remaining}/>)}
  </section>;
}
