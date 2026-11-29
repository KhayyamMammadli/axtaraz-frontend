import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { CreateListing } from "@/features/listings/create-listing";
import { sessionCookie } from "@/features/auth/server-session";
import { getEditableListing, getListingFieldOptions, validListingId } from "@/features/listings/edit-api";
type Props = { searchParams: Promise<{ type?: string; edit?: string }> };
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { type, edit } = await searchParams;
  return { title: edit ? "Elanı redaktə et" : type === "lost" ? "Yeni itkin elan yarat" : type === "wanted" ? "Elan axtar" : "Yeni elan yerləşdir", robots: { index: false, follow: false } };
}
export default async function CreateProductPage({ searchParams }: Props) {
  const { type, edit } = await searchParams;
  const variant = type === "lost" ? "lost" : type === "wanted" ? "wanted" : "offer";
  if (edit === undefined) return <CreateListing key={`${variant}-new`} variant={variant}/>;
  if (!validListingId(edit)) notFound();

  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) {
    const next = `/product/create?${new URLSearchParams({ type: variant, edit })}`;
    redirect(`/login?${new URLSearchParams({ next })}`);
  }
  const initialListing = await getEditableListing(edit, token);
  if (!initialListing) notFound();
  const initialFieldOptions = await getListingFieldOptions(String(initialListing.categoryId)).catch(() => []);
  return <CreateListing key={`${variant}-${edit}`} variant={variant} initialListing={initialListing} initialFieldOptions={initialFieldOptions}/>;
}
