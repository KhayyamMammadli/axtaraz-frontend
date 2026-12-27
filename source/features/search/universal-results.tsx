"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BookOpen, ChevronRight, Store } from "lucide-react";
import { useId, type KeyboardEvent, type ReactNode } from "react";
import { BusinessResults, BlogResults } from "@/components/hybrid-directory";
import type { Ownership } from "@/features/ownerships/api";
import { businessPublicHref } from "@/features/ownerships/business-address";
import { getPostCategory, getPostImage, type BlogPost } from "@/features/posts/api";
import styles from "./universal-results.module.css";

const sections = ["all", "listings", "businesses", "posts"] as const;
type Section = typeof sections[number];
const labels = { all: "Hamısı", listings: "Elanlar", businesses: "Bizneslər", posts: "Bloqlar" };


type Props = {
  term: string;
  listingCount?: number;
  businesses: Ownership[] | null;
  posts: BlogPost[] | null;
  first: Exclude<Section, "all">;
  children: ReactNode;
};

type Preview = { title: string; href: string; image?: string | null; category?: string | null };

function previews(businesses: Ownership[], posts: BlogPost[], first: Props["first"]) {
  const profiles = businesses.slice(0, 2).map(item => ({
    title: item.title, href: businessPublicHref(item),
    category: item.category?.title, image: item.main_image || item.main_image_full,
  }));
  const articles = posts.slice(0, 2).map(item => ({
    title: item.title, href: "/post/" + item.slug, category: getPostCategory(item), image: getPostImage(item),
  }));
  return first === "posts" ? [...articles, ...profiles] : [...profiles, ...articles];
}

function ResultLink({ item }: { item: Preview }) {
  const blog = item.href.startsWith("/post/");
  const Icon = blog ? BookOpen : Store;
  return <Link href={item.href} prefetch={false} className={styles.link}>
    <span className={styles.image}>
      <Icon size={18} aria-hidden="true" />
      {item.image && <img alt="" src={item.image} loading="lazy" onError={event => { event.currentTarget.hidden = true; }} />}
    </span>
    <span className={styles.text}>
      <strong>{item.title}</strong>
      <small>{blog ? "Bloq" : "Biznes"}{item.category && " · " + item.category}</small>
    </span>
    <ChevronRight size={16} aria-hidden="true" />
  </Link>;
}

export function UniversalResults({ term, listingCount, businesses, posts, first, children }: Props) {
  const id = useId();
  const section = useSearchParams().get("section");
  const active = sections.find(key => key === section) ?? "all";
  const counts = {
    all: listingCount !== undefined && businesses && posts ? listingCount + businesses.length + posts.length : undefined,
    listings: listingCount, businesses: businesses?.length, posts: posts?.length,
  };

  function select(key: Section, replace = false) {
    if (active === key) return;
    const url = new URL(window.location.href);
    if (key === "all") url.searchParams.delete("section");
    else url.searchParams.set("section", key);
    // These matches are already available. Switching sections needs no second search.
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = sections.length - 1;
    const next = event.key === "ArrowRight" ? (index + 1) % sections.length
      : event.key === "ArrowLeft" ? (index + last) % sections.length
      : event.key === "Home" ? 0 : event.key === "End" ? last : undefined;
    if (next === undefined) return;
    event.preventDefault();
    document.getElementById(id + sections[next])?.focus();
    select(sections[next], true);
  }

  function content() {
    if (active === "listings") return children;
    if (active === "all") {
      const links = previews(businesses ?? [], posts ?? [], first);
      return <>
        {links.length > 0 && <nav aria-label="Uyğun bizneslər və bloqlar" className={styles.links} data-first={first}>
          {links.map(item => <ResultLink item={item} key={item.href} />)}
        </nav>}
        {(listingCount !== 0 || !links.length) && children}
      </>;
    }

    const count = counts[active];
    if (count === undefined) return <p role="alert" className={styles.message}>
      {labels[active]} yüklənmədi. <button onClick={() => window.location.reload()}>Yenidən cəhd et</button>
    </p>;
    if (!count) return <p role="status" className={styles.message}>
      “{term}” üzrə {active === "posts" ? "bloq" : "biznes"} tapılmadı.
    </p>;

    return <div className={styles.cards}>
      {active === "businesses"
        ? <BusinessResults items={(businesses ?? []).map(business => ({ business }))} scope={"businesses:" + term} />
        : <BlogResults items={posts ?? []} scope={"posts:" + term} />}
    </div>;
  }

  return <>
    <div role="tablist" aria-label={term + " üzrə nəticələr"} className={styles.tabs}>
      {sections.map((key, index) => <button key={key} id={id + key} type="button" role="tab"
        aria-selected={active === key} tabIndex={active === key ? 0 : -1} aria-controls={id + "panel"}
        onClick={() => select(key)} onKeyDown={event => navigate(event, index)}>
        {labels[key]}{counts[key] !== undefined && <span>{counts[key]}</span>}
      </button>)}
    </div>
    <div id={id + "panel"} role="tabpanel" aria-labelledby={id + active} tabIndex={0}>
      {content()}
    </div>
  </>;
}
