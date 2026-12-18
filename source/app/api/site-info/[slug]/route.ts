import { getSitePage } from "@/features/pages/api";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug !== "haqqimizda" && slug !== "qaydalar") {
    return new Response(null, { status: 404 });
  }

  const page = await getSitePage(slug);
  if (!page || !Array.isArray(page.layers) || !page.layers.length) {
    return new Response(null, { status: 502 });
  }

  const [heading, ...body] = page.layers;
  const repeatsTitle = heading.type === "header" && heading.content.text === page.title;

  return Response.json({ layers: repeatsTitle ? body : page.layers });
}
