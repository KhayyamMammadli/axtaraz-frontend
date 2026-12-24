import type { Ownership } from "./api";
import type { Entry } from "./business-requests";
import type { Listing } from "../listings/data";
import type { Trial } from "./package-trial-data";
import type { TrialMembership } from "./trial-membership";
import { adEnd } from "./trial-ads";

const day = 86400000;
const bakuDay = (at: number) => Math.floor((at + 4 * 3600000) / day);
export type ViewDays = Record<number, Record<string, number>>;

export function addView(days: ViewDays = {}, id: string, now: number) {
  const today = bakuDay(now);
  const next: ViewDays = {};
  for (const [date, counts] of Object.entries(days)) {
    if (+date > today - 30 && +date <= today) next[+date] = counts;
  }
  next[today] = { ...next[today], [id]: (next[today]?.[id] ?? 0) + 1 };
  return next;
}

type InsightAd = { title: string; views?: number; inquiries?: number; missingPrice?: boolean };
type InsightInput = {
  missing: string[];
  ads: InsightAd[];
  waiting: number;
  inquiries: number;
  period: string;
  profileViews?: number;
};
export function analyze({ missing, ads, waiting, inquiries, period, profileViews }: InsightInput) {
  const tips: { title: string; text: string; action?: "profile" | "inbox" | "ads" }[] = [];
  const ranked = ads.filter((ad) => (ad.views ?? 0) > 0).sort((a, b) => b.views! - a.views!);
  const top = ranked[0];
  const quiet = ranked.find((ad) => ad.inquiries === 0 && ad.views! >= 10);
  const noPrice = ads.filter((ad) => ad.missingPrice);
  if (waiting)
    tips.push({
      title: waiting + " müraciət cavab gözləyir",
      text: "Əvvəl ən köhnə sorğuya cavab verin. Cavab yazdıqca bu say azalacaq.",
      action: "inbox",
    });
  if (quiet)
    tips.push({
      title: "«" + quiet.title + "» maraq doğurur",
      text:
        quiet.views +
        " baxış olub, bu elana bağlı qiymət sorğusu gəlməyib. Qiyməti və elanın təsvirini yoxlayın. Telefonla müraciətlər bu saya daxil deyil.",
      action: "ads",
    });
  if (noPrice.length)
    tips.push({
      title: noPrice.length + " elanda qiymət göstərilməyib",
      text:
        "«" +
        noPrice[0].title +
        "» elanından başlayın. Alıcı qərar verməzdən əvvəl qiyməti bilmək istəyə bilər.",
    });
  if (missing.length)
    tips.push({
      title: "Profilinizi tamamlayın",
      text: "Çatışmayan məlumatlar — " + missing.join(", ") + ".",
      action: "profile",
    });
  if (!ads.length)
    tips.push({
      title: "İlk elanınızı yerləşdirin",
      text: "Məhsul və ya xidmətin adını, qiymətini və əsas üstünlüyünü qeyd edin.",
      action: "ads",
    });
  else if (!top)
    tips.push({
      title: "Hələ baxış məlumatı yoxdur",
      text: "Səhifənizin linkini paylaşın. İlk baxışlardan sonra burada ən çox maraq doğuran elanları görəcəksiniz.",
    });
  else if (!quiet && top.views! >= 10)
    tips.push({
      title: "Ən çox baxılan elanı vitrində göstərin",
      text:
        "«" +
        top.title +
        "» " +
        top.views +
        " baxış toplayıb. Vitrindəki yerini və yeni sorğuların sayını müqayisə edin.",
      action: "profile",
    });
  if (!tips.length)
    tips.push({
      title: "Bir qədər də məlumat toplayın",
      text: "Elanlarınızın baxışı hələ azdır. Qiyməti dəyişməzdən əvvəl daha çox baxış və sorğu gözləyin.",
    });
  return { tips, ranked, period, inquiries, waiting, profileViews };
}
export type Insights = ReturnType<typeof analyze>;

export function trialInsights(business: TrialMembership, value: Trial, now: number) {
  const { tickets = [], viewDays = {} } = business.activity ?? {};
  const today = bakuDay(now);
  const inPeriod = (n: number) => n > today - 30 && n <= today;
  const counts = new Map<string, number>();
  for (const [date, day] of Object.entries(viewDays))
    if (inPeriod(+date)) {
      for (const [id, n] of Object.entries(day)) counts.set(id, (counts.get(id) ?? 0) + n);
    }
  const customer = tickets.filter((t) => t.kind !== "support" && t.created <= now);
  const recent = customer.filter((t) => inPeriod(bakuDay(t.created)));
  const prices = new Map<string, number>();
  for (const t of recent) if (t.kind === "price" && t.ad) prices.set(t.ad, (prices.get(t.ad) ?? 0) + 1);
  const data = value.fields?.data;
  return analyze({
    period: "Son 30 gün · Bakı vaxtı",
    profileViews: counts.get("profile") ?? 0,
    missing: [
      !value.logo && "loqo",
      !value.cover && "örtük şəkli",
      !value.about.trim() && "biznes haqqında məlumat",
      !data?.phone?.trim() && "telefon",
      !value.fields?.selectedDays.length && "iş qrafiki",
    ].filter((v): v is string => !!v),
    ads: (business.listings ?? [])
      .filter((ad) => ad.at <= now && adEnd(ad) > now && ad.kind !== "job")
      .map((ad) => ({ title: ad.title, views: counts.get(ad.id) ?? 0, inquiries: prices.get(ad.id) ?? 0 })),
    waiting: customer.filter((t) => !t.answer && !t.closed).length,
    inquiries: recent.length,
  });
}

export function previewInsights(b: Ownership, catalog: Listing[], inquiries: Entry[]) {
  return analyze({
    period: "Mövcud məlumatlar · Sınaq",
    inquiries: inquiries.length,
    waiting: inquiries.filter((i) => !i.answered).length,
    missing: [
      !(b.main_image || b.main_image_full) && "loqo",
      !(b.cover_image || b.cover_image_full) && "örtük şəkli",
      !b.description?.trim() && "biznes haqqında məlumat",
    ].filter((v): v is string => !!v),
    ads: catalog.map((ad) => ({
      title: ad.title,
      views: ad.views,
      missingPrice: !ad.price?.trim() && ad.priceAmount == null,
    })),
  });
}
