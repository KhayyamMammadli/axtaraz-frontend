import { discountSamples } from "@/features/home/discount-preview";
import { withTrialPrice } from "./sample-discount";
import { getLocalSamples } from "./local-samples";

export async function sampleCatalog() {
  const [listings, discounts] = await Promise.all([withTrialPrice(getLocalSamples()), discountSamples()]);
  return [...listings, ...discounts];
}
