import { ListingCard } from "@/features/listings/listing-card";
import type { Listing } from "@/features/listings/data";
import styles from "./business-profile.module.css";

export function BusinessListingGrid({ items, profileId }: { items: Listing[]; profileId?: number }) {
  if (!items.length) return null;
  return <div className={`listing-grid feed-grid ${styles.offers}`}>
    {items.map(item => <ListingCard key={item.id} listing={item} profileId={profileId}/>)}
  </div>;
}
