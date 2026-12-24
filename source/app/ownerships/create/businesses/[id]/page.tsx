import { TrialWorkspace } from "@/features/ownerships/trial-workspace";

export const metadata = { title: "Biznes səhifəsi · Sınaq", robots: { index: false, follow: false } };

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  return <TrialWorkspace id={(await params).id} section={view === "edit" || view === "manage" ? view : "visit"} />;
}
