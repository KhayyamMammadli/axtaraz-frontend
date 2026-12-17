"use client";

import Link from "next/link";
import { firstGroup, isGlobalQuery, rankEntries, type SearchEntry } from "@/features/search/universal-search";
import { historyLifetime, readRecent, rememberSearch, removeRecent, visibleHistory } from "@/features/search/recent-searches";
import { ChevronRight, History, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useListingCategoryScope } from "@/features/listings/category-scope";
import { previewScope } from "@/features/search/category-preview";
import { matchingTopics, topicHref } from "@/features/search/discovery-topics";
import { categoryScopeIds, flattenCategories } from "@/features/listings/catalog-tree";
import { loadCatalog, type CatalogCategory } from "./catalog-panel-data";
import { useSearchDirectory } from "./search-directory";
import { queryIntent } from "@/features/search/category-intent";
import { listingQuery, listingScorer, searchWords, topSuggestions } from "@/features/search/search-relevance";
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
  const all = flattenCategories(catalog);
  const candidates = categoryId ? all.find(item => String(item.id) === categoryId)?.children ?? [] : all;
  if (!query) return (categoryId ? candidates : catalog).filter(item => item.title !== "Ümumi").slice(0, 6);
  const term = normalize(query);
  if (!term) return [];
  const intent = queryIntent(query, searchWords(query));
  const first = term.split(/\s+/)[0];
  return (categoryId ? flattenCategories(candidates) : candidates).filter(item => item.title !== "Ümumi" &&
    (String(item.id) === intent?.id || normalize(item.title).includes(term) || categoryTerms[item.id]?.some(alias => matchesTerm(first, alias)))).slice(0, 5);
}

// Consult the existing count endpoint only when the loaded rows cannot offer a match.
function useScopedCount(url?: string) {
  const [answer, setAnswer] = useState<{ url: string; count: number }>();
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/search/result-count?" + url.split("?")[1], {
          signal: controller.signal, cache: "no-store",
        });
        if (!response.ok) return;
        const { count } = await response.json();
        if (!controller.signal.aborted && Number.isSafeInteger(count) && count >= 0) setAnswer({ url, count });
      } catch {
        // A failed preview must not be presented as zero results.
      }
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [url]);
  return answer && answer.url === url ? answer.count : undefined;
}

type Props = {
  historyKey?: string;
  categoryTitle?: string;
  onReplay: (term: string) => void;
  id: string;
  query: string;
  categoryId?: string;
  searchHref: (title: string) => string;
  onClose: () => void;
};

function EntryLinks({ heading, rows, onClose }: { heading: string; rows: SearchEntry[]; onClose: () => void }) {
  if (!rows.length) return null;
  return <>
    <h2>{heading}</h2>
    <ul className={styles.suggestions}>{rows.map(row => <li key={row.href}>
      <Link href={row.href} onClick={onClose} prefetch={false}>
        {row.image ? <img src={row.image} alt="" width="30" height="30" className={styles.avatar}/> : <SearchMark size={13}/>}
        <span className={styles.entry}>{row.title}{row.detail && <small>{row.detail}</small>}</span>
        <ChevronRight size={15}/>
      </Link>
    </li>)}</ul>
  </>;
}

export function SearchSuggestions({ id, query, categoryId, categoryTitle, searchHref, onClose, historyKey, onReplay }: Props) {
  const [history, setHistory] = useState(() => readRecent(historyKey));
  const recent = visibleHistory(history, categoryId);
  useEffect(() => {
    if (!historyKey) return;
    const refresh = () => setHistory(readRecent(historyKey));
    const sync = (event: StorageEvent) => {
      if (!event.key || event.key === historyKey) refresh();
    };
    const oldest = history.at(-1);
    const delay = oldest ? Math.min(2_147_483_647, oldest.at + historyLifetime - Date.now()) : undefined;
    const timer = delay !== undefined ? setTimeout(refresh, Math.max(1, delay)) : undefined;
    window.addEventListener("storage", sync);
    return () => { clearTimeout(timer); window.removeEventListener("storage", sync); };
  }, [historyKey, history]);
  function forget(href?: string) {
    if (historyKey) setHistory(removeRecent(historyKey, categoryId, href));
  }
  const [loadedCatalog, setCatalog] = useState<CatalogCategory[]>([]);
  const [result, setResult] = useState<{ word: string; data: Suggestions | null }>();
  const word = query.trim();
  const { products: globalDirectory, businesses: companies, posts: articles } = useSearchDirectory();
  // The directory knows individual category names before the full tree arrives.
  // A scoped search still needs the actual hierarchy to determine descendants.
  const hasQuery = word.length > 0;
  const catalog = useMemo<CatalogCategory[]>(() => {
    if (loadedCatalog.length || categoryId || !hasQuery) return loadedCatalog;
    return Object.entries(globalDirectory?.categoryTitles ?? {}).map(([id, title]) => ({
      id: Number(id), title, count: 0, children: [],
    }));
  }, [loadedCatalog, categoryId, globalDirectory, hasQuery]);
  const preview = useListingCategoryScope()?.preview;
  const { text, type } = listingQuery(word);
  const current = new URLSearchParams(searchHref("").split("?")[1]);
  const scoped = [...current.keys()].some(key => !["title", "category", "sort"].includes(key));
  // Scoped rows have already passed the page's predicates. Never substitute global matches.
  const pageDirectory = categoryId && preview?.scope === previewScope(current) ? preview : undefined;
  const directory = scoped ? pageDirectory
    : categoryId && !globalDirectory?.complete ? pageDirectory ?? globalDirectory : globalDirectory;
  const score = useMemo(() => listingScorer(text), [text]);
  const local = useMemo(() => {
    if (word.length < 2 || !directory) return [];
    const allowed = categoryScopeIds(catalog, Number(categoryId));
    const categoryNames = new Map(flattenCategories(catalog).map(item => [item.id, item.title]));
    return directory.listings.flatMap(([id, title, slug, categoryIdValue, price, description, image, adType, mobileNumber]) => {
      if ((categoryId && !allowed.has(categoryIdValue)) || (type && type !== adType)) return [];
      const category = categoryNames.get(categoryIdValue) ?? "";
      const rank = score({ title, categoryId: categoryIdValue, mobileNumber, category, description, adType });
      if (!rank) return [];
      const badge = adType === "wanted" ? "Axtarılır" : adType === "lost" ? "İtkin" : "";
      return [{ id, title, slug, price, sample: id.startsWith("sample-"), rank, image,
        category: [badge, category].filter(Boolean).join(" · ") }];
    }).sort((a, b) => b.rank - a.rank || Number(a.sample) - Number(b.sample));
  }, [catalog, categoryId, directory, score, type, word.length]);
  const needsRemote = !categoryId && !scoped && word.length >= 2 && !(directory?.complete && local.length);
  useEffect(() => {
    let active = true;
    loadCatalog().then(items => { if (active) setCatalog(items); }).catch(() => {});
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!needsRemote) return;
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
  }, [word, needsRemote]);

  const live = needsRemote && result?.word === word ? result.data : null;
  const pending = needsRemote && result?.word !== word;
  const categories = scoped && word ? [] : [...new Map([...(live?.categories ?? []), ...matchingCategories(catalog, word, categoryId)]
    .filter(item => item.id > 0).map(item => [item.id, item])).values()].slice(0, 6);
  const links = [
    ...(live?.references ?? []).map(item => ({ title: item.title, href: searchHref(item.title) })),
    ...(scoped && word ? [] : matchingTopics(word, categoryId)).slice(0, 2).map(topic => {
      const params = new URLSearchParams(topicHref(topic).split("?")[1]);
      for (const key of ["location", "metro"]) current.getAll(key).forEach(value => params.append(key, value));
      return { title: topic[2] === "wheels" ? "Nəqliyyat › " + topic[3] : topic[3], href: `/full-search?${params}` };
    }),
    ...categories.map(item => {
      const params = new URLSearchParams({ category: String(item.id) });
      for (const key of ["location", "metro"]) current.getAll(key).forEach(value => params.append(key, value));
      return { title: item.title, href: `/full-search?${params}` };
    }),
  ];
  // The remote suggestions API has no guaranteed ad type. Never guess on an explicit intent.
  const remote = type || directory?.complete ? [] : (live?.items ?? []).map(item => ({
    ...item, rank: score(item), sample: false,
  })).filter(item => item.rank > 0);
  const provisional = pending && !local.length && !type ? (result?.data?.items ?? [])
    .map(item => ({ ...item, rank: score(item), sample: false })).filter(item => item.rank > 0) : [];
  const products = topSuggestions([...local.slice(0, 4), ...remote, ...provisional]);
  const knownCount = directory?.complete && !scoped && !categoryId && word.length >= 2 ? local.length : undefined;
  const searchUrl = searchHref(word);
  const checkCount = Boolean(categoryId && word.length >= 3 && !products.length);
  const checkedCount = useScopedCount(checkCount ? searchUrl : undefined);
  const area = [...current.getAll("location"), ...current.getAll("metro")].join(" · ");
  const global = !categoryId && isGlobalQuery(word, current);
  const businesses = useMemo(() => global ? rankEntries(companies ?? [], word, item => item, "businesses").slice(0, 3) : [], [companies, global, word]);
  const posts = useMemo(() => global ? rankEntries(articles ?? [], word, item => item, "posts").slice(0, 2) : [], [articles, global, word]);
  const first = firstGroup(word, businesses[0]?.score, posts[0]?.score, products.length > 0);
  const businessLinks = <EntryLinks heading="Bizneslər" rows={businesses.map(hit => hit.item)} onClose={onClose}/>;
  const postLinks = <EntryLinks heading="Bloqlar" rows={posts.map(hit => hit.item)} onClose={onClose}/>;
  const hasLinks = links.length > 0 || businesses.length > 0 || posts.length > 0;
  if (!word && !recent.length && !links.length && !categoryId) return null;
  const related = hasLinks && <section className={styles.card}>
      {first === "posts" && postLinks}
      {businessLinks}
      {first !== "posts" && postLinks}
      {links.length > 0 && <>
      <h2>{word ? "Təkliflər" : "Kateqoriyalar"}</h2>
      <ul className={styles.suggestions}>{links.map(link => <li key={link.href}>
        <Link href={link.href} prefetch={false} onNavigate={() => {
            rememberSearch(historyKey, link.href, categoryTitle);
            onClose();
          }}>
          <SearchMark size={13}/><span>{link.title}</span><ChevronRight size={15}/>
        </Link>
      </li>)}</ul>
      </>}
    </section>;
  const listings = products.length > 0 && <section className={styles.card}>
      <h2>Elanlar</h2>
      <ul className={styles.products}>{products.map(item => <li key={item.id}>
        <Link href={item.slug && String(item.id).startsWith("aveo-") ? "/ownerships/aveo-academy/programs/" + encodeURIComponent(item.slug) : item.slug ? `/${item.sample ? "sample-ad" : "ad"}/${encodeURIComponent(item.slug)}` : searchHref(item.title)} prefetch={false} onClick={onClose}>
          {item.image && <span className={styles.thumb}><img src={item.image} alt="" width="60" height="60"/></span>}
          <span className={styles.copy}><small>{item.sample ? "Sınaq · " : ""}{item.category}</small><strong>{item.title}</strong></span>
          {item.price != null && item.price !== "" && <span className={styles.prices}><strong>{Number.isFinite(Number(item.price)) ? money.format(Number(item.price)) : item.price} <small>₼</small></strong></span>}
        </Link>
      </li>)}</ul>
    </section>;
  return <section id={id} aria-label="Axtarış təklifləri" aria-busy={pending}
    className={`${styles.panel} ${!hasLinks || !products.length ? styles.single : ""}`}>
    {pending && <span className={styles.loading} role="status"><span className="sr-only">Təkliflər yenilənir…</span></span>}
    {area && !word && <small className={styles.area}>{area}</small>}
    {!word && recent.length > 0 && (
      <section className={styles.recent} aria-label="Son axtarışlar">
        <div>
          <h2>Son axtarışlar</h2>
          <button type="button" onMouseDown={event => event.preventDefault()} onClick={() => forget()}>Hamısını sil</button>
        </div>
        {recent.map(({ href, term, summary }) => (
          <div key={href}>
            <Link href={href} prefetch={false} title={summary || undefined} onNavigate={() => {
              rememberSearch(historyKey, href);
              onReplay(term);
              onClose();
            }}>
              <History size={16} aria-hidden="true" />
              <span>{term}{summary && <small>{summary}</small>}</span>
            </Link>
            <button type="button" aria-label={`«${term}» sorğusunu sil${summary ? " · " + summary : ""}`} onMouseDown={event => event.preventDefault()}
              onClick={() => forget(href)}><X size={16} aria-hidden="true" /></button>
          </div>
        ))}
      </section>
    )}
    {!word && !recent.length && !links.length && categoryId && <p className={styles.empty}>Bu kateqoriyada axtarış üçün açar söz yazın.</p>}
    {first === "listings" ? <>{listings}{related}</> : <>{related}{listings}</>}
    {checkedCount !== undefined && <p className={styles.empty} role="status">
      {checkedCount === 0 ? "Bu seçimlərə uyğun elan tapılmadı." : `${checkedCount} uyğun elan tapıldı.`}
    </p>}
    {word && <Link className={styles.allResults} href={searchUrl} prefetch={false} onClick={() => { rememberSearch(historyKey, searchUrl, categoryTitle); onClose(); }}>
      <span>“{word}” üzrə axtar{!businesses.length && !posts.length && knownCount !== undefined && knownCount > 0 && " · " + knownCount + " elan"}</span><ChevronRight size={17}/>
    </Link>}
  </section>;
}
