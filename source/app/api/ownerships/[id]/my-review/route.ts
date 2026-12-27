import { customerProxy } from "@/features/ownerships/customer-proxy";

/** Stars and review of the signed customer for a business */
async function handle(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[1-9]\d{0,9}$/.test(id)) return Response.json({ message: "Biznes nömrəsi düzgün deyil." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  return customerProxy(request, `ownerships/${id}/my-review`);
}

export { handle as GET, handle as POST, handle as DELETE };
