import { Gift } from "lucide-react";
import type { Listing } from "./data";

function RewardPrice({ listing }: { listing: Pick<Listing, "price" | "adType"> }) {
  if (listing.adType !== "lost" || !listing.price) return listing.price;
  const amount = listing.price.replace(/ mükafat$/, "");
  if (amount === listing.price) return listing.price;
  return <span className="listing-reward" title={listing.price}>
    <Gift aria-hidden="true" size="1em" strokeWidth={1.9} />
    <span className="sr-only">Mükafat </span>{amount}
  </span>;
}

export function ListingAmount({ listing }: { listing: Pick<Listing, "price" | "oldPrice" | "adType"> }) {
  if (!listing.oldPrice) return <span><RewardPrice listing={listing} /></span>;
  return (
    <>
      <span className="listing-discount-price"><span className="sr-only">Yeni qiymət </span>{listing.price}</span>
      <s className="listing-old-price"><span className="sr-only">Əvvəlki qiymət </span>{listing.oldPrice}</s>
    </>
  );
}
