import { getListingFieldOptions, validListingId } from "@/features/listings/edit-api";

export async function GET(_request: Request, { params }: { params: Promise<{ categoryId: string }> }) {
  const { categoryId } = await params;
  if (!validListingId(categoryId)) return Response.json({ message: "Kateqoriya düzgün deyil." }, { status: 400 });
  try {
    return Response.json({ data: await getListingFieldOptions(categoryId) });
  } catch {
    return Response.json({ message: "Kateqoriya xüsusiyyətləri yüklənmədi." }, { status: 502 });
  }
}
