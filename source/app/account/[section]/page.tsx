import { notFound } from "next/navigation";
import { LoginGate } from "@/features/auth/login-gate";
import { getSessionCustomer } from "@/features/auth/server-session";
import { AccountCabinet } from "@/features/account/account-cabinet";
import { PromotionListingPicker } from "@/features/account/promotion-listing-picker";
import { accountSections } from "@/features/account/account-sections";

type AccountPageProps = {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ updated?: string; created?: string; promote?: string }>;
};

export async function generateMetadata({ params, searchParams }: AccountPageProps) {
  const [{ section }, query] = await Promise.all([params, searchParams]);
  const title = section === "listings" && query.promote === "1"
    ? "Aktiv elanı seç"
    : accountSections.find(item => item.id === section)?.label;
  return { title: title ?? "Şəxsi kabinet" };
}

export default async function AccountPage({ params, searchParams }: AccountPageProps) {
  const [{ section }, query] = await Promise.all([params, searchParams]);
  if (!accountSections.some(item => item.id === section)) notFound();
  const promotion = section === "listings" && query.promote === "1";
  const customer = await getSessionCustomer();
  if (!customer) return <LoginGate next={promotion ? "/account/listings?promote=1" : undefined}/>;
  if (promotion) return <PromotionListingPicker/>;
  return <AccountCabinet section={section} initialCustomer={customer} listingUpdated={section === "listings" && query.updated === "1"} listingCreated={section === "listings" && query.created === "1"}/>;
}
