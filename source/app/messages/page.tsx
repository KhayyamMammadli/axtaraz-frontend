import type { Metadata } from "next";
import { getProductBySlug } from "@/features/listings/api";
import { MessagesPage } from "@/features/messages/messages-page";

export const metadata: Metadata = {
  title: "Mesajlar",
  robots: { index: false, follow: false },
};

/** view=support[&ticket={id}|new] opens the support area, view=notifications the system notifications list */
type Query = { product_id?: string; product_slug?: string; meta_id?: string; business_id?: string; view?: string; ticket?: string };

function positiveId(value?: string) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export default async function Page({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const view = query.view === "support" || query.view === "notifications" ? query.view : null;
  const ticket = view === "support" ? (query.ticket === "new" ? "new" : positiveId(query.ticket)) : null;
  const productId = view ? null : positiveId(query.product_id);
  // business_id: "Mesaj yaz" of a business page (its discussion is looked up / started on the client)
  const businessId = productId || view ? null : positiveId(query.business_id);
  const metaId = productId || businessId || view ? null : positiveId(query.meta_id);
  const detail = productId && typeof query.product_slug === "string"
    ? await getProductBySlug(query.product_slug).catch(() => null)
    : null;
  const listing = Number(detail?.listing.id) === productId ? detail?.listing : undefined;

  return (
    <MessagesPage
      key={view ? `${view}-${ticket}` : productId ? `product-${productId}` : businessId ? `business-${businessId}` : `chat-${metaId}`}
      initialProductId={productId}
      initialBusinessId={businessId}
      initialMetaId={metaId}
      initialView={view}
      initialTicket={ticket}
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
