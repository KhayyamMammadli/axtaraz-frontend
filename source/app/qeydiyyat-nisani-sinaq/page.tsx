import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RegistrationPlateDemo } from "@/features/listings/registration-plate-demo";

export const metadata: Metadata = {
  title: "Qeydiyyat nişanları — yerli sınaq",
  robots: { index: false, follow: false },
};

export default function RegistrationPlateDemoPage() {
  if (process.env.NODE_ENV !== "development") notFound();

  return <RegistrationPlateDemo />;
}
