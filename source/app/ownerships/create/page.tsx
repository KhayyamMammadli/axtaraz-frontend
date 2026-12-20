import type { Metadata } from "next";
import { BusinessExamples } from "@/features/ownerships/business-examples";
import { BusinessLanding } from "@/features/ownerships/business-landing";
import { readBusinessSelection, type PackageParams } from "@/features/ownerships/business-landing-selection";

export const metadata: Metadata = {
  title: "Axtar.az-da öz biznes səhifənizə sahib olun",
  description: "Ayrıca sayt qurmağa, domen almağa ehtiyac yoxdur. Biznesinizi təqdim edin, səhifənizi öz saytınız kimi idarə edin.",
};

export default async function BusinessCreatePage({ searchParams }: { searchParams: Promise<PackageParams> }) {
  return <BusinessLanding {...readBusinessSelection(await searchParams)}>
    <BusinessExamples/>
  </BusinessLanding>;
}
