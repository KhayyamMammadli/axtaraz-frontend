import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getOwnershipBySubdomain } from "@/features/ownerships/api";
import { BusinessPage, searchString, type BusinessSearch } from "@/features/ownerships/business-page";
import { STOREFRONT_HEADER } from "@/features/ownerships/business-address";

type Props = { params: Promise<{ subdomain: string }>; searchParams: Promise<BusinessSearch> };

// Only proxy.ts opens this page, for the home of {subdomain}.axtar.az (it says so with a header)
async function storefront(params: Props["params"]) {
  const [{ subdomain }, requestHeaders] = await Promise.all([params, headers()]);
  return requestHeaders.get(STOREFRONT_HEADER) === subdomain ? { subdomain, host: requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "" } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const site = await storefront(params);
  const found = site && await getOwnershipBySubdomain(site.subdomain).catch(() => null);
  if (!found?.paid) return {};
  return { title: found.business.title, alternates: { canonical: found.business.public_url ?? undefined } };
}

export default async function StorefrontPage({ params, searchParams }: Props) {
  const [site, search] = await Promise.all([storefront(params), searchParams]);
  if (!site) notFound();
  const found = await getOwnershipBySubdomain(site.subdomain);
  if (!found) notFound();
  if (!found.paid) {
    // The package no longer gives the subdomain: the business stays on axtar.az/own/{slug}
    if (!found.slug) notFound();
    const host = site.host.split(",")[0].trim();
    const main = host.replace(/^[^.]+\./, "");
    const protocol = (await headers()).get("x-forwarded-proto")?.split(",")[0].trim() || (main.startsWith("localhost") ? "http" : "https");
    redirect(`${protocol}://${main}/own/${encodeURIComponent(found.slug)}${searchString(search as Record<string, string | undefined>)}`);
  }
  return <BusinessPage business={found.business} search={search}/>;
}
