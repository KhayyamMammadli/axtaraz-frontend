import type { Metadata } from "next";
import { BusinessLanding } from "@/features/ownerships/business-landing";
import { readBusinessSelection, type PackageParams } from "@/features/ownerships/business-landing-selection";

export const metadata: Metadata = { title: "Biznesinizi Axtar.az-da yaradın", description: "Biznes səhifənizi yaradın, məhsul və xidmətlərinizi nümayiş etdirin." };
export default async function BusinessCreatePage({ searchParams }: { searchParams: Promise<PackageParams> }) {
  return <BusinessLanding {...readBusinessSelection(await searchParams)}/>;
}
