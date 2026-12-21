import { membershipListings } from "../ownerships/birlik/membership-listings";
import { getLocalSamples } from "@/features/search/local-samples";
import type { Metadata } from "next";
import { FavoritesPage } from "@/features/favorites/favorites-page";

export const metadata: Metadata = { title: "Favoritlər", description: "Seçilmiş elanlar, bizneslər və bloqlar", alternates: { canonical: "/favorites" } };

export default function Page() {
  return <FavoritesPage localCatalog={[...getLocalSamples(), ...membershipListings]}/>;
}
