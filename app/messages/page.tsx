import type { Metadata } from "next";
import { getProductBySlug } from "@/features/listings/api";
import { MessagesPage } from "@/features/messages/messages-page";

export const metadata: Metadata = {
  title: "Mesajlar",
  robots: { index: false, follow: false },
};

type Query = { product_id?: string; product_slug?: string; meta_id?: string };

function positiveId(value?: string) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const productId = positiveId(query.product_id);
  const metaId = productId ? null : positiveId(query.meta_id);
  const detail = productId && typeof query.product_slug === "string"
    ? await getProductBySlug(query.product_slug).catch(() => null)
    : null;
  const listing = Number(detail?.listing.id) === productId ? detail?.listing : undefined;

  return (
    <MessagesPage
      key={productId ? `product-${productId}` : `chat-${metaId}`}
      initialProductId={productId}
      initialMetaId={metaId}
      recipient={listing ? {
        title: listing.title,
        price: listing.price,
        image: listing.image,
        slug: listing.slug,
        name: listing.seller?.name,
        avatar: listing.seller?.image,
        business: Boolean(listing.seller?.href.startsWith("/ownerships/")),
      } : undefined}
    />
  );
}
