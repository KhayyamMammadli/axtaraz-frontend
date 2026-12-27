// Optional public profile fields. Never infer verification from a paid package or from the preview.
export type ProfileTrustFields = {
  id?: number;
  reviews?: {
    id: number; ownership_id: number; verified: boolean; status: string; stars: number; text: string;
    author_name?: string; author_public?: boolean; service?: string; published_at?: string;
    business_response?: {
      ownership_id: number; review_id: number; status: string; text: string; published_at?: string;
    } | null;
  }[] | null;
  rating_summary?: { average: number; count: number; verified_only: boolean } | null;
};

type PublicReview = {
  id: number; stars: number; text: string;
  author?: string; service?: string; date?: string;
  response?: { text: string; date?: string };
};

function reviewDate(value?: string) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}(?:T.*(?:Z|[+-]\d{2}:\d{2}))?$/.test(value)) return;
  const day = new Date(value.slice(0, 10));
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== value.slice(0, 10)) return;
  const date = new Date(value);
  if (Number.isFinite(date.getTime())) return date.toLocaleDateString("az-AZ", {
    day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Baku",
  });
}

export function profileTrust({
  id, reviews, rating_summary: summary,
}: ProfileTrustFields) {
  const rating = summary?.verified_only === true && Number.isSafeInteger(summary.count) && summary.count > 0
    && Number.isFinite(summary.average) && summary.average >= 1 && summary.average <= 5
    ? { average: summary.average, count: summary.count } : null;
  const published = new Map<number, PublicReview>();
  if (id && id > 0 && Number.isSafeInteger(id) && Array.isArray(reviews)) {
    for (const review of reviews) {
      if (review?.ownership_id !== id || review.verified !== true || review.status !== "published"
        || !Number.isSafeInteger(review.id) || review.id < 1 || !Number.isInteger(review.stars)
        || review.stars < 1 || review.stars > 5 || typeof review.text !== "string" || !review.text.trim()) continue;
      const item: PublicReview = { id: review.id, text: review.text.trim(), stars: review.stars };
      if (review.author_public === true && typeof review.author_name === "string" && review.author_name.trim()) item.author = review.author_name.trim();
      if (typeof review.service === "string" && review.service.trim()) item.service = review.service.trim();
      const date = reviewDate(review.published_at);
      if (date) item.date = date;
      const reply: typeof review.business_response = review.business_response;
      if (reply?.ownership_id === id && reply.review_id === item.id && reply.status === "published"
        && typeof reply.text === "string" && reply.text.trim()) {
        item.response = { text: reply.text.trim(), date: reviewDate(reply.published_at) };
      }
      published.set(review.id, item);
    }
  }
  return { id, rating, reviews: [...published.values()] };
}
