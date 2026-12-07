import type { Metadata } from "next";
import { BusinessEditor } from "@/features/ownerships/business-editor";
export const metadata: Metadata = { title: "Yeni biznes yarat", robots: { index: false, follow: false } };
export default async function BusinessDetailsPage({ searchParams }: { searchParams: Promise<{ package?: string; period?: string }> }) {
  const params = await searchParams;
  const plan = /^[a-z0-9_-]{1,100}$/i.test(params.package ?? "") ? params.package! : "business";
  const period = Number.isInteger(Number(params.period)) && Number(params.period) > 0 ? Number(params.period) : 30;
  return <BusinessEditor initialPlan={plan} initialPeriod={period}/>;
}
