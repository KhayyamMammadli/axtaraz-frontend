import { notFound, redirect } from "next/navigation";
import { exampleQuery, readExampleSelection, type ExampleParams } from "@/features/ownerships/business-landing-selection";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";

export const metadata = { title: "AveoAcademy · Təlim mərkəzi", robots: { index: false, follow: false } };
// Resolved per request: the API is not reachable while the image is built
export const dynamic = "force-dynamic";

// AveoAcademy was a development-only profile here; it is a real business of the API now.
// Short address of the business (/ownerships/aveo-academy, the old one, redirects here): sends it to the profile.
export default async function AveoAcademyPage({ searchParams }: { searchParams: Promise<ExampleParams> }) {
  const response = await fetch(`${AXTAR_API_BASE_URL}ownerships/by-subdomain/aveoacademy`, {
    headers: { Accept: "application/json" },
    next: { revalidate: 300 },
    signal: AbortSignal.timeout(12000),
  }).catch(() => null);
  const payload = response?.ok ? await response.json().catch(() => null) : null;
  const id = payload?.data?.id ?? payload?.id;
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  const selection = readExampleSelection(await searchParams);
  redirect("/ownerships/" + id + (selection ? "?" + exampleQuery(selection) : ""));
}
