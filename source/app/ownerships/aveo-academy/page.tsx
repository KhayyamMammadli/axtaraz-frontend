import { notFound, redirect } from "next/navigation";
import { BusinessProfile } from "@/features/ownerships/business-profile";
import { localTrainingCenter } from "@/features/ownerships/local-business";
import { trainingInventory } from "@/features/ownerships/training-inventory";

export const metadata = { title: "AveoAcademy · Təlim mərkəzi", robots: { index: false, follow: false } };

export default async function LocalCenterPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; preview?: string }> }) {
  const center = localTrainingCenter();
  if (!center) notFound();
  const params = await searchParams;
  if (params.preview === "edit") redirect("/ownerships/create/details?edit=aveo-academy");
  if (params.preview === "mobile") {
    return <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "#f3f4f6", display: "grid", placeItems: "center" }}>
      <iframe title="AveoAcademy · Mobil redaktə" src="/ownerships/create/details?edit=aveo-academy"
        style={{ width: "min(390px, 100vw)", height: "min(844px, 100dvh)", border: 0, background: "white", boxShadow: "0 12px 60px #12141e14" }}/>
    </div>;
  }
  const query = typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  const page = Number(params.page);
  const offers = trainingInventory(query, Number.isSafeInteger(page) && page > 0 ? page : 1);
  return <BusinessProfile ownerPreview={params.preview === "owner"} business={center} offers={offers} query={query} page={offers.page} categories={[]} posts={[]} preview={false}/>;
}
