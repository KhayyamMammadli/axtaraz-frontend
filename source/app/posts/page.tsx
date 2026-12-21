import { publicInventory } from "@/features/search/public-search";
import { resolvePostLinks } from "@/features/posts/related-listings";
import type { Metadata } from "next";
import Link from "next/link";
import { getReaderPosts } from "@/features/posts/api";
import { postDirectoryHref } from "@/features/posts/post-filter-url";
import { postDirectory, type PostQuery } from "@/features/posts/filter-config";
import { BlogResults } from "@/components/hybrid-directory";
import { PostDirectoryFilters } from "@/features/posts/post-directory-filters";

export const revalidate = 60;
export const metadata: Metadata = { title: "Bloqlar", description: "Axtar.az bloqları", alternates: { canonical: "/posts" } };

export default async function PostsPage({ searchParams }: { searchParams: Promise<PostQuery> }) {
  const [all, params] = await Promise.all([getReaderPosts().catch(() => null), searchParams]);
  if (!all) {
    const retry = new URLSearchParams();
    for (const [name, value] of Object.entries(params)) {
      for (const item of Array.isArray(value) ? value : [value]) if (item) retry.append(name, item);
    }
    return <p className="page-shell" role="alert">Bloqlar yüklənmədi. <a href={"/posts?" + retry}>Yenidən cəhd et</a></p>;
  }
  const { results, config, selected, title, facets } = postDirectory(all, params);
  const cards = results.some(item => item.related_products?.length)
    ? resolvePostLinks(results, await publicInventory()) : results;
  const base = postDirectoryHref(title, selected);
  return <div className="page-shell directory-page posts-directory">
    {all.length > 0 && <PostDirectoryFilters
      config={config} selected={selected} title={title} facets={facets} count={results.length}
    />}
    <div className="directory-summary" role="status">
      <span>Bloqlar{title ? " · “" + title + "”" : ""} · {results.length} nəticə</span>
      <Link prefetch={false} href="/posts/create">Bloq yaz</Link>
      {Object.keys(selected).length > 0 && <Link prefetch={false} href={postDirectoryHref(title, {})}>Filtrləri sil</Link>}
      {title && <Link prefetch={false} href={postDirectoryHref("", selected)}>Mətni sil</Link>}
    </div>
    <BlogResults items={cards} scope={base} />
      {!results.length && <p role="status">{all.length
        ? <>Uyğun bloq tapılmadı. <Link prefetch={false} href="/posts">Bütün bloqlara bax</Link></>
        : "Hazırda göstəriləcək bloq yoxdur."}</p>}
  </div>;
}
