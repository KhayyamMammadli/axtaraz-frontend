import { useMemo } from "react";
import type { Listing } from "../listings/data";
import { localBusinessOffers } from "./business-inventory";
import { BusinessProfile } from "./business-profile";
import { profileForPlan } from "./package-profile";
import type { PackageQuote } from "./package-match";
import { emptyWork } from "./sector-portfolio";

function fruitOffers(campaign: boolean) {
  const cards: Listing[] = [
    { id: "sample-banana", slug: "sample-banana", title: "Banan, 1 kq", price: "3,50 ₼", location: "Bakı",
      image: "/img/product/product-2.jpg", age: "Bu gün", oldPrice: campaign ? "5 ₼" : undefined },
    { id: "sample-guava", slug: "sample-guava", title: "Quava, 1 kq", price: "7,90 ₼", location: "Bakı",
      image: "/img/product/product-3.jpg", age: "Bu gün" },
  ];
  const offers = localBusinessOffers(cards.map(card => ({ title: card.title, card })), { page: 1, query: "" });
  return { ...offers, discounts: cards.filter(card => card.oldPrice) };
}

export function PackageSample({ plan }: { plan: PackageQuote }) {
  const campaign = plan.ids.has(28);
  const offers = useMemo(() => fruitOffers(campaign), [campaign]);
  const sample = profileForPlan({
    id: 0, status: "active", recommended: false, level: plan.slug,
    title: "Bağ Market",
    slogan: "Bağdan süfrənizə təzə meyvələr",
    description: "Mövsümi meyvələri yerli bağlardan seçirik. Evlər və ofislər üçün istəyə uyğun meyvə səbətləri hazırlayırıq.",
    main_image_full: "/img/bag-market-mark.svg",
    cover_image_full: "/img/bag-market-cover.svg",
    category: { id: 0, title: "Meyvə və tərəvəz" },
    address: "Bakı, Yasamal", mobile_number: "0500000000", subdomain: "bagmarket",
    work_days: ["1","2","3","4","5","6","7"],
    work_schedule: { days: Object.fromEntries([1,2,3,4,5,6,7].map(day => [day, ["09:00-20:00"]])) },
    branches: [{ id: 1, ownership_id: 0, title: "Nərimanov filialı", address: "Bakı, Nərimanov", address_verified: true, status: "active", public: true }],
  }, plan.ids, { order: [], hidden: [], works: [{
    ...emptyWork, client: "Ofis mərkəzi", title: "Həftəlik meyvə səbətləri",
    description: "Hər bazar ertəsi komanda üçün mövsümi meyvələrdən 12 səbət hazırlayırıq.",
  }] });
  return <BusinessProfile {...sample} draft draftFeatures={plan.ids} preview={false} offers={offers}
    posts={[]} categories={[]} query="" page={1}/>;
}
