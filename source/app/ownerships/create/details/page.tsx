import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BusinessEditorEntry } from "@/features/ownerships/business-editor";
import { BusinessRevision } from "@/features/ownerships/business-revision";
import { readBusinessSelection, type PackageParams } from "@/features/ownerships/business-landing-selection";
import { getOwnershipById } from "@/features/ownerships/public-ownership";

type Props = { searchParams: Promise<PackageParams & { preview?: string; edit?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return { title: (await searchParams).edit ? "Biznesi redaktə et" : "Yeni biznes yarat", robots: { index: false, follow: false } };
}

export default async function BusinessDetailsPage({ searchParams }: Props) {
  const params = await searchParams;
  if (params.edit === undefined) return <BusinessEditorEntry {...readBusinessSelection(params)} previewSample={params.preview === "1"}/>;
  if (typeof params.edit !== "string") notFound();
  const business = await getOwnershipById(params.edit);
  if (!business || business.status !== "active") notFound();
  return <BusinessRevision key={business.id} business={business}/>;
}
