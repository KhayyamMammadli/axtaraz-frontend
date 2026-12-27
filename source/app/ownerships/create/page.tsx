import type { Metadata } from "next";
import { BusinessLanding } from "@/features/ownerships/business-landing";
import { readBusinessSelection, type PackageParams } from "@/features/ownerships/business-landing-selection";

export const metadata: Metadata = {
  title: "Biznes səhifəsi yarat",
  description: "Ayrıca sayt qurmadan, domen almadan biznes səhifənizə sahib olun və onu öz saytınız kimi idarə edin.",
};

export default async function BusinessCreatePage({ searchParams }: { searchParams: Promise<PackageParams & { compare?: string | string[] }> }) {
  const params = await searchParams;
  return <BusinessLanding {...readBusinessSelection(params)} initialComparing={params.compare === "1"}/>;
}
