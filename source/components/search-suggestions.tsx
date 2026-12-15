"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { matchingTopics, topicHref } from "@/features/search/discovery-topics";
import { loadCatalog, type CatalogCategory } from "./catalog-panel-data";
import { useSearchDirectory } from "./search-directory";
import { searchScore, searchWords } from "@/features/search/search-relevance";
import { SearchMark } from "./search-mark";
import styles from "./search-discovery.module.css";

type Suggestion = { id: number; title: string };
type Suggestions = {
  items: (Suggestion & { slug?: string; price: number | string | null; image: string; category: string })[];
  references: Suggestion[];
  categories: Suggestion[];
};

const normalize = (text: string) => searchWords(text).join(" ");
// Chromium may silently fall back to English separators for az-AZ.
const money = new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 });

// Suggest the category, never an invented listing or price. Only match complete model-family names.
const categoryTerms: Record<number, string[]> = {
  62: ["traktor", "tractor", "трактор", "kombayn"],
  65: ["iphone", "ayfon", "айфон", "smartfon", "смартфон", "galaxy", "redmi"],
  69: ["macbook", "laptop", "notbuk", "ноутбук"],
  57: ["avtomobil", "masin", "машина"],
  79: ["menzil", "квартира"],
};

function matchesTerm(word: string, term: string) {
  if (term === word) return true;
  if (word.length !== term.length || word.length < 5) return false;
  // One transposition in a word is common on mobile. Numbers must always be exact.
  const index = [...term].findIndex((letter, i) => letter !== word[i]);
  if (index < 0 || index === word.length - 1 || /\d/.test(word)) return false;
  return word === term.slice(0, index) + term[index + 1] + term[index] + term.slice(index + 2);
}

function matchingCategories(catalog: CatalogCategory[], query: string, categoryId?: string) {
  const all = catalog.flatMap(root => [root, ...root.children]);
  const candidates = categoryId ? all.find(item => String(item.id) === categoryId)?.children ?? [] : all;
  if (!query) return (categoryId ? candidates : catalog).filter(item => item.title !== "Ümumi").slice(0, 6);
  const term = normalize(query);
  if (!term) return [];
  const first = term.split(/\s+/)[0];
  return candidates.filter(item => item.title !== "Ümumi" &&
    (normalize(item.title).includes(term) || categoryTerms[item.id]?.some(alias => matchesTerm(first, alias)))).slice(0, 5);
}

type Props = {
  id: string;
  query: string;
  categoryId?: string;
  searchHref: (title: string) => string;
  onClose: () => void;
};

export function SearchSuggestions({ id, query, categoryId, searchHref, onClose }: Props) {
  const [catalog, setCatalog] = useState<CatalogCategory[]>([]);
  const [result, setResult] = useState<{ word: string; data: Suggestions | null }>();
  const word = query.trim();
  const directory = useSearchDirectory();
  useEffect(() => {
    let active = true;
    loadCatalog().then(items => { if (active) setCatalog(items); }).catch(() => {});
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (word.length < 2 || categoryId) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      let data: Suggestions | null = null;
      try {
        const response = await fetch(`/api/search/suggestions?${new URLSearchParams({ q: word })}`,
          { signal: controller.signal, cache: "no-store" });
        if (response.ok) data = await response.json();
      } catch {
        // Category links and the full search remain available offline.
      }
      if (!controller.signal.aborted) setResult({ word, data });
    }, 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [word, categoryId]);

  const live = !categoryId && result?.word === word ? result.data : null;
  const pending = !categoryId && word.length >= 2 && result?.word !== word;
  const categories = [...new Map([...(live?.categories ?? []), ...matchingCategories(catalog, word, categoryId)]
    .filter(item => item.id > 0).map(item => [item.id, item])).values()].slice(0, 6);
  const current = new URLSearchParams(searchHref("").split("?")[1]);
  const links = [
    ...(live?.references ?? []).map(item => ({ title: item.title, href: searchHref(item.title) })),
    ...matchingTopics(word, categoryId).map(topic => {
      const params = new URLSearchParams(topicHref(topic).split("?")[1]);
      for (const key of ["location", "metro"]) current.getAll(key).forEach(value => params.append(key, value));
      return { title: topic[3], href: `/full-search?${params}` };
    }),
    ...categories.map(item => {
      const params = new URLSearchParams({ category: String(item.id) });
      for (const key of ["location", "metro"]) current.getAll(key).forEach(value => params.append(key, value));
      return { title: item.title, href: `/full-search?${params}` };
    }),
  ];
  const scope = catalog.find(category => String(category.id) === categoryId);
  const allowed = new Set([Number(categoryId), ...(scope?.children.map(item => item.id) ?? [])]);
  const categoryNames = new Map(catalog.flatMap(root => [root, ...root.children]).map(item => [item.id, item.title]));
  const scoped = [...current.keys()].some(key => !["title", "category", "sort"].includes(key));
  const local = word.length >= 2 && !scoped ? (directory?.listings ?? []).flatMap(([id, title, slug, category, price, keywords, image]) => {
    if (categoryId && !allowed.has(category)) return [];
    const score = searchScore({ title, category: categoryNames.get(category), description: keywords }, word);
    const sample = id.startsWith("sample-");
    if (!score) return [];
    return [{ id, title, slug, price, sample, score, image, category: categoryNames.get(category) ?? "" }];
  }).sort((a, b) => b.score - a.score || Number(a.sample) - Number(b.sample)).slice(0, 4) : [];
  const remote = scoped || directory?.complete ? [] : (live?.items ?? []).filter(item =>
    directory || searchScore(item, word) > 0);
  const products = [...local.filter(item => !item.sample), ...remote, ...local.filter(item => item.sample)].slice(0, 4);
  const businesses = word.length >= 2 && !categoryId && !scoped ? directory?.businesses.filter(([, title]) =>
    searchScore({ title }, word) > 0).slice(0, 3) ?? [] : [];
  const hasLinks = links.length > 0 || businesses.length > 0;
  if (!word && !links.length && !categoryId) return null;
  return <section id={id} aria-label="Axtarış təklifləri" aria-busy={pending}
    className={`${styles.panel} ${!hasLinks || !products.length ? styles.single : ""}`}>
    {!word && !links.length && categoryId && <p className={styles.empty}>Bu kateqoriyada axtarış üçün açar söz yazın.</p>}
    {hasLinks && <section className={styles.card}>
      {businesses.length > 0 && <>
        <h2>Bizneslər</h2>
        <ul className={styles.suggestions}>{businesses.map(([id, title]) => <li key={id}>
          <Link href={`/ownerships/${id}`} onClick={onClose} prefetch={false}>
            <SearchMark size={18}/><span>{title}</span><ChevronRight size={15}/>
          </Link>
        </li>)}</ul>
      </>}
      {links.length > 0 && <>
      <h2>{word ? "Təkliflər" : "Kateqoriyalar"}</h2>
      <ul className={styles.suggestions}>{links.map(link => <li key={link.href}>
        <Link href={link.href} prefetch={false} onClick={onClose}>
          <SearchMark size={18}/><span>{link.title}</span><ChevronRight size={15}/>
        </Link>
      </li>)}</ul>
      </>}
    </section>}
    {products.length > 0 && <section className={styles.card}>
      <h2>Elanlar</h2>
      <ul className={styles.products}>{products.map(item => <li key={item.id}>
        <Link href={item.slug ? `/${"sample" in item && item.sample ? "sample-ad" : "ad"}/${encodeURIComponent(item.slug)}` : searchHref(item.title)} prefetch={false} onClick={onClose}>
          {item.image && <span className={styles.thumb}><img src={item.image} alt="" width="60" height="60"/></span>}
          <span className={styles.copy}><small>{"sample" in item && item.sample ? "Sınaq · " : ""}{item.category}</small><strong>{item.title}</strong></span>
          {item.price != null && item.price !== "" && <span className={styles.prices}><strong>{Number.isFinite(Number(item.price)) ? money.format(Number(item.price)) : item.price} <small>₼</small></strong></span>}
        </Link>
      </li>)}</ul>
    </section>}
    {word && <Link className={styles.allResults} href={searchHref(word)} prefetch={false} onClick={onClose}>
      <span>“{word}” üzrə axtar</span><ChevronRight size={17}/>
    </Link>}
  </section>;
}
