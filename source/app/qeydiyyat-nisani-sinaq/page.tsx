import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { localSamplesEnabled } from "@/features/search/sample-access";
import { getLocalSamples } from "@/features/search/local-samples";
import { REGISTRATION_PLATES_CATEGORY } from "@/features/listings/registration-plates";
import { RegistrationPlateDemo } from "@/features/listings/registration-plate-demo";

export const metadata: Metadata = {
  title: "Qeydiyyat nişanları — yerli sınaq",
  robots: { index: false, follow: false },
};

export default function RegistrationPlateDemoPage() {
  if (!localSamplesEnabled()) notFound();

  return <RegistrationPlateDemo listings={getLocalSamples(REGISTRATION_PLATES_CATEGORY)}
    previewNumber={{ region: "00", series: "AA", serial: "000" }} />;
}
