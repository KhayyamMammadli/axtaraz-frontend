import { proxyMy } from "@/features/payments/proxy";

/** Status of one payment of the signed customer (the page the customer came back to shows it) */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9]{10,64}$/.test(id)) return Response.json({ message: "Ödəniş tapılmadı." }, { status: 404 });
  return proxyMy(request, `my/payments/${id}`, { method: "GET", fallback: "Ödəniş məlumatı yüklənmədi." });
}
