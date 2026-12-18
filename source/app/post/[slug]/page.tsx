import { plainArticle } from "@/features/posts/article-images";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPostAuthor, getPostBySlug, getPostImage, getReaderPosts } from "@/features/posts/api";

import { publicInventory } from "@/features/search/public-search";
import { resolvePostLinks } from "@/features/posts/related-listings";
import { relatedPosts } from "@/features/posts/post-utils";
import { PostDetail } from "@/features/posts/post-detail";

type Props = { params: Promise<{ slug: string }> };
export const revalidate = 60;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Blog tapılmadı" };

  const image = getPostImage(post);
  return {
    title: post.title,
    description: post.short_description || plainArticle(post.description) || undefined,
    alternates: { canonical: `/post/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.short_description || plainArticle(post.description) || undefined,
      ...(image ? { images: [image] } : {}),
      publishedTime: post.created_at,
    },
  };
}

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const [article, posts] = await Promise.all([getPostBySlug(slug), getReaderPosts().catch(() => [])]);
  if (!article) notFound();
  const visible = [article, ...relatedPosts(article, posts)];
  const [post, ...similar] = visible.some(item => item.related_products?.length)
    ? resolvePostLinks(visible, await publicInventory()) : visible;

  const image = getPostImage(post);
  const author = getPostAuthor(post);
  const summary = post.short_description || plainArticle(post.description);
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: summary,
    ...(image ? { image } : {}),
    ...(post.created_at ? { datePublished: post.created_at } : {}),
    ...(author ? { author: { "@type": post.ownership?.title ? "Organization" : "Person", name: author } } : {}),
    mainEntityOfPage: `https://axtar.az/post/${post.slug}`,
  };


  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}/>
    <PostDetail post={post} similar={similar}/>
  </>;
}
