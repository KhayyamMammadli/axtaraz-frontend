import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LoginGate } from "@/features/auth/login-gate";
import { getSessionCustomer } from "@/features/auth/server-session";
import { getOwnershipById } from "@/features/ownerships/public-ownership";
import { BusinessEdit } from "@/features/ownerships/business-edit";
export const metadata: Metadata = { title: "Biznesi redaktə et", robots: { index: false, follow: false } };
export default async function BusinessEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d*$/.test(id)) notFound();
  if (!await getSessionCustomer()) return <LoginGate next={`/ownerships/${id}/edit`}/>;
  return <BusinessEdit key={id} id={id} source={await getOwnershipById(id)}/>;
}
