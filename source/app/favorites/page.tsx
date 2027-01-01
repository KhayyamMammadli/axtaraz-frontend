import { withLocalGuides } from "@/features/posts/local-guides";
import { membershipListings } from "../ownerships/birlik/membership-listings";
import { sampleCatalog } from "@/features/search/sample-catalog";
import type { Metadata } from "next";
import { FavoritesPage } from "@/features/favorites/favorites-page";

export const metadata: Metadata = { title: "Seçilmişlər", description: "Seçilmiş elanlar, bizneslər və bloqlar", alternates: { canonical: "/favorites" } };

export default async function Page() {
  return <FavoritesPage localPosts={withLocalGuides([])} localCatalog={[...await sampleCatalog(), ...membershipListings]}/>;
}
