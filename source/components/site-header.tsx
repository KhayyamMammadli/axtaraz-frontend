"use client";
import { SiteSocialLinks } from "./site-contact-details";
import { postFilterKeys } from "@/features/posts/post-filter-url";
import { historyKeyFor, rememberSearch } from "@/features/search/recent-searches";
import { SearchSuggestions } from "./search-suggestions";
import { EcosystemLinks } from "./ecosystem-links";
import { SiteCredit, siteCreditMenuClass } from "./site-credit";
import { SearchMark } from "@/components/search-mark";
import { loginLinkClick } from "@/features/auth/login-modal-store";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Form from "next/form";
import Link from "next/link";
import { ImageSearch } from "@/features/image-search/image-search";
import { useSubscriptions } from "@/features/plus/use-tracking";
import { useUnreadCount } from "@/features/messages/use-unread-count";
import { Heart, LayoutGrid, Menu, MessageCircle, X, List, Store, BookOpen, ArrowLeft, Home, UserRound } from "lucide-react";
import { AccountLogout, AccountMenu } from "./account-menu";
import { CatalogPanel } from "./catalog-panel";
import { CreateMenu } from "./create-menu";
import { RegionPicker } from "./region-picker";
import { SiteInfoAccordion } from "./site-info-accordion";
import { favoriteTotal } from "@/features/favorites/saved-lists";
import { useFavorites } from "@/features/favorites/favorites-store";
import { logoutFailure, useSession } from "@/features/auth/session";
import { useListingCategoryScope, type CategoryBack } from "@/features/listings/category-scope";
import { filtersToQuery, parseFilters, searchParamsRecord } from "@/features/search/filter-url";
import { FOREIGN_PROPERTY_CATEGORY, isDomesticPropertyCategory } from "@/features/search/property-filter-fields";
import styles from "./search-discovery.module.css";
import { withRouteCategory } from "@/features/categories/category-route";
type Scope = "all" | "posts" | "ownerships";
type SearchCategory = { id: string; title?: string; back?: CategoryBack };
type SearchResultsNavigation = { title: string; back: CategoryBack };
const scopeInfo: Record<Scope, { action: string; prompt: string }> = {
  all: { action: "/full-search", prompt: "Axtar..." },
  posts: { action: "/posts", prompt: "Bloq üzrə axtar" },
  ownerships: { action: "/ownerships", prompt: "Biznes üzrə axtar" },
};
const scopeFromPath = (path: string): Scope => path.startsWith("/posts") ? "posts" : path.startsWith("/ownerships") || path.startsWith("/own/") ? "ownerships" : "all";
const headerScrollStart = 12;
const headerScrollTravel = 64;
const filterDirectoryPath = /^\/(?:full-search|posts|ownerships)\/?$/;
const listingSearchPath = /^\/(?:full-search\/?|category\/[^/]+)$/;

function PostFilterInputs() {
  const params = useSearchParams();
  return postFilterKeys.flatMap(key => params.getAll(key).map((value, index) =>
    <input type="hidden" key={`${key}-${index}`} name={key} value={value} />
  ));
}

function SearchForm({ query, setQuery, region, setRegion, metros, setMetros, category, resultNavigation, listingFilters, compact = false, onHome, onSearchOpen }: {
  category?: SearchCategory;
  resultNavigation?: SearchResultsNavigation;
  listingFilters: string;
  query: string;
  setQuery: (value: string) => void;
  region: string[];
  setRegion: (value: string[]) => void;
  metros: string[];
  setMetros: (value: string[]) => void;
  compact?: boolean;
  onHome: () => void;
  onSearchOpen?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const root = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const pathname = usePathname();
  const scope = scopeFromPath(pathname);
  const scoped = scope !== "all";
  const hasQuery = query.length > 0;
  const searchCategory = !scoped && listingSearchPath.test(pathname) ? category : undefined;
  const { customer, loading, error } = useSession();
  const historyKey = scoped || loading || error ? undefined
    : historyKeyFor(customer?.id);
  const domesticLocations = !scoped && searchCategory?.id !== FOREIGN_PROPERTY_CATEGORY;
  const searchRegions = domesticLocations ? region : [];
  const searchMetros = domesticLocations ? metros : [];
  const resultBack = compact && listingSearchPath.test(pathname) ? resultNavigation?.back : undefined;
  const compactCategoryScope = compact && Boolean(searchCategory?.back);
  const wideSearch = expanded || compactCategoryScope;
  const scopedWithoutText = (scoped || Boolean(searchCategory?.title)) && !hasQuery;
  const categoryHintOnly = Boolean(searchCategory?.title) && !hasQuery;
  const retainedFilters = !scoped && listingSearchPath.test(pathname) ? [...new URLSearchParams(listingFilters)] : [];
  const searchPrompt = searchCategory?.title ? `${searchCategory.title} üzrə axtar` : scopeInfo[scope].prompt;
  const discoveryId = compact ? "compact-search-discovery" : "search-discovery";
  const photoFilters = new URLSearchParams(searchCategory ? retainedFilters : []);
  if (searchCategory) {
    photoFilters.set("category", searchCategory.id);
    searchRegions.forEach(value => photoFilters.append("location", value));
    searchMetros.forEach(value => photoFilters.append("metro", value));
  }

  const closeSearch = useCallback(() => {
    setOpen(false);
    setExpanded(false);
    if (compact && window.matchMedia("(max-width: 640px)").matches) input.current?.blur();
  }, [compact]);

  function dismissSearch() {
    if (resultBack && resultNavigation) setQuery(resultNavigation.title);
    closeSearch();
  }

  function openSearch() {
    onSearchOpen?.();
    setOpen(true);
    if (!expanded && compact && window.matchMedia("(max-width: 640px)").matches) {
      setExpanded(true);

    }
  }

  useEffect(closeSearch, [pathname, searchCategory?.id, closeSearch]);
  function clearQuery() {
    setQuery("");
    input.current?.focus();
    openSearch();
  }

  useEffect(() => {
    if (!open && !expanded) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) closeSearch();
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open, expanded, closeSearch]);
  const searchHref = (title: string) => {
    const params = new URLSearchParams({ title });
    if (scoped) return `${scopeInfo[scope].action}?${params}`;
    retainedFilters.forEach(([key, value]) => params.append(key, value));
    searchRegions.forEach(value => params.append("location", value));
    searchMetros.forEach(value => params.append("metro", value));
    return `/full-search?${params}`;
  };
  return <Form ref={root} action={scopeInfo[scope].action} prefetch={false} className={`${compact ? "main-search compact-search" : "main-search"} ${styles.search} ${open ? styles.active : ""}${wideSearch ? " is-search-expanded" : ""}${resultBack ? ` ${styles.mobileResult}` : ""}${compactCategoryScope ? ` ${styles.mobileCategory}` : ""}${hasQuery ? ` ${styles.typing}` : ""}${scopedWithoutText ? ` ${styles.scopeOnly}` : ""}${categoryHintOnly ? ` ${styles.categoryHint}` : ""}`}
    onSubmit={() => { rememberSearch(historyKey, searchHref(query), searchCategory?.title); closeSearch(); }}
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
    <Link href="/" prefetch={false} className={styles.fieldMark} aria-label="Ana səhifəyə keç"
      onNavigate={() => { closeSearch(); onHome(); }}>
      <SearchMark />
    </Link>
    {expanded ? <button type="button" className={styles.back} onClick={dismissSearch} aria-label="Axtarışı bağla">
      <ArrowLeft size={20} aria-hidden="true"/>
    </button> : resultBack && <Link href={resultBack.href} prefetch={false} className={styles.back}
      onNavigate={closeSearch} aria-label={resultBack.label}>
      <ArrowLeft size={20} aria-hidden="true"/>
    </Link>}
    <input ref={input} name="title" value={query} onFocus={openSearch} onClick={openSearch} onChange={e=>{setQuery(e.target.value);openSearch();}}
      placeholder={searchPrompt} aria-label={scope === "all" && !searchCategory?.title ? "Elan, biznes və ya bloq axtar" : searchPrompt}
      autoComplete="off" enterKeyHint="search" role={scoped ? undefined : "combobox"} aria-expanded={scoped ? undefined : open} aria-controls={open && !scoped ? discoveryId : undefined}/>
    {!hasQuery && !scoped && <ImageSearch categoryTitle={searchCategory?.title} triggerClassName={styles.imageTrigger} searchFilters={photoFilters.toString()} onOpen={() => setOpen(false)}/>}
    {domesticLocations && !isDomesticPropertyCategory(searchCategory?.id) && <div className={styles.region} onFocusCapture={()=>setOpen(false)} onPointerDown={()=>setOpen(false)}><RegionPicker value={region} onChange={setRegion} metros={metros} onMetrosChange={setMetros}/></div>}
    {hasQuery && <button type="button" className={styles.clear} aria-label="Mətni təmizlə"
      onPointerDown={event => event.preventDefault()} onClick={clearQuery}><X size={19} aria-hidden="true"/></button>}
    {scope === "posts" && <Suspense fallback={null}><PostFilterInputs /></Suspense>}
    {retainedFilters.map(([key, value], index) => <input type="hidden" key={`${key}-${index}`} name={key} value={value}/>)}
    {searchMetros.map(value => <input type="hidden" name="metro" value={value} key={value}/>)}
    {searchRegions.map(value => <input type="hidden" name="location" value={value} key={value}/>)}
    <button type="submit" className={`search-submit ${styles.submit}`} aria-label="Axtar">
      <SearchMark size={24} />
    </button>
    {open && !scoped && <SearchSuggestions key={historyKey} historyKey={historyKey} id={discoveryId} query={query} categoryId={searchCategory?.id}
      searchHref={searchHref} onClose={closeSearch} onReplay={setQuery} categoryTitle={searchCategory?.title} />}
  </Form>;
}
const sectionLinks = [
  { label: "Elanlar", href: "/full-search", match: /^\/(?:$|(?:full-search|category|photo-search|ad)(?:\/|$))/, icon: List },
  { label: "Bizneslər", href: "/ownerships", match: /^\/(?:ownerships(?:\/|$)|own\/)/, icon: Store },
  { label: "Bloqlar", href: "/posts", match: /^\/posts?(?:\/|$)/, icon: BookOpen },
];

function SectionNavigation({ inMenu = false, onNavigate }: { inMenu?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className={inMenu ? "info-section-nav" : "main-nav"} aria-label="Əsas keçidlər">
      {sectionLinks.map(({ label, href, match, icon: Icon }) => (
        <Link prefetch={false} key={href} href={href} onClick={onNavigate}
          aria-current={pathname === href ? "page" : match.test(pathname) ? "location" : undefined}>
          {inMenu && <Icon size={19} strokeWidth={1.75} aria-hidden="true" />}
          {label}
        </Link>
      ))}
    </nav>
  );
}

function InfoMenu({ close }: { close: () => void }) {
  const { customer, error } = useSession();
  const retryLogout = error === logoutFailure;
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    panel.current?.querySelector<HTMLAnchorElement>(".info-section-nav a")?.focus({ preventScroll: true });
  }, []);

  return (
    <section ref={panel} id="site-info-menu" className="site-info-menu" aria-label="Sayt menyusu">
      <div className="info-menu-inner">
        <SectionNavigation inMenu onNavigate={close} />
        <SiteInfoAccordion />
        <EcosystemLinks placement="mobile-menu" />
        {(customer || retryLogout) && (
          <div className="mobile-menu-signout">
            {retryLogout && <p role="alert">{logoutFailure}</p>}
            <AccountLogout onDone={close} retry={retryLogout} />
          </div>
        )}
        <div className="info-menu-footer">
          <SiteSocialLinks />
          <span className="info-language" lang="az"><span aria-hidden="true">🇦🇿</span> Azərbaycan dili</span>
        </div>
        <p className={siteCreditMenuClass}><SiteCredit /></p>
      </div>
    </section>
  );
}
function searchResultsBack(params: URLSearchParams, title: string, category?: SearchCategory): CategoryBack {
  let query: string;
  let label: string;

  if (title.trim()) {
    params.delete("title");
    params.delete("section");
    query = params.toString();
    label = category ? "Kateqoriya nəticələrinə qayıt" : "Bütün elanlara qayıt";
  } else if (params.has("photo")) {
    params.delete("photo");
    params.delete("match");
    query = params.toString();
    label = "Şəkilsiz nəticələrə qayıt";
  } else if (category?.back) {
    return category.back;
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
  useEffect(() => {
    if (!listingSearch && !["/ownerships", "/posts"].includes(pathname)) return;
    try { sessionStorage.setItem("axtar:last-search", pathname + window.location.search); } catch { /* optional */ }
  }, [pathname, params, listingSearch]);
  // On /category/{slug} the category is in the path: its id comes from the page (ListingCategoryScope)
  const activeCategory = listingSearch ? params.get("category") ?? (pathname.startsWith("/category/") && categoryScope ? String(categoryScope.id) : null) : null;
  useEffect(() => {
    if (pathname === "/") setQuery("");
    else if (filterDirectoryPath.test(pathname)) setQuery(title);
  }, [pathname, title, setQuery]);
  useEffect(() => {
    if (listingSearchPath.test(pathname)) {
      const domesticLocations = activeCategory !== FOREIGN_PROPERTY_CATEGORY;
      setRegion(domesticLocations ? params.getAll("location").filter(Boolean) : []);
      setMetros(domesticLocations ? params.getAll("metro").filter(Boolean) : []);
      const retained = new URLSearchParams();
      const editId = params.get("editSearch");
      if (editId) retained.set("editSearch", editId);
      setListingFilters(filtersToQuery(retained, parseFilters(searchParamsRecord(withRouteCategory(params, pathname, activeCategory)))));
    } else {
      setListingFilters("");
      if (pathname === "/") {
        setRegion([]);
        setMetros([]);
      }
    }
  }, [activeCategory, pathname, params, setRegion, setMetros, setListingFilters]);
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
  const { customer, loading: sessionLoading, error: sessionError } = useSession();
  const loggedIn = !!customer;
  const unreadCount = useUnreadCount();
  const favoriteCount = favoriteTotal(useFavorites());
  const hasUpdates = useSubscriptions().rows.some(row => !row.paused && row.unread.length > 0);
  const favoriteLabel = "Seçilmişlər" + (favoriteCount ? ", " + favoriteCount : "") + (hasUpdates ? ", axtarışda yeni elan var" : "");
  const updateDot = hasUpdates && <span aria-hidden="true" className="search-update-dot"/>;
  const[query,setQuery]=useState(""),[region,setRegion]=useState<string[]>([]),[compact,setCompact]=useState(false);
  const [panel, setPanel] = useState<"menu" | "catalog" | null>(null);
  const mobileMenu = panel === "menu";
  const catalogOpen = panel === "catalog";
  const opener = useRef<HTMLButtonElement | null>(null);
  const [metros,setMetros]=useState<string[]>([]);
  const [category,setCategory]=useState<SearchCategory>();
  const [resultNavigation,setResultNavigation]=useState<SearchResultsNavigation>();
  const [listingFilters,setListingFilters]=useState("");
  const [navigationHidden, setNavigationHidden] = useState(false);
  const [desktopScrollLinked, setDesktopScrollLinked] = useState(false);
  const isAuthRoute = pathname === "/login" || pathname === "/register" || pathname === "/forgot-password" || pathname === "/verify-otp";
  const isMessagesRoute = pathname.startsWith("/messages");
  const isBusinessDirectory = pathname === "/ownerships" || pathname === "/ownerships/";
  const hasScrollLinkedHeader = !isBusinessDirectory && !isAuthRoute && !isMessagesRoute && pathname !== "/ad/create" && pathname !== "/posts/create" && !pathname.startsWith("/ownerships/") && !pathname.startsWith("/own/");
  const compactRef=useRef(false);
  const headerRef=useRef<HTMLElement>(null);
  const CatalogIcon = catalogOpen ? X : LayoutGrid;
  const catalogLabel = catalogOpen ? "Kataloqu bağla" : "Kataloq";
  function resetHomeSearch() {
    setQuery("");
    setRegion([]);
    setMetros([]);
    setPanel(null);
    if (pathname === "/") window.scrollTo({ top: 0, behavior: "instant" });
  }
  function togglePanel(button: HTMLButtonElement, next: "menu" | "catalog") {
    opener.current = button;
    setPanel(current => current === next ? null : next);
  }
  function catalogKeyboard(event: React.KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowDown") return;
    event.preventDefault();
    const button = event.currentTarget;
    opener.current = button;
    setPanel("catalog");
    const root = headerRef.current;
    if (!root) return;
    const focusRow = () => {
      const id = button.getAttribute("aria-controls");
      const row = id && document.getElementById(id)?.querySelector<HTMLElement>("[data-catalog-row], button, a");
      if (!row || document.activeElement !== button) return false;
      row.focus();
      return true;
    };
    if (focusRow()) return;
    const observer = new MutationObserver(() => { if (focusRow() || document.activeElement !== button) observer.disconnect(); });
    observer.observe(root, { childList: true, subtree: true });
    window.setTimeout(() => observer.disconnect(), 12000);
  }
  function navigateFromCatalog() {
    setPanel(null);
  }
  function onSearchFocus() {
    setPanel(null);
    setNavigationHidden(false);
  }
  useEffect(() => {
    if (!catalogOpen && !mobileMenu) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) { setPanel(null); }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Tab" && mobileMenu) {
        const controls = Array.from(headerRef.current?.querySelectorAll<HTMLElement>(
          "#site-info-menu :is(a[href],button:not(:disabled))"
        ) ?? []).filter(control => !control.closest("[inert]") && control.getClientRects().length);
        if (!controls.length) return;
        const first = controls[0], last = controls[controls.length - 1];
        if (document.activeElement === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
      if (event.key !== "Escape") return;
      setPanel(null);
      opener.current?.focus({ preventScroll: true });
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [catalogOpen, mobileMenu]);
  useEffect(() => { setPanel(null); }, [pathname]);
  useEffect(() => {
    setNavigationHidden(false);
    const mobile = window.matchMedia("(max-width: 640px)");
    let previousY = window.scrollY;
    let distance = 0;
    const onScroll = () => {
      // Clamp rubber-band scrolling so reaching either edge does not reverse direction.
      const limit = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.max(0, Math.min(window.scrollY, limit));
      const delta = y - previousY;
      previousY = y;
      if (!delta) return;
      const editingSearch = headerRef.current?.contains(document.activeElement) && document.activeElement?.matches("input, textarea, select");
      // The mobile editor's fixed bar contains the only publish button.
      const atPublish = limit - y < 8 && document.querySelector('[data-listing-editor] button[type="submit"][form="listing-editor-form"]');
      if (!mobile.matches || y < 64 || catalogOpen || mobileMenu || editingSearch || atPublish) {
        distance = 0;
        setNavigationHidden(false);
        return;
      }
      distance = Math.sign(delta) === Math.sign(distance) ? distance + delta : delta;
      if (distance > 10) setNavigationHidden(true);
      else if (distance < -10) setNavigationHidden(false);
    };
    const reset = () => {
      previousY = window.scrollY;
      distance = 0;
      setNavigationHidden(false);
    };
    mobile.addEventListener("change", reset);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      mobile.removeEventListener("change", reset);
      window.removeEventListener("scroll", onScroll);
    };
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
  return <><header ref={headerRef} className={`${(compact || isBusinessDirectory || isAuthRoute) && !isMessagesRoute ? "site-header is-compact" : "site-header"}${hasScrollLinkedHeader ? " scroll-linked-header" : ""}${isMessagesRoute ? " messages-header" : ""}${mobileMenu ? " info-is-open" : ""}${navigationHidden ? " navigation-hidden" : ""}`}>
    <div className="topbar" inert={hasScrollLinkedHeader && desktopScrollLinked && compact}><div className="topbar-inner page-shell-wide">
      <Link prefetch={false} href="/" className="brand" aria-label="Axtar.az — Ana səhifə" aria-current={pathname === "/" ? "page" : undefined}><img src="/img/logo.svg" alt="axtar.az" width={191} height={40}/></Link>
      <button className="icon-button menu-toggle" aria-label={mobileMenu ? "Menyunu bağla" : "Menyu"} aria-expanded={mobileMenu} aria-controls="site-info-menu" onClick={event => togglePanel(event.currentTarget, "menu")}>{mobileMenu?<X size={20}/>:<Menu size={20}/>}</button>
      <SectionNavigation />
      <div className="account-actions"><><Link prefetch={false} className="icon-button" href="/favorites" aria-label={favoriteLabel}><Heart size={21}/>{updateDot}{favoriteCount > 0 && <span aria-hidden="true" className="favorites-badge">{favoriteCount > 99 ? "99+" : favoriteCount}</span>}</Link><Link prefetch={false} className="icon-button" href="/messages" aria-label={unreadCount ? "Mesajlar, " + unreadCount : "Mesajlar"}><MessageCircle size={20}/>{unreadCount>0&&<span aria-hidden="true" className="favorites-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>}</Link><AccountMenu/></></div>
    </div></div>
    <Suspense fallback={null}><SearchUrlSync setQuery={setQuery} setRegion={setRegion} setMetros={setMetros} setCategory={setCategory} setListingFilters={setListingFilters} setResultNavigation={setResultNavigation}/></Suspense>
    {mobileMenu && <InfoMenu close={() => setPanel(null)}/> }
    {!isMessagesRoute&&<div className="searchbar-wrap page-shell-wide" inert={hasScrollLinkedHeader && desktopScrollLinked && compact}><div className="searchbar">
      <button type="button" className={catalogOpen ? "catalog-button is-open" : "catalog-button"} aria-label={catalogLabel} aria-expanded={catalogOpen} aria-controls={catalogOpen ? "desktop-catalog" : undefined} onClick={event => togglePanel(event.currentTarget, "catalog")} onKeyDown={catalogKeyboard}><CatalogIcon size={20} strokeWidth={1.8} aria-hidden="true"/>Kataloq</button>
      <SearchForm onHome={resetHomeSearch} onSearchOpen={onSearchFocus} category={category} listingFilters={listingFilters} query={query} setQuery={setQuery} region={region} setRegion={setRegion} metros={metros} setMetros={setMetros}/>
      <CreateMenu/>
    </div>{catalogOpen&&<CatalogPanel id="desktop-catalog" close={navigateFromCatalog}/>}</div>}
    <div className="compact-header page-shell-wide" inert={hasScrollLinkedHeader && desktopScrollLinked && !compact}>
      <Link prefetch={false} href="/" className="compact-brand" aria-label="Axtar.az — Ana səhifə" aria-current={pathname === "/" ? "page" : undefined}><img src="/img/logo.svg" alt="" width={191} height={40}/></Link>
      {isBusinessDirectory && <SectionNavigation/>}
      {!pathname.startsWith("/messages")&&<><div className="compact-catalog-wrap">
      <button type="button" className={catalogOpen ? "compact-catalog is-open" : "compact-catalog"} aria-label={catalogLabel} aria-expanded={catalogOpen} aria-controls={catalogOpen ? "compact-catalog" : undefined} onClick={event => togglePanel(event.currentTarget, "catalog")} onKeyDown={catalogKeyboard}><CatalogIcon size={22} strokeWidth={1.8} aria-hidden="true"/></button>
        {catalogOpen&&<CatalogPanel id="compact-catalog" close={navigateFromCatalog}/>}
      </div>
      <SearchForm onHome={resetHomeSearch} category={category} resultNavigation={resultNavigation} listingFilters={listingFilters} query={query} setQuery={setQuery} region={region} setRegion={setRegion} metros={metros} setMetros={setMetros} compact onSearchOpen={onSearchFocus}/></>}
      <button className="compact-menu-toggle" aria-label={mobileMenu ? "Menyunu bağla" : "Menyu"} aria-expanded={mobileMenu} aria-controls="site-info-menu" onClick={event => togglePanel(event.currentTarget, "menu")}>{mobileMenu?<X size={23}/>:<Menu size={23}/>}</button>
      {!pathname.startsWith("/messages")&&<CreateMenu compact/>}
      <Link prefetch={false} className="compact-favorite" href="/favorites" aria-label={favoriteLabel}><Heart size={22}/>{updateDot}{favoriteCount > 0 && <span aria-hidden="true" className="favorites-badge">{favoriteCount > 99 ? "99+" : favoriteCount}</span>}</Link>
      <Link prefetch={false} className="compact-message" href="/messages" aria-label={unreadCount ? "Mesajlar, " + unreadCount : "Mesajlar"}><MessageCircle size={21}/>{unreadCount>0&&<span aria-hidden="true" className="favorites-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>}</Link>
      <AccountMenu compact/>
    </div>
  </header><nav className="mobile-bottom-nav" aria-label="Mobil əsas keçidlər">
    <Link prefetch={false} href="/" aria-current={pathname === "/" ? "page" : undefined} className={pathname === "/" ? "is-active" : ""}><Home size={25} strokeWidth={1.8}/><small>Ana səhifə</small></Link>
    <Link prefetch={false} href="/favorites" aria-label={favoriteLabel} aria-current={pathname.startsWith("/favorites") ? "page" : undefined} className={pathname.startsWith("/favorites") ? "is-active" : ""}><span className="mobile-favorite-symbol"><Heart size={25} strokeWidth={1.8}/>{updateDot}{favoriteCount > 0 && <span aria-hidden="true" className="favorites-badge">{favoriteCount > 99 ? "99+" : favoriteCount}</span>}</span><small>Seçilmişlər</small></Link>
    <CreateMenu compact mobile/>
    <Link prefetch={false} href="/messages" aria-label={unreadCount ? "Mesajlar, " + unreadCount : "Mesajlar"} aria-current={pathname.startsWith("/messages") ? "page" : undefined} className={pathname.startsWith("/messages") ? "is-active" : ""}><span className="mobile-favorite-symbol"><MessageCircle size={25} strokeWidth={1.8}/>{unreadCount>0&&<span aria-hidden="true" className="favorites-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>}</span><small>Mesajlarım</small></Link>
    {!loggedIn && (sessionLoading || sessionError)
      ? <span className="mobile-account-placeholder" aria-busy={sessionLoading}><UserRound size={25} strokeWidth={1.8}/><small>Hesab</small></span>
      : <Link prefetch={false} href={loggedIn ? "/account/listings" : "/login"} onClick={loggedIn ? undefined : event => loginLinkClick(event, { next: "/account/listings" })} aria-current={pathname.startsWith("/account") || pathname === "/login" ? "page" : undefined} className={`${loggedIn ? "" : "mobile-login "}${pathname.startsWith("/account") || pathname === "/login" ? "is-active" : ""}`}><UserRound size={25} strokeWidth={1.8}/><small>{loggedIn ? "Kabinetim" : "Daxil ol"}</small></Link>}
  </nav></>;
}
