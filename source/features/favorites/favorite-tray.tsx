"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronDown, Heart, Newspaper, Store, X } from "lucide-react";
import { useSession } from "@/features/auth/session";
import { observeFavorites } from "./price-alerts";
import { CollectionPicker } from "./collections";
import { favoriteTotal, hasFavorite } from "./saved-lists";
import { dismissFavoriteChange, undoFavorite, useFavorites } from "./favorites-store";
import { dismissTray, closeTray, useFavoriteTray, type TrayItem } from "./favorite-tray-store";
import styles from "./favorite-tray.module.css";

/** How long the tray stays up after the last click (the mouse over it keeps it open) */
const HIDE_AFTER_MS = 6500;
const FLIGHT_MS = 620;
/** Pages where the tray would only be in the way */
const QUIET = ["/favorites", "/login", "/register", "/verify-otp", "/forgot-password", "/messages"];

const KIND_ICON = { products: Heart, ownerships: Store, posts: Newspaper } as const;
const KIND_LABEL = { products: "Elan", ownerships: "Biznes", posts: "Bloq" } as const;

function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function FavoriteTray() {
  const { items, open, flight } = useFavoriteTray();
  const favorites = useFavorites();
  const { pending, ready, error, recent } = favorites;
  const { customer, loading } = useSession();
  const pathname = usePathname();
  useEffect(() => {
    if (ready && !loading && !error) observeFavorites([...favorites.ids.products, ...favorites.localProducts], customer?.id);
  }, [customer?.id, ready, loading, error, favorites.ids.products, favorites.localProducts]);
  const quiet = QUIET.some(path => pathname === path || pathname.startsWith(path + "/"));
  const inFavorites = pathname === "/favorites";
  const isSaved = (item: TrayItem) => hasFavorite(favorites, item.kind, item.id);
  const shown = items.filter(item => isSaved(item) || pending.includes(item.key));
  const total = favoriteTotal(favorites) + shown.filter(item => !isSaved(item)).length;
  const saving = open && flight && pending.includes(flight.key);
  const change = saving ? null : recent;
  const showItems = !quiet && !error && open && shown.length > 0 && change?.added !== false;
  const visible = Boolean(error || showItems || change);
  const kind = change?.kind ?? shown[0]?.kind;
  const [focused, setFocused] = useState(false);
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    if (!visible) {
      setFocused(false);
      setHovered(false);
      return;
    }
    if (hovered || focused || saving) return;
    const timer = window.setTimeout(hideFeedback, HIDE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [visible, focused, hovered, saving, flight?.at, change, error]);

  /* FLIP: the earlier items slide one step to the right when a new one comes first */
  const tray = useRef<HTMLDivElement>(null);
  const slots = useRef(new Map<string, HTMLElement>());
  const lastLeft = useRef(new Map<string, number>());
  const order = shown.map(item => item.key).join(",");
  useLayoutEffect(() => {
    const next = new Map<string, number>();
    const still = reducedMotion();
    slots.current.forEach((element, key) => {
      const left = element.getBoundingClientRect().left;
      next.set(key, left);
      const before = lastLeft.current.get(key);
      if (!still && before !== undefined && Math.abs(before - left) > 1) {
        element.animate([{ transform: `translateX(${before - left}px)` }, { transform: "translateX(0)" }], { duration: 460, easing: "cubic-bezier(.2,.8,.2,1)" });
      }
    });
    lastLeft.current = next;
  }, [order]);

  /* the picture of the new item flies from the clicked card into its slot */
  const [ghost, setGhost] = useState<{ key: string; image: string; from: DOMRectLike; to: DOMRectLike } | null>(null);
  useLayoutEffect(() => {
    if (!flight?.from || !visible || reducedMotion()) return;
    const item = shown.find(entry => entry.key === flight.key);
    const slot = slots.current.get(flight.key);
    if (!item?.image || !slot) return;
    /* the tray may still be sliding up: aim at where the slot ends, not where it is in this frame */
    const transform = tray.current ? getComputedStyle(tray.current).transform : "none";
    const shift = transform && transform !== "none" ? new DOMMatrixReadOnly(transform).m42 : 0;
    const box = slot.getBoundingClientRect();
    const to = { left: box.left, top: box.top - shift, width: box.width, height: box.height };
    setGhost({ key: `${flight.key}:${flight.at}`, image: item.image, from: flight.from, to });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flight?.at]);

  /* the new slot fades in when the flying picture lands (at once when nothing flies) */
  const flies = Boolean(flight?.from) && !reducedMotion();

  function dismiss() {
    dismissTray();
    dismissFavoriteChange();
  }

  return <>
    <div
      ref={tray}
      className={`${styles.tray} ${visible ? styles.open : ""}`}
      role="region"
      aria-label="Seçilmişlər"
      data-favorite-panel={visible || undefined}
      aria-hidden={!visible}
      inert={!visible}
      onPointerEnter={event => setHovered(event.pointerType === "mouse")}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
      onKeyDown={event => { if (event.key === "Escape") dismiss(); }}
    >
      {error ? <span className={styles.error} role="alert">{error.message}</span> : <>
        <div className={styles.head} role="status">
          <Heart size={18} fill={change?.added === false ? "none" : "currentColor"} aria-hidden="true"/>
          <strong>{saving ? "Saxlanılır…" : change?.added === false ? "Seçilmişlərdən çıxarıldı" : "Saxlanıldı"}</strong>
          {ready && <span className={styles.count} aria-label={`Cəmi ${total} seçim`}>{total}</span>}
        </div>
        {showItems && <ul className={styles.items}>
          {shown.slice(0, 3).map(item => {
            const Icon = KIND_ICON[item.kind];
            const fresh = flight?.key === item.key;
            return <li key={item.key} ref={node => {
              if (node) slots.current.set(item.key, node);
              else slots.current.delete(item.key);
            }} className={`${styles.slot} ${fresh ? styles.fresh : ""} ${fresh && flies && item.image ? styles.afterFlight : ""}`}>
              <Link href={item.href} className={styles.thumb} title={item.title} onClick={hideFeedback}
                aria-label={`${KIND_LABEL[item.kind]}: ${item.title}`}>
                {item.image ? <img src={item.image} alt="" /> : <Icon size={19} aria-hidden="true"/>}
              </Link>
            </li>;
          })}
        </ul>}
        {(change || !inFavorites) && <div className={styles.actions}>
          {change?.added && !loading && <div className={styles.collection}>
            <CollectionPicker key={`${change.kind}:${change.id}`} owner={customer?.id} done={dismiss}/>
            <ChevronDown size={14} aria-hidden="true"/>
          </div>}
          {change && <button type="button" className={styles.undo} onClick={() => {
            closeTray();
            void undoFavorite(change);
          }}>Geri al</button>}
          {!inFavorites && kind && <Link className={styles.all} href={`/favorites?kind=${kind}`} onClick={hideFeedback}>
            {kind === "posts" && change?.added ? "Sonra oxu" : "Hamısına bax"} <ArrowUpRight size={16} aria-hidden="true"/>
          </Link>}
        </div>}
      </>}
      <button className={styles.close} type="button" aria-label="Bildirişi bağla" onClick={dismiss}><X size={18}/></button>
    </div>
    {visible && ghost && <FlyingPicture key={ghost.key} image={ghost.image} from={ghost.from} to={ghost.to} onDone={() => setGhost(null)}/>}
  </>;
}

function hideFeedback() {
  closeTray();
  dismissFavoriteChange();
}

type DOMRectLike = { left: number; top: number; width: number; height: number };

function FlyingPicture({ image, from, to, onDone }: { image: string; from: DOMRectLike; to: DOMRectLike; onDone: () => void }) {
  const ref = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    /* a square of at most 140px taken from the middle of the card, so a wide cover does not fly as a long strip */
    const size = Math.min(140, from.width, from.height) || to.width;
    const startX = from.left + from.width / 2 - size / 2;
    const startY = from.top + from.height / 2 - size / 2;
    const scale = to.width / size;
    const dx = to.left - startX;
    const dy = to.top - startY;
    /* a small arc: up first, then down into the tray */
    const lift = Math.min(120, Math.abs(dy) * 0.35);
    const animation = element.animate([
      { transform: "translate(0,0) scale(1)", opacity: 1, borderRadius: "14px" },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - lift}px) scale(${(1 + scale) / 2})`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0.2, borderRadius: `${12 / scale}px` },
    ], { duration: FLIGHT_MS, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" });
    element.style.left = `${startX}px`;
    element.style.top = `${startY}px`;
    element.style.width = element.style.height = `${size}px`;
    animation.onfinish = onDone;
    animation.oncancel = onDone;
    return () => animation.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return <img ref={ref} className={styles.ghost} src={image} alt="" aria-hidden="true"/>;
}
