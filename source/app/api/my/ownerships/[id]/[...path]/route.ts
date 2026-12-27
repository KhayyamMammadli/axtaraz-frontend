import { customerProxy } from "@/features/ownerships/customer-proxy";

type Context = { params: Promise<{ id: string; path: string[] }> };

/** What the owner pages use: sections and settings of the page, reviews with replies, clicks and ad links */
const routes: Record<string, RegExp> = {
  GET: /^(page|reviews|clicks)$/,
  PUT: /^(page\/[a-z]{3,20}|reviews\/[1-9]\d{0,17}\/reply|ad-links\/[1-9]\d{0,17})$/,
  POST: /^ad-links$/,
  DELETE: /^ad-links\/[1-9]\d{0,17}$/,
};

async function handle(request: Request, { params }: Context) {
  const { id, path } = await params;
  const target = path.join("/");
  if (!/^[1-9]\d{0,9}$/.test(id) || !routes[request.method]?.test(target)) {
    return Response.json({ message: "Tapılmadı." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const query = new URL(request.url).searchParams;
  const allowed = new URLSearchParams(["page", "days"].flatMap(key => {
    const value = query.get(key);
    return value && /^[1-9]\d{0,5}$/.test(value) ? [[key, value]] : [];
  }));
  return customerProxy(request, `my/ownerships/${id}/${target}${allowed.size ? "?" + allowed : ""}`);
}

export { handle as GET, handle as PUT, handle as POST, handle as DELETE };
