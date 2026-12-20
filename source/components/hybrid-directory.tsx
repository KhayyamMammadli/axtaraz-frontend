"use client";

import { BusinessCard } from "@/features/home/premium-businesses-carousel";
import type { BusinessCardEntry } from "@/features/ownerships/business-cards";
import type { BlogPost } from "@/features/posts/api";
import { PostCard } from "@/features/posts/post-card";
import { useHybridList } from "./hybrid-list";

export function BusinessResults({ items, scope }: { items: BusinessCardEntry[]; scope: string }) {
  const { limit, controls } = useHybridList({ scope, available: items.length, total: items.length, noun: "biznes" });
  return <>
    <div className="business-grid directory-business-grid bcard-grid">
      {items.slice(0, limit).map(({ business, preview }) => (
        <BusinessCard key={preview?.profile ?? business.id} business={business} preview={preview} showcase />
      ))}
    </div>
    {controls}
  </>;
}

export function BlogResults({ items, scope }: { items: BlogPost[]; scope: string }) {
  const { limit, controls } = useHybridList({ scope, available: items.length, total: items.length, noun: "bloq", manualSize: 16 });
  return <>
    <div className="blog-directory">
      {items.slice(0, limit).map(post => <PostCard key={post.id} post={post} />)}
    </div>
    {controls}
  </>;
}
