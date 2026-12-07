import { notFound } from "next/navigation";
import { LoginGate } from "@/features/auth/login-gate";
import { getSessionCustomer } from "@/features/auth/server-session";
import { AccountCabinet } from "@/features/account/account-cabinet";

export default async function AccountPage({ params, searchParams }: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ updated?: string; created?: string }>;
}) {
  const [{ section }, query] = await Promise.all([params, searchParams]);
  if (!["profile", "listings", "businesses", "posts", "statistics", "costs"].includes(section)) notFound();
  const customer = await getSessionCustomer();
  if (!customer) return <LoginGate/>;
  return <AccountCabinet section={section} initialCustomer={customer} listingUpdated={section === "listings" && query.updated === "1"} listingCreated={section === "listings" && query.created === "1"}/>;
}
