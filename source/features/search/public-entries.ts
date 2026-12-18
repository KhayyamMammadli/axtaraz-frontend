import { businessEntry, postEntry, rankEntries } from "./universal-search";
import { cache } from "react";
import { getOwnerships } from "@/features/ownerships/api";
import { withLocalBusiness } from "@/features/ownerships/local-business";
import { getReaderPosts } from "@/features/posts/api";

export const publicBusinesses = cache(async () => withLocalBusiness(await getOwnerships()).filter(item =>
  item.title?.trim() && item.status === "active" && (item.id > 0 || item.localProfile?.slug)));

export const publicPosts = cache(async () => (await getReaderPosts()).filter(post =>
  post.title?.trim() && post.slug && /^(?!\.{1,2}$)[^\s/\\?#%]{1,300}$/.test(post.slug)));

export async function universalMatches(term: string) {
  const [businesses, posts] = await Promise.all([
    publicBusinesses().then(items => rankEntries(items, term, businessEntry, "businesses")).catch(() => null),
    publicPosts().then(items => rankEntries(items, term, postEntry, "posts")).catch(() => null),
  ]);
  return { businesses, posts };
}
