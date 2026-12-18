import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BusinessEditorEntry } from "@/features/ownerships/business-editor";
import { BusinessRevision } from "@/features/ownerships/business-revision";
import { readBusinessSelection, type PackageParams } from "@/features/ownerships/business-landing-selection";
import { getOwnershipById } from "@/features/ownerships/public-ownership";
import { localTrainingCenter } from "@/features/ownerships/local-business";

type Props = { searchParams: Promise<PackageParams & { edit?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return { title: (await searchParams).edit ? "Biznesi redaktə et" : "Yeni biznes yarat", robots: { index: false, follow: false } };
}

export default async function BusinessDetailsPage({ searchParams }: Props) {
  const params = await searchParams;
  if (params.edit === undefined) return <BusinessEditorEntry {...readBusinessSelection(params)}/>;
  if (typeof params.edit !== "string") notFound();
  const business = params.edit === "aveo-academy" ? localTrainingCenter() : await getOwnershipById(params.edit);
  if (!business || business.status !== "active") notFound();
  return <BusinessRevision key={business.id} business={business}/>;
}
