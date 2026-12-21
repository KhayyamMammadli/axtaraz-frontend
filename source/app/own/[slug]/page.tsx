import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getOwnershipBySlug } from "@/features/ownerships/api";
import { BusinessPage, searchString, type BusinessSearch } from "@/features/ownerships/business-page";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<BusinessSearch> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const business = await getOwnershipBySlug((await params).slug).catch(() => null);
  if (!business) return {};
  return { title: business.title, alternates: { canonical: business.public_url ?? undefined } };
}

// https://axtar.az/own/{slug}: the address of a business whose package gives no subdomain
export default async function OwnBusinessPage({ params, searchParams }: Props) {
  const [{ slug }, search] = await Promise.all([params, searchParams]);
  const business = await getOwnershipBySlug(slug);
  if (!business) notFound();
  // The package gives the subdomain: the business opens there (temporary: the package can end)
  if (business.url && /^https?:\/\//.test(business.url)) {
    redirect(business.url.replace(/\/$/, "") + "/" + searchString(search as Record<string, string | undefined>));
  }
  return <BusinessPage business={business} search={search}/>;
}
