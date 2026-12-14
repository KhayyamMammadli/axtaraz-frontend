"use client";
import { loginLinkClick } from "@/features/auth/login-modal-store";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Form from "next/form";
import Link from "next/link";
import { ImageSearch } from "@/features/image-search/image-search";
import { useUnreadCount } from "@/features/messages/use-unread-count";
import { Heart, LayoutGrid, Menu, MessageCircle, Search, X, Flag, FileText, List, Store, BookOpen, Phone, Mail, MapPin, ChevronRight, ArrowLeft, Home, UserRound } from "lucide-react";
import { AccountMenu } from "./account-menu";
import { CatalogPanel } from "./catalog-panel";
import { CreateMenu } from "./create-menu";
import { RegionPicker } from "./region-picker";
import { useFavorites } from "@/features/favorites/favorites-store";
import { useSession } from "@/features/auth/session";
import { useListingCategoryScope, type CategoryBack } from "@/features/listings/category-scope";
import { filtersToQuery, parseFilters, searchParamsRecord } from "@/features/search/filter-url";
import styles from "./search-discovery.module.css";
type Scope = "all" | "posts" | "ownerships";
type SearchCategory = { id: string; title?: string; back?: CategoryBack };
type SearchResultsNavigation = { title: string; back: CategoryBack };
const scopeInfo: Record<Scope, { label: string; action: string; aria: string }> = {
  all: { label: "Elanlar", action: "/full-search", aria: "Elan axtar" },
  posts: { label: "Blog", action: "/posts", aria: "Blog axtar" },
  ownerships: { label: "Biznes", action: "/ownerships", aria: "Biznes axtar" },
};
const scopeFromPath = (path: string): Scope => path.startsWith("/posts") ? "posts" : path.startsWith("/ownerships") ? "ownerships" : "all";
const searchMarkSrc = "/img/axtar-search-mark.svg";
const headerScrollStart = 12;
const headerScrollTravel = 64;
const filterDirectoryPath = /^\/(?:full-search|posts|ownerships)\/?$/;
const listingSearchPath = /^\/full-search\/?$/;
function SearchForm({ query, setQuery, region, setRegion, metros, setMetros, category, resultNavigation, listingFilters, clearCategory, scope, setScope, compact = false, onMobileSearchOpen }: {
  category?: SearchCategory;
  resultNavigation?: SearchResultsNavigation;
  listingFilters: string;
  clearCategory: () => void;
  scope: Scope;
  setScope: (value: Scope) => void;
  query: string;
  setQuery: (value: string) => void;
  region: string[];
  setRegion: (value: string[]) => void;
  metros: string[];
  setMetros: (value: string[]) => void;
  compact?: boolean;
  onMobileSearchOpen?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [scopeMenu, setScopeMenu] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const root = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  const scoped = scope !== "all";
  const pageScope = scopeFromPath(pathname);
  const hasQuery = query.length > 0;
  const searchCategory = !scoped && listingSearchPath.test(pathname) ? category : undefined;
  const resultBack = compact && listingSearchPath.test(pathname) ? resultNavigation?.back : undefined;
  const compactCategoryScope = compact && Boolean(searchCategory?.back);
  const wideSearch = expanded || compactCategoryScope;
  const scopedWithoutText = Boolean(searchCategory?.title && !hasQuery);
  const showClear = hasQuery || Boolean(searchCategory);
  const retainedFilters = !scoped && listingSearchPath.test(pathname) ? [...new URLSearchParams(listingFilters)] : [];
  const categoryPrompt = searchCategory?.title && `${searchCategory.title} üzrə axtar`;

  const closeSearch = useCallback(() => {
    setOpen(false);
    setScopeMenu(false);
    setExpanded(false);
    if (compact && window.matchMedia("(max-width: 640px)").matches) input.current?.blur();
  }, [compact]);

  function dismissSearch() {
    if (resultBack && resultNavigation) setQuery(resultNavigation.title);
    closeSearch();
  }

  function openSearch() {
    setOpen(true);
    if (!expanded && compact && window.matchMedia("(max-width: 640px)").matches) {
      setExpanded(true);
      onMobileSearchOpen?.();
    }
  }

  useEffect(closeSearch, [pathname, searchCategory?.id, closeSearch]);
  // Real suggestions (api /search/suggestions through /api/search/suggestions): typo tolerant, logged as site-suggest
  type LiveSuggestions = { items: { id: number; slug: string; title: string; highlight: string; price: number | string | null; image: string; category: string }[]; references: { title: string; highlight: string }[]; categories: { title: string; highlight: string }[] };
  const [live, setLive] = useState<LiveSuggestions | null>(null);

  function clearQuery() {
    setQuery("");
    setLive(null);
    input.current?.focus();
    openSearch();
  }

  useEffect(() => {
    const word = query.trim();
    if (word.length < 2) { setLive(null); return; }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search/suggestions?${new URLSearchParams({ q: word })}`, { signal: controller.signal, cache: "no-store" })
        .then(response => response.ok ? response.json() : null)
        .then(data => {
          if (!controller.signal.aborted) setLive(data && Array.isArray(data.items) ? data : null);
        })
        .catch(() => {});
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query]);
  useEffect(() => {
    if (!open && !scopeMenu && !expanded) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) closeSearch();
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, scopeMenu, expanded, closeSearch]);
  const searchHref = (title: string) => {
    const params = new URLSearchParams({ title });
    if (scoped) return `${scopeInfo[scope].action}?${params}`;
    retainedFilters.forEach(([key, value]) => params.append(key, value));
    region.forEach(value => params.append("location", value));
    metros.forEach(value => params.append("metro", value));
    return `/full-search?${params}`;
  };
  const suggestions = ["Maşın aksesuarları", "Kişi geyimləri", "Kompüter aksesuarları", "Maus"];
  const categories = ["Qadın saatları", "Kişi ayaqqabıları", "Qış geyimləri və aksesuarları"];
  const products = [
    { title: "Paltaryuyan maşın Bosch...", category: "Paltaryuyan maşınlar", query: "Paltaryuyan maşınlar", price: "1099", oldPrice: "", image: 1 },
    { title: "Televizor LG UHD AI...", category: "Elektronika", query: "Televizor", price: "799.99", oldPrice: "1149.99", image: 2 },
    { title: "Soyuducu LG GN...", category: "Məişət texnikası", query: "Soyuducu", price: "1199", oldPrice: "1459.99", image: 3 },
  ];
  const matches = (text: string) => text.toLocaleLowerCase("az").includes(query.trim().toLocaleLowerCase("az"));
  const visibleProducts = live
    ? live.items.map(item => ({ title: item.title, category: item.category, query: item.title, price: item.price == null ? "" : String(item.price), oldPrice: "", image: item.image, key: String(item.id) }))
    : products.filter(product => matches(`${product.title} ${product.category}`)).map(product => ({ ...product, image: `/img/product/product-${product.image}.jpg`, key: String(product.image) }));
  // Live lists come from Meilisearch (typos, synonyms): they are shown as they are, only the mock lists are filtered by text
  const groups = [
    { title: "Tez-tez axtarılanlar", items: live ? live.references.map(reference => reference.title) : suggestions.filter(matches) },
    { title: "Kateqoriyalar", items: live ? (live.categories ?? []).map(category => category.title) : categories.filter(matches) },
  ];
  return <Form ref={root} action={scopeInfo[scope].action} prefetch={false} className={`${compact ? "main-search compact-search" : "main-search"} ${styles.search} ${open ? styles.active : ""}${wideSearch ? " is-search-expanded" : ""}${resultBack ? ` ${styles.mobileResult}` : ""}${compactCategoryScope ? ` ${styles.mobileCategory}` : ""}${showClear ? ` ${styles.typing}` : ""}${scopedWithoutText ? ` ${styles.scopeOnly}` : ""}`}
    onSubmit={closeSearch}
    onKeyDown={event => {
      if (event.key === "Escape" && (open || expanded)) {
        event.stopPropagation();
        if (expanded) dismissSearch();
        else closeSearch();
      }
    }}
    onBlur={event => {
      if (event.currentTarget.contains(event.relatedTarget)) return;
      if (!expanded) setOpen(false);
      // Mobile Safari can blur the field with no next focus target before a link is tapped.
      else if (event.relatedTarget) closeSearch();
    }}>
    <img className={styles.fieldMark} src={searchMarkSrc} alt="" width="18" height="18" />
    {expanded ? <button type="button" className={styles.back} onClick={dismissSearch} aria-label="Axtarışı bağla">
      <ArrowLeft size={20} aria-hidden="true"/>
    </button> : resultBack && <Link href={resultBack.href} prefetch={false} className={styles.back}
      onNavigate={closeSearch} aria-label={resultBack.label}>
      <ArrowLeft size={20} aria-hidden="true"/>
    </Link>}
    <input ref={input} name="title" value={query} onFocus={openSearch} onClick={openSearch} onChange={e=>{setQuery(e.target.value);openSearch();}} placeholder={categoryPrompt || "Axtar..."} aria-label={categoryPrompt || scopeInfo[scope].aria} autoComplete="off" enterKeyHint="search" aria-expanded={open} aria-controls={compact ? "compact-search-discovery" : "search-discovery"}/>
    {hasQuery && searchCategory?.title && <span className={styles.categoryScope} title={categoryPrompt}>
      <span>{searchCategory.title}</span>
      <button type="button" className={styles.scopeClose} aria-label={`${searchCategory.title} kateqoriyasını sil`}
        onPointerDown={event => event.preventDefault()} onClick={clearCategory}><X size={13} aria-hidden="true"/></button>
    </span>}
    {(scoped || pageScope !== "all") && <div className={styles.scopeWrap}>
      {scoped ? <span className={styles.scope}>
        <button type="button" className={styles.scopeLabel} aria-haspopup="menu" aria-expanded={scopeMenu} onClick={()=>{setScopeMenu(!scopeMenu);setOpen(false);}}>{scopeInfo[scope].label}</button>
        <button type="button" className={styles.scopeClose} aria-label={`${scopeInfo[scope].label} üzrə axtarışı ləğv et, hər yerdə axtar`} onClick={()=>{setScope("all");setScopeMenu(false);}}><X size={13}/></button>
      </span> : <button type="button" className={`${styles.scope} ${styles.scopeLabel}`} aria-haspopup="menu" aria-expanded={scopeMenu} onClick={()=>{setScopeMenu(!scopeMenu);setOpen(false);}}>Hər yerdə</button>}
      {scopeMenu && <ul className={styles.scopeMenu} role="menu">{(["all", "posts", "ownerships"] as Scope[]).map(item => <li key={item} role="none"><button type="button" role="menuitemradio" aria-checked={item === scope} className={item === scope ? styles.scopeActive : ""} onClick={()=>{setScope(item);setScopeMenu(false);}}>{item === "all" ? "Hər yerdə (elanlar)" : scopeInfo[item].label}</button></li>)}</ul>}
    </div>}
    <ImageSearch triggerClassName={styles.imageTrigger} onOpen={() => setOpen(false)}/>
    <div className={styles.region} onFocusCapture={()=>setOpen(false)} onPointerDown={()=>setOpen(false)}><RegionPicker value={region} onChange={setRegion} metros={metros} onMetrosChange={setMetros}/></div>
    {showClear && <button
      type="button"
      className={styles.clear}
      aria-label={hasQuery ? "Mətni təmizlə" : "Kateqoriya seçimini sil"}
      onPointerDown={event => event.preventDefault()}
      onClick={hasQuery ? clearQuery : clearCategory}
    ><X size={19} aria-hidden="true"/></button>}
    {retainedFilters.map(([key, value], index) => <input type="hidden" key={`${key}-${index}`} name={key} value={value}/>)}
    {!scoped && metros.map(value => <input type="hidden" name="metro" value={value} key={value}/>)}
    {!scoped && region.map(value => <input type="hidden" name="location" value={value} key={value}/>)}
    <button type="submit" className={`search-submit ${styles.submit}`} aria-label="Axtar">
      <Search size={18} className={styles.submitMagnifier} aria-hidden="true" />
      <img className={styles.submitMark} src={searchMarkSrc} alt="" width="24" height="24" />
    </button>
    {open && !scoped && <section id={compact ? "compact-search-discovery" : "search-discovery"} className={styles.panel} aria-label="Axtarış təklifləri">
      <div className={styles.column}>{groups.map(group => <section className={styles.card} key={group.title}>
        <h2>{group.title}</h2><ul className={styles.suggestions}>{group.items.map(item => <li key={item}><Link href={searchHref(item)} onClick={closeSearch}><img src="/img/search-line.svg" alt="" width="21" height="21"/><span>{item}</span><ChevronRight size={15}/></Link></li>)}</ul>
        {!group.items.length && <p className={styles.empty}>Uyğun təklif tapılmadı</p>}
      </section>)}</div>
      <div className={styles.column}><section className={styles.card}><h2>Məhsullar</h2><ul className={styles.products}>{visibleProducts.map(product => <li key={product.key}><Link href={searchHref(product.query)} onClick={closeSearch}>
        <span className={styles.thumb}><img src={product.image} alt="" width="72" height="72"/></span>
        <span className={styles.copy}><small>{product.category}</small><strong>{product.title}</strong></span>
        <span className={styles.prices}>{product.oldPrice && <del>{product.oldPrice} AZN</del>}<strong>{product.price} <small>AZN</small></strong></span>
      </Link></li>)}</ul>{!visibleProducts.length && <p className={styles.empty}>Uyğun məhsul tapılmadı</p>}</section>
      <Link href={searchHref("Məişət texnikası")} className={styles.banner} onClick={closeSearch} aria-label="Məişət texnikasına bax"><img src="/img/banner/household.webp" alt="Məişət texnikası"/></Link>
      </div>
      {query.trim() && <Link className={styles.allResults} href={searchHref(query)} onClick={closeSearch}>“{query}” üçün bütün elanlara bax <ChevronRight size={17}/></Link>}
    </section>}
  </Form>;
}
const sectionLinks = [
  { label: "Elanlar", href: "/full-search", match: /^\/(?:$|(?:full-search|photo-search|ad)(?:\/|$))/, icon: List },
  { label: "Bizneslər", href: "/ownerships", match: /^\/ownerships(?:\/|$)/, icon: Store },
  { label: "Bloqlar", href: "/posts", match: /^\/posts?(?:\/|$)/, icon: BookOpen },
];

const infoLinks = [
  { label: "Haqqımızda", href: "/page/haqqimizda", icon: Flag },
  { label: "Qaydalar", href: "/page/qaydalar", icon: FileText },
];

const socialLinks = [
  { name: "Facebook", href: "https://www.facebook.com/axtar.az/" },
  { name: "Instagram", href: "https://www.instagram.com/axtar.az/" },
  { name: "LinkedIn", href: "https://www.linkedin.com/company/axtar-az/", image: "Linkedin" },
  { name: "WhatsApp", href: "https://wa.me/994500000000" },
];

function SectionNavigation({ inMenu = false, onNavigate }: { inMenu?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className={inMenu ? "info-section-nav" : "main-nav"} aria-label="Əsas keçidlər">
      {sectionLinks.map(({ label, href, match, icon: Icon }) => (
        <Link key={href} href={href} onClick={onNavigate}
          aria-current={pathname === href ? "page" : match.test(pathname) ? "location" : undefined}>
          {inMenu && <Icon size={19} strokeWidth={1.75} aria-hidden="true" />}
          {label}
        </Link>
      ))}
    </nav>
  );
}

function InfoMenu({ close }: { close: () => void }) {
  const pathname = usePathname();
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    panel.current?.querySelector<HTMLAnchorElement>(".info-section-nav a")?.focus({ preventScroll: true });
  }, []);

  return (
    <section ref={panel} id="site-info-menu" className="site-info-menu" aria-label="Sayt menyusu">
      <div className="info-menu-inner">
        <SectionNavigation inMenu onNavigate={close} />
        <div className="info-menu-columns">
          <nav className="info-menu-links" aria-label="Məlumat">
            {infoLinks.map(({ label, href, icon: Icon }) => (
              <Link key={href} href={href} onClick={close} aria-current={pathname === href ? "page" : undefined}>
                <span className="info-menu-icon"><Icon size={18} aria-hidden="true" /></span>
                {label}
                <ChevronRight size={16} aria-hidden="true" />
              </Link>
            ))}
          </nav>
          <address className="info-contacts">
            <Link className="info-contact-page" href="/page/elaqe" onClick={close}
              aria-current={pathname === "/page/elaqe" ? "page" : undefined}>
              Əlaqə
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
            <a href="mailto:support@axtar.az">
              <span className="info-menu-icon"><Mail size={18} aria-hidden="true" /></span>
              <span><small>E-poçt</small><strong>support@axtar.az</strong></span>
            </a>
            <a href="tel:+994500000000">
              <span className="info-menu-icon"><Phone size={18} aria-hidden="true" /></span>
              <span><small>Telefon</small><strong>+99450 000 00 00</strong></span>
            </a>
            <div>
              <span className="info-menu-icon"><MapPin size={18} aria-hidden="true" /></span>
              <span><small>Ünvan</small><strong>Bəşir Abbasquluzadə 46/2</strong></span>
            </div>
          </address>
          <div className="info-menu-footer">
            <nav className="info-socials" aria-label="Sosial şəbəkələr">
              {socialLinks.map(({ name, href, image }) => (
                <a key={name} href={href} target="_blank" rel="noreferrer" aria-label={name}>
                  <img src={`/img/${image ?? name}.svg`} alt="" width="19" height="19" />
                </a>
              ))}
            </nav>
            <span className="info-country"><span aria-hidden="true">🇦🇿</span> Azərbaycan</span>
          </div>
        </div>
      </div>
    </section>
  );
}
function searchResultsBack(params: URLSearchParams, title: string, category?: SearchCategory): CategoryBack {
  let query: string;
  let label: string;

  if (title.trim()) {
    params.delete("title");
    query = params.toString();
    label = category ? "Kateqoriya nəticələrinə qayıt" : "Bütün elanlara qayıt";
  } else if (params.has("photo")) {
    params.delete("photo");
    params.delete("match");
    query = params.toString();
    label = "Şəkilsiz nəticələrə qayıt";
  } else if (category?.back) {
    return category.back;
  } else if (category) {
    const { priceFrom, priceTo, sellerType, sortBy } = parseFilters(searchParamsRecord(params));
    query = filtersToQuery(params, { priceFrom, priceTo, sellerType, sortBy });
    label = "Bütün elanlara qayıt";
  } else {
    return { href: "/", label: "Ana səhifəyə qayıt" };
  }

  return { href: query ? `/full-search?${query}` : "/full-search", label };
}

/** Restore the applied search in the header after navigation or a reload. */
function SearchUrlSync({ setQuery, setRegion, setMetros, setCategory, setListingFilters, setResultNavigation }: {
  setQuery: (query: string) => void;
  setRegion: (locations: string[]) => void;
  setMetros: (stations: string[]) => void;
  setCategory: (category: SearchCategory | undefined) => void;
  setListingFilters: (query: string) => void;
  setResultNavigation: (navigation: SearchResultsNavigation | undefined) => void;
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  const categoryScope = useListingCategoryScope();
  const title = (params.get("title") ?? "").replace(/[\u0000-\u001f\u007f]/g, "").slice(0, 255);
  const listingSearch = listingSearchPath.test(pathname);
  const activeCategory = listingSearch ? params.get("category") : null;
  useEffect(() => {
    if (pathname === "/") setQuery("");
    else if (filterDirectoryPath.test(pathname)) setQuery(title);
  }, [pathname, title, setQuery]);
  useEffect(() => {
    if (listingSearchPath.test(pathname)) {
      setRegion(params.getAll("location").filter(Boolean));
      setMetros(params.getAll("metro").filter(Boolean));
      setListingFilters(filtersToQuery(new URLSearchParams(), parseFilters(searchParamsRecord(new URLSearchParams(params.toString())))));
    } else {
      setListingFilters("");
    }
  }, [pathname, params, setRegion, setMetros, setListingFilters]);
  useEffect(() => {
    const resolvedScope = String(categoryScope?.id) === activeCategory ? categoryScope : null;
    const category = activeCategory && /^\d+$/.test(activeCategory)
      ? { id: activeCategory, title: resolvedScope?.title, back: resolvedScope?.back }
      : undefined;
    setCategory(category);
    setResultNavigation(listingSearch ? { title, back: searchResultsBack(new URLSearchParams(params.toString()), title, category) } : undefined);
  }, [activeCategory, categoryScope, listingSearch, params, title, setCategory, setResultNavigation]);

  return null;
}
export function SiteHeader(){
  const pathname=usePathname();
  const router=useRouter();
  const { customer, loading: sessionLoading, error: sessionError } = useSession();
  const loggedIn = !!customer;
  const unreadCount = useUnreadCount();
  const { ids: favorites } = useFavorites();
  const favoriteCount = favorites.products.length + favorites.ownerships.length + favorites.posts.length;
  const[query,setQuery]=useState(""),[region,setRegion]=useState<string[]>([]),[catalogOpen,setCatalogOpen]=useState(false),[mobileMenu,setMobileMenu]=useState(false),[compact,setCompact]=useState(false);
  const [metros,setMetros]=useState<string[]>([]);
  const [category,setCategory]=useState<SearchCategory>();
  const [resultNavigation,setResultNavigation]=useState<SearchResultsNavigation>();
  const [listingFilters,setListingFilters]=useState("");
  const [scope,setScope]=useState<Scope>(scopeFromPath(pathname));
  useEffect(()=>{ setScope(scopeFromPath(pathname)); },[pathname]);
  const [navigationHidden, setNavigationHidden] = useState(false);
  const [desktopScrollLinked, setDesktopScrollLinked] = useState(false);
  const isAuthRoute = pathname === "/login" || pathname === "/register" || pathname === "/forgot-password" || pathname === "/verify-otp";
  const isMessagesRoute = pathname.startsWith("/messages");
  const hasStickyFilters = filterDirectoryPath.test(pathname);
  const hasScrollLinkedHeader = !isAuthRoute && !isMessagesRoute && pathname !== "/ad/create" && pathname !== "/posts/create" && !pathname.startsWith("/ownerships/");
  const compactRef=useRef(false);
  const headerRef=useRef<HTMLElement>(null);
  const CatalogIcon = catalogOpen ? X : LayoutGrid;
  const catalogLabel = catalogOpen ? "Kataloqu bağla" : "Kataloq";
  function clearCategory() {
    const current = new URLSearchParams(window.location.search);
    const { priceFrom, priceTo, sellerType, sortBy } = parseFilters(searchParamsRecord(current));
    const remaining = { priceFrom, priceTo, sellerType, sortBy };
    const title = query.trim();
    if (title) current.set("title", title);
    else current.delete("title");
    const next = filtersToQuery(current, remaining);
    setCategory(undefined);
    setListingFilters(filtersToQuery(new URLSearchParams(), remaining));
    router.push(next ? `/full-search?${next}` : "/full-search", { scroll: false });
  }
  function toggleCatalog() {
    setMobileMenu(false);
    setCatalogOpen(open => !open);
  }
  function navigateFromCatalog() {
    setCatalogOpen(false);
  }
  function openMobileSearch() {
    setCatalogOpen(false);
    setMobileMenu(false);
    setNavigationHidden(false);
  }
  useEffect(() => {
    if (!catalogOpen && !mobileMenu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) { setCatalogOpen(false); setMobileMenu(false); }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (mobileMenu && headerRef.current?.querySelector("#site-info-menu")?.contains(document.activeElement)) {
        const menuToggle = window.matchMedia("(max-width: 640px)").matches ? ".compact-menu-toggle" : ".menu-toggle";
        headerRef.current.querySelector<HTMLButtonElement>(menuToggle)?.focus({ preventScroll: true });
      }
      setCatalogOpen(false);
      setMobileMenu(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [catalogOpen, mobileMenu]);
  useEffect(() => { setCatalogOpen(false); setMobileMenu(false); }, [pathname]);
  useEffect(() => {
    setNavigationHidden(false);
    let previousY = window.scrollY;
    let distance = 0;
    const onScroll = () => {
      // Clamp rubber-band scrolling so reaching either edge does not reverse direction.
      const y = Math.max(0, Math.min(window.scrollY, document.documentElement.scrollHeight - window.innerHeight));
      const delta = y - previousY;
      previousY = y;
      const editingSearch = headerRef.current?.contains(document.activeElement) && document.activeElement?.matches("input, textarea, select");
      if (!window.matchMedia("(max-width: 640px)").matches || y < 64 || catalogOpen || mobileMenu || editingSearch) {
        distance = 0;
        setNavigationHidden(false);
        return;
      }
      distance = Math.sign(delta) === Math.sign(distance) ? distance + delta : delta;
      if (distance > 10) setNavigationHidden(true);
      else if (distance < -10) setNavigationHidden(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname, catalogOpen, mobileMenu]);
  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 641px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const rootStyle = document.documentElement.style;
    let frame = 0;

    function updateHeader() {
      frame = 0;
      const scrollY = window.scrollY;
      let nextCompact = compactRef.current;
      if (hasScrollLinkedHeader && desktop.matches) {
        // Keep open controls stable without locking the header after a trigger keeps focus.
        const interacting = headerRef.current?.querySelector('[aria-expanded="true"], dialog[open]');
        const progress = interacting
          ? Number(nextCompact)
          : Math.min(1, Math.max(0, (scrollY - headerScrollStart) / headerScrollTravel));
        nextCompact = progress >= 0.6;
        rootStyle.setProperty("--header-scroll-progress", String(reducedMotion.matches ? Number(nextCompact) : progress));
      } else {
        rootStyle.removeProperty("--header-scroll-progress");
        if (scrollY > 180) nextCompact = true;
        else if (scrollY < 55) nextCompact = false;
      }
      if (nextCompact !== compactRef.current) {
        compactRef.current = nextCompact;
        setCompact(nextCompact);
      }
    }

    function scheduleUpdate() {
      if (!frame) frame = window.requestAnimationFrame(updateHeader);
    }

    function updateViewport() {
      setDesktopScrollLinked(hasScrollLinkedHeader && desktop.matches);
      scheduleUpdate();
    }
    updateViewport();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    desktop.addEventListener("change", updateViewport);
    reducedMotion.addEventListener("change", scheduleUpdate);
    document.addEventListener("focusin", scheduleUpdate);
    document.addEventListener("focusout", scheduleUpdate);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      desktop.removeEventListener("change", updateViewport);
      reducedMotion.removeEventListener("change", scheduleUpdate);
      document.removeEventListener("focusin", scheduleUpdate);
      document.removeEventListener("focusout", scheduleUpdate);
    };
  }, [pathname, hasScrollLinkedHeader, catalogOpen, mobileMenu]);
  return <><header ref={headerRef} className={`${(compact || isAuthRoute) && !isMessagesRoute ? "site-header is-compact" : "site-header"}${hasScrollLinkedHeader ? " scroll-linked-header" : ""}${hasStickyFilters ? " has-sticky-filters" : ""}${isMessagesRoute ? " messages-header" : ""}${mobileMenu ? " info-is-open" : ""}${navigationHidden ? " navigation-hidden" : ""}`}>
    <div className="topbar" inert={hasScrollLinkedHeader && desktopScrollLinked && compact}><div className="topbar-inner page-shell-wide">
      <Link href="/" className="brand"><img src="/img/logo.svg" alt="axtar.az"/></Link>
      <button className="icon-button menu-toggle" aria-label={mobileMenu ? "Menyunu bağla" : "Menyu"} aria-expanded={mobileMenu} aria-controls="site-info-menu" onClick={()=>{setMobileMenu(!mobileMenu);setCatalogOpen(false);}}>{mobileMenu?<X size={20}/>:<Menu size={20}/>}</button>
      <SectionNavigation />
      <div className="account-actions"><><Link className="icon-button" href="/favorites" aria-label="Seçilmişlər"><Heart size={21}/>{favoriteCount > 0 && <span className="favorites-badge">{favoriteCount}</span>}</Link><Link className="icon-button" href="/messages" aria-label="Mesajlar"><MessageCircle size={20}/>{unreadCount>0&&<span className="favorites-badge">{unreadCount}</span>}</Link><AccountMenu/></></div>
    </div></div>
    <Suspense fallback={null}><SearchUrlSync setQuery={setQuery} setRegion={setRegion} setMetros={setMetros} setCategory={setCategory} setListingFilters={setListingFilters} setResultNavigation={setResultNavigation}/></Suspense>
    {mobileMenu && <InfoMenu close={()=>setMobileMenu(false)}/> }
    {!isMessagesRoute&&<div className="searchbar-wrap page-shell-wide" inert={hasScrollLinkedHeader && desktopScrollLinked && compact}><div className="searchbar">
      <button type="button" className={catalogOpen ? "catalog-button is-open" : "catalog-button"} aria-label={catalogLabel} aria-expanded={catalogOpen} aria-controls={catalogOpen ? "desktop-catalog" : undefined} onClick={toggleCatalog}><CatalogIcon size={20} strokeWidth={1.8} aria-hidden="true"/>Kataloq</button>
      <SearchForm category={category} listingFilters={listingFilters} clearCategory={clearCategory} query={query} setQuery={setQuery} region={region} setRegion={setRegion} metros={metros} setMetros={setMetros} scope={scope} setScope={setScope}/>
      <CreateMenu/>
    </div>{catalogOpen&&<CatalogPanel id="desktop-catalog" close={navigateFromCatalog}/>}</div>}
    <div className="compact-header page-shell-wide" inert={hasScrollLinkedHeader && desktopScrollLinked && !compact}>
      <Link href="/" className="compact-brand" aria-label="axtar.az"><img src="/img/logo.svg" alt=""/></Link>
      {!pathname.startsWith("/messages")&&<><div className="compact-catalog-wrap">
      <button type="button" className={catalogOpen ? "compact-catalog is-open" : "compact-catalog"} aria-label={catalogLabel} aria-expanded={catalogOpen} aria-controls={catalogOpen ? "compact-catalog" : undefined} onClick={toggleCatalog}><CatalogIcon size={22} strokeWidth={1.8} aria-hidden="true"/></button>
        {catalogOpen&&<CatalogPanel id="compact-catalog" close={navigateFromCatalog}/>}
      </div>
      <SearchForm category={category} resultNavigation={resultNavigation} listingFilters={listingFilters} clearCategory={clearCategory} query={query} setQuery={setQuery} region={region} setRegion={setRegion} metros={metros} setMetros={setMetros} scope={scope} setScope={setScope} compact onMobileSearchOpen={openMobileSearch}/></>}
      <button className="compact-menu-toggle" aria-label={mobileMenu ? "Menyunu bağla" : "Menyu"} aria-expanded={mobileMenu} aria-controls="site-info-menu" onClick={()=>{setMobileMenu(!mobileMenu);setCatalogOpen(false);}}>{mobileMenu?<X size={23}/>:<Menu size={23}/>}</button>
      {!pathname.startsWith("/messages")&&<CreateMenu compact/>}
      <Link className="compact-favorite" href="/favorites" aria-label="Seçilmişlər"><Heart size={22}/>{favoriteCount > 0 && <span className="favorites-badge">{favoriteCount}</span>}</Link>
      <Link className="compact-message" href="/messages" aria-label="Mesajlar"><MessageCircle size={21}/>{unreadCount>0&&<span className="favorites-badge">{unreadCount}</span>}</Link>
      <AccountMenu compact/>
    </div>
  </header><nav className="mobile-bottom-nav" aria-label="Mobil əsas keçidlər">
    <Link href="/" aria-current={pathname === "/" ? "page" : undefined} className={pathname === "/" ? "is-active" : ""}><Home size={25} strokeWidth={1.8}/><small>Ana səhifə</small></Link>
    <Link href="/favorites" aria-current={pathname.startsWith("/favorites") ? "page" : undefined} className={pathname.startsWith("/favorites") ? "is-active" : ""}><span className="mobile-favorite-symbol"><Heart size={25} strokeWidth={1.8}/>{favoriteCount > 0 && <span className="favorites-badge">{favoriteCount}</span>}</span><small>Seçilmişlər</small></Link>
    <CreateMenu compact mobile/>
    <Link href="/messages" aria-current={pathname.startsWith("/messages") ? "page" : undefined} className={pathname.startsWith("/messages") ? "is-active" : ""}><span className="mobile-favorite-symbol"><MessageCircle size={25} strokeWidth={1.8}/>{unreadCount>0&&<span className="favorites-badge">{unreadCount}</span>}</span><small>Mesajlarım</small></Link>
    {!loggedIn && (sessionLoading || sessionError)
      ? <span className="mobile-account-placeholder" aria-busy={sessionLoading}><UserRound size={25} strokeWidth={1.8}/><small>Hesab</small></span>
      : <Link href={loggedIn ? "/account/listings" : "/login"} onClick={loggedIn ? undefined : loginLinkClick} aria-current={pathname.startsWith("/account") || pathname === "/login" ? "page" : undefined} className={`${loggedIn ? "" : "mobile-login "}${pathname.startsWith("/account") || pathname === "/login" ? "is-active" : ""}`}><UserRound size={25} strokeWidth={1.8}/><small>{loggedIn ? "Kabinetim" : "Daxil ol"}</small></Link>}
  </nav></>;
}
