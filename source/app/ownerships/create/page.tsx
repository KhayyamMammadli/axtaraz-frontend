import type { Metadata } from "next";
import { BusinessLanding } from "@/features/ownerships/business-landing";
import { readBusinessSelection, type ExampleParams } from "@/features/ownerships/business-landing-selection";

export const metadata: Metadata = {
  title: "Biznes səhifəsi yarat",
  description: "Ayrıca sayt qurmağa və domen almağa ehtiyac yoxdur. Biznes məlumatlarınızı yerləşdirin, səhifənizi öz saytınız kimi idarə edin.",
};

export default async function BusinessCreatePage({ searchParams }: { searchParams: Promise<ExampleParams> }) {
  const params = await searchParams;
  return <BusinessLanding {...readBusinessSelection(params)} initialComparing={params.compare === "1"}/>;
}
