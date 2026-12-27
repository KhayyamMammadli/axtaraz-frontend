import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BusinessEditorEntry } from "@/features/ownerships/business-editor";
import { BusinessRevision } from "@/features/ownerships/business-revision";
import { readBusinessSelection, type PackageParams } from "@/features/ownerships/business-landing-selection";

type Props = { searchParams: Promise<PackageParams & { edit?: string | string[] }> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return { title: (await searchParams).edit ? "Biznesi redaktə et" : "Yeni biznes yarat", robots: { index: false, follow: false } };
}

export default async function BusinessDetailsPage({ searchParams }: Props) {
  const params = await searchParams;
  if (params.edit === undefined) return <BusinessEditorEntry {...readBusinessSelection(params)}/>;
  if (typeof params.edit !== "string" || !/^[1-9]\d{0,9}$/.test(params.edit)) notFound();
  return <BusinessRevision key={params.edit} id={Number(params.edit)}/>;
}
