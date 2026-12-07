import { proxyMy } from "@/features/payments/proxy";

/** Return from the payment center (now: OK of the modal which stands for the PashaPay redirect) */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9]{10,64}$/.test(id)) return Response.json({ message: "Ödəniş tapılmadı." }, { status: 404 });
  return proxyMy(request, `my/payments/${id}/confirm`, { method: "POST", allowed: [], fallback: "Ödəniş təsdiqlənmədi. Yenidən cəhd edin." });
}
