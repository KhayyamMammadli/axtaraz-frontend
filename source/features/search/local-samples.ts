import type { FrontendListing } from "./frontend-inventory";
import { parsePastedPlate, REGISTRATION_PLATES_CATEGORY } from "@/features/listings/registration-plates";
import { localSamplesEnabled } from "./sample-access";
import { MOBILE_NUMBERS_CATEGORY, parseMobileNumber } from "@/features/listings/mobile-numbers";
import { rankListings } from "./search-relevance";
import { sampleGroups } from "./local-sample-data";

function buildSamples(): FrontendListing[] {
  return sampleGroups.flatMap(([id, parent, categoryName, rows]) => rows.map<FrontendListing>(([title, price, description, fields, city], index) => {
    const slug = `sample-${id}-${index + 1}`;
    const photos = slug === "sample-65-2" ? ["/img/product/sample-phone-front.svg", "/img/product/sample-phone-back.svg"] : undefined;
    const mobileNumber = String(id) === MOBILE_NUMBERS_CATEGORY ? parseMobileNumber(String(fields?.[54])) : undefined;
    const registrationPlate = String(id) === REGISTRATION_PLATES_CATEGORY ? parsePastedPlate(title) ?? undefined : undefined;
    return {
      id: slug, slug, href: `/sample-ad/${slug}`, title, description,
      categoryId: String(id), parentId: String(parent), categoryName, category: categoryName,
      image: photos?.[0] ?? "", images: photos, age: "Bu gün", price: `${price.toLocaleString("az-AZ")} ₼`, priceAmount: price,
      location: city ?? (index % 2 ? "Gəncə" : "Bakı"), adType: "offer",
      sellerType: index % 2 && id !== 135 ? "business" : "individual",
      formFieldValues: fields, mobileNumber, registrationPlate,
    };
  }));
}

// Server-side only. Local listings never pass through the remote search or mutation APIs.
const samples = localSamplesEnabled() ? buildSamples() : [];

export function getLocalSamples(categoryId?: string, term = ""): FrontendListing[] {
  if (!samples.length) return [];
  const scoped = samples.filter(item => !categoryId || item.categoryId === categoryId || item.parentId === categoryId);
  if (!term.trim()) return scoped;
  return rankListings(scoped, term);
}

export function getNumberCardPreview(): [FrontendListing, FrontendListing] | undefined {
  const plate = samples.find(item => item.registrationPlate);
  const mobile = samples.find(item => item.mobileNumber);
  return plate && mobile ? [plate, mobile] : undefined;
}

export function getLocalSampleDetail(slug: string) {
  return samples.find(item => item.slug === slug);
}
