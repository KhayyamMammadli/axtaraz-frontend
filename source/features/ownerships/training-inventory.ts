import type { FrontendListing } from "@/features/search/frontend-inventory";
import { filterBusinessInventory } from "./business-inventory";
import { localTrainingCenter } from "./local-business";
import { trainingPrograms } from "./training-programs";
import { programPath } from "./program-path";

export function trainingListings(): FrontendListing[] {
  const center = localTrainingCenter();
  if (!center) return [];
  const category = "Təlim, hazırlıq kursları";
  return trainingPrograms.map<FrontendListing>(program => {
    const slug = program.slug;
    const plan = program.package;
    const amount = plan?.price ?? program.group?.price;
    const format = plan ? "Self-Study" : program.group ? "Canlı təlim" : "Maraq toplanır";
    return {
      id: "aveo-" + slug, slug, href: programPath(program), program, title: program.title,
      description: [program.description, program.subject, format].filter(Boolean).join(" · "),
      business: { id: center.id, name: center.title, featured: true, href: "/ownerships/aveo-academy" },
      categoryId: "94", parentId: "4", categoryName: category, category,
      location: "Bakı", image: "", age: amount ? format : "Təlim proqramı",
      price: amount ? amount + " ₼" : "Maraq toplanır", priceAmount: amount,
      oldPrice: plan ? plan.previous + " ₼" : undefined, sellerType: "business", adType: "offer",
    };
  }).sort((a, b) => Number(Boolean(b.priceAmount)) - Number(Boolean(a.priceAmount)));
}

export function trainingInventory(query: string, page: number) {
  const cards = trainingListings();
  const rows = cards.map((card, index) => ({
    id: index + 1, id_slug: card.slug, title: card.title, description: card.description,
    price: card.priceAmount ?? "", image: card.image, category_id: 94, ad_type: "offer",
  }));
  const { items, ...summary } = filterBusinessInventory(rows, { page, query });
  const discounts = cards.filter(card => card.oldPrice);
  return {
    ...summary, listingViews: null, items: items.map(item => cards[item.id - 1]),
    contacts: [], discounts,
  };
}
