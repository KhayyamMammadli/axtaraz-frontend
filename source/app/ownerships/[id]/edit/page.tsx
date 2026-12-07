import type { Metadata } from "next";
import { BusinessEdit } from "@/features/ownerships/business-edit";
export const metadata: Metadata = { title: "Biznesi redaktə et", robots: { index: false, follow: false } };
export default async function BusinessEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BusinessEdit id={id}/>;
}
