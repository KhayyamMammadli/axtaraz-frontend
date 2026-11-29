import { notFound, redirect } from "next/navigation";
import { getSessionCustomer } from "@/features/auth/server-session";
import { AccountCabinet } from "@/features/account/account-cabinet";

export default async function AccountPage({ params, searchParams }: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ updated?: string }>;
}) {
  const [{ section }, query] = await Promise.all([params, searchParams]);
  if (!["profile", "listings", "businesses", "posts"].includes(section)) notFound();
  const customer = await getSessionCustomer();
  if (!customer) redirect("/login");
  return <AccountCabinet section={section} initialCustomer={customer} listingUpdated={section === "listings" && query.updated === "1"}/>;
}
