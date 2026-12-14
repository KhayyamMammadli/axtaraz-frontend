import type { Metadata } from "next";
import { HomePage } from "@/features/home/home-page";

// Rendered on every request from the Redis cache (never prerendered at build: the cache is flushed on every change)
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Elanlar, bizneslər və xidmətlər",
  description: "Axtar.az-da ən son elanları, premium biznesləri və faydalı bloqları kəşf edin.",
  alternates: { canonical: "/" },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ preview?: string }> }) {
  const showNumberPreview = process.env.NODE_ENV === "development" && (await searchParams).preview === "nomre-kartlari";
  return <HomePage showNumberPreview={showNumberPreview} />;
}
