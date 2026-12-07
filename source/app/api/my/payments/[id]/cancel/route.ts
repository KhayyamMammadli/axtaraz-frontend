import { proxyMy } from "@/features/payments/proxy";

/** The customer left the payment center without paying */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9]{10,64}$/.test(id)) return Response.json({ message: "Ödəniş tapılmadı." }, { status: 404 });
  return proxyMy(request, `my/payments/${id}/cancel`, { method: "POST", allowed: [], fallback: "Ödəniş ləğv edilmədi." });
}
