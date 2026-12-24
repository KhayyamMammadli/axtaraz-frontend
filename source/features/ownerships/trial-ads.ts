import { advertisingEstimate } from "./package-pricing";

const day = 86_400_000;
export const listingLifetime = 30 * day;
export type TrialVipRate = { days: number; amount: number }; // tariff in qəpik
// Illustrative one-off rate in qəpik. Never submit it to the payment API.
export const trialBumpPrice = 50;
export type TrialCharge = { at: number; amount: number; debit: number; extra?: number; discount: number };
export type TrialVip = TrialVipRate & TrialCharge;
export type TrialAd = { kind?: "product" | "service" | "job"; id: string; title: string; price: number; at: number; promotions: TrialVip[]; bumps?: TrialCharge[] };

export const adEnd = (ad: TrialAd) => ad.at + listingLifetime;
export const vipEnd = (vip: Pick<TrialVip, "at" | "days">) => vip.at + vip.days * day;
export function activeVip(ad: TrialAd, now: number) {
  return ad.promotions.find(vip => vip.at <= now && now < vipEnd(vip));
}

export function validRate(rate: TrialVipRate) {
  return Number.isInteger(rate?.days) && rate.days >= 1 && rate.days <= 30 &&
    Number.isSafeInteger(rate.amount) && rate.amount > 0;
}

function validCharge(charge: TrialCharge) {
  return Number.isSafeInteger(charge.at) && Number.isInteger(charge.discount) &&
    charge.discount >= 0 && charge.discount <= 100 &&
    Number.isSafeInteger(charge.debit) && charge.debit >= 0 &&
    (charge.extra === undefined || (Number.isSafeInteger(charge.extra) && charge.extra >= 0)) &&
    charge.debit + (charge.extra ?? 0) === Math.round(charge.amount * (100 - charge.discount) / 100);
}

export function validAd(ad: TrialAd) {
  return typeof ad?.id === "string" && (!ad.kind || ["product","service","job"].includes(ad.kind)) && !!ad.id && typeof ad.title === "string" && !!ad.title.trim() &&
    ad.title.length <= 100 && Number.isSafeInteger(ad.price) && ad.price > 0 &&
    Number.isSafeInteger(ad.at) && ad.at > 0 && ad.at < 8.64e15 - listingLifetime &&
    (ad.bumps === undefined || (Array.isArray(ad.bumps) && ad.bumps.every((entry, i, all) =>
      Number.isSafeInteger(entry?.amount) && entry.amount > 0 && validCharge(entry) &&
      entry.at >= ad.at && entry.at < adEnd(ad) && (!i || entry.at > all[i-1].at)))) &&
    Array.isArray(ad.promotions) && ad.promotions.every((vip, i) => validRate(vip) && validCharge(vip) &&
      vip.at >= (i ? vipEnd(ad.promotions[i - 1]) : ad.at) && vipEnd(vip) <= adEnd(ad));
}

export function trialAdCost(balance: number, amount: number, discount: number) {
  return advertisingEstimate(balance, amount / 100, discount);
}

// A listing and its promotions are separate events. Each is charged to the
// term containing its own timestamp. Expiry never refunds either allowance.
export function trialUsage(ads: TrialAd[], start: number, now: number) {
  let used = 0;
  let spent = 0;
  for (const ad of ads) {
    if (ad.at >= start && ad.at <= now) used++;
    for (const charge of [...ad.promotions, ...(ad.bumps ?? [])]) {
      if (charge.at >= start && charge.at <= now) spent += charge.debit;
    }
  }
  return { used, spent };
}
