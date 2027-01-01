import { toListings } from "@/features/listings/api";
import type { FrontendListing } from "@/features/search/frontend-inventory";
import { localSamplesEnabled } from "@/features/search/sample-access";
import type { HomeFeed } from "./feed-api";

// Isolate these preview IDs from public IDs and the search fixtures.
export async function discountSamples(): Promise<FrontendListing[]> {
  if (!localSamplesEnabled()) return [];
  const examples = [
    ["Elektrikli velosiped", "e-bikes", 1250, 1000, "29", "1", "Nəqliyyat", "Şəhər üçün elektrikli velosiped. Şarj cihazı daxildir."],
    ["Kameralı dron", "drones", 800, 680, "30", "2", "Elektronika", "Kamera, idarəetmə pultu və batareya ilə birlikdə satılır."],
    ["Elektrikli skuter", "e-scooters", 650, 585, "29", "1", "Nəqliyyat", "Qatlana bilən elektrikli skuter. Şarj cihazı var."],
    ["Akvarium filtri", "aquarium", 120, 90, "157", "22", "Akvariumlar və balıqlar", "Xarici akvarium filtri. Şlanqlar dəstə daxildir."],
  ] as const;
  const now = Date.now();
  const ago = (days: number) => new Date(now - days * 86400000).toISOString();
  const cards = await toListings(examples.map(([title, image, before, price, category], index) => ({
    id: -1 - index, id_slug: `sample-${category}-${9001 + index}`, title, price, status: "active",
    image: "/img/catalog-photos/topics/" + image + ".webp", ad_type: "offer", category_id: category,
    price_before: before, price_drop_at: ago(1), price_before_since: ago(10), lowest_price_30d: before,
    started_at: ago(10),
  })));
  return cards.map((card, index) => {
    const [, , , , categoryId, parentId, categoryName, description] = examples[index];
    return { ...card, id: card.slug, href: "/sample-ad/" + card.slug, location: "Bakı", sellerType: "business",
      categoryId, parentId, categoryName, category: categoryName, description };
  });
}

export async function discountPreview(): Promise<HomeFeed> {
  const items = await discountSamples();
  return { items, total: items.length, page: 1, lastPage: 1 };
}
