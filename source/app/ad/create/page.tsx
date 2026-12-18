import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { LoginGate } from "@/features/auth/login-gate";
import { CreateListing } from "@/features/listings/create-listing";
import { sessionCookie } from "@/features/auth/server-session";
import { getEditableListing, getListingFieldOptions, validListingId } from "@/features/listings/edit-api";
import { AD_TYPE_CONFIG, parseAdType } from "@/features/listings/ad-types";
import { MOBILE_NUMBERS_CATEGORY } from "@/features/listings/mobile-numbers";
type Props = { searchParams: Promise<{ type?: string; edit?: string; category?: string; resume?: string }> };
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { type, edit } = await searchParams;
  const config = AD_TYPE_CONFIG[parseAdType(type)];
  return { title: edit ? config.editTitle : config.createTitle, robots: { index: false, follow: false } };
}
export default async function CreateProductPage({ searchParams }: Props) {
  const { type, edit, category, resume } = await searchParams;
  const variant = parseAdType(type);
  const initialCategory = category === MOBILE_NUMBERS_CATEGORY ? category : undefined;
  if (edit === undefined) return <CreateListing key={`${variant}-new-${initialCategory ?? ""}`} variant={variant} initialCategory={initialCategory} resume={typeof resume === "string" ? resume : undefined}/>;
  if (!validListingId(edit)) notFound();

  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) {
    const next = `/ad/create?${new URLSearchParams({ type: variant, edit })}`;
    return <LoginGate next={next}/>;
  }
  const initialListing = await getEditableListing(edit, token);
  if (!initialListing) notFound();
  const initialFieldOptions = await getListingFieldOptions(String(initialListing.categoryId)).catch(() => []);
  // On edit the type of the ad is the stored one, not the one from the address
  return <CreateListing key={`${initialListing.adType}-${edit}`} variant={initialListing.adType} initialListing={initialListing} initialFieldOptions={initialFieldOptions}/>;
}
