import { Gift } from "lucide-react";
import type { Listing } from "./data";

export function RewardPrice({ listing }: { listing: Pick<Listing, "price" | "adType"> }) {
  if (listing.adType !== "lost" || !listing.price) return listing.price;
  const amount = listing.price.replace(/ mükafat$/, "");
  if (amount === listing.price) return listing.price;
  return <span className="listing-reward" title={listing.price}>
    <Gift aria-hidden="true" size="1em" strokeWidth={1.9} />
    <span className="sr-only">Mükafat </span>{amount}
  </span>;
}
