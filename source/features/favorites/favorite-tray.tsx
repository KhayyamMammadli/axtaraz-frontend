"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Heart, Newspaper, Store, X } from "lucide-react";
import { changeFavorite, useFavorites } from "./favorites-store";
import { dismissTray, closeTray, useFavoriteTray, type TrayItem } from "./favorite-tray-store";
import styles from "./favorite-tray.module.css";

/** How long the tray stays up after the last click (the mouse over it keeps it open) */
const HIDE_AFTER_MS = 6000;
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
  const { ids, localProducts, pending, removing, ready } = useFavorites();
  const pathname = usePathname();
  const quiet = QUIET.some(path => pathname === path || pathname.startsWith(`${path}/`));

  /* an item taken back somewhere else (another tab, the favorites page) leaves the tray too */
  const isSaved = (item: TrayItem) => typeof item.id === "string" ? localProducts.includes(item.id) : ids[item.kind].includes(item.id);
  const shown = items.filter(item => !removing.includes(item.key) && (!ready || isSaved(item) || pending.includes(item.key)));
  const visible = open && !quiet && shown.length > 0;
  /* the number is every favorite (the same as the heart in the header), not only the last ones kept in the tray; an item still on its way to the server counts already */
  const total = localProducts.length + ids.products.length + ids.ownerships.length + ids.posts.length + shown.filter(item => ready && !isSaved(item)).length;

  /* auto hide, paused while the visitor points at / tabs into the tray */
  const [focused,setFocused]=useState(false);
  const [hovered, setHovered] = useState(false);
  useEffect(() => {
    if (!visible || hovered || focused) return;
    const timer = window.setTimeout(closeTray, HIDE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [visible, focused, hovered, flight?.at]);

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

  return <>
    <div
      ref={tray}
      className={`${styles.tray} ${visible ? styles.open : ""}`}
      role="region"
      aria-label="Favoritlərə əlavə olunanlar"
      aria-hidden={!visible}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={event => {if(!event.currentTarget.contains(event.relatedTarget)) setFocused(false);}}
      onKeyDown={event=>{if(event.key==="Escape")dismissTray();}}
    >
      <div className={styles.head}>
        <Heart size={16} fill="currentColor" aria-hidden="true"/>
        <strong>Favoritlər</strong>
        <span className={styles.count}>{ready ? total : shown.length}</span>
      </div>
      <ul className={styles.items}>
        {shown.map(item => <Slot
          key={item.key}
          item={item}
          fresh={flight?.key === item.key}
          delayed={flies && flight?.key === item.key && Boolean(item.image)}
          tabbable={visible}
          register={element => { if (element) slots.current.set(item.key, element); else slots.current.delete(item.key); }}
        />)}
      </ul>
      <Link prefetch={false} className={styles.all} href="/favorites" tabIndex={visible ? 0 : -1} onClick={closeTray}>Hamısına bax {total>8 ? "("+total+")" : ""}<ArrowRight size={16}/></Link>
      <button className={styles.close} type="button" aria-label="Bağla" tabIndex={visible ? 0 : -1} onClick={dismissTray}><X size={16}/></button>
    </div>
    {ghost && <FlyingPicture key={ghost.key} image={ghost.image} from={ghost.from} to={ghost.to} onDone={() => setGhost(null)}/>}
  </>;
}

type DOMRectLike = { left: number; top: number; width: number; height: number };

function Slot({ item, fresh, delayed, tabbable, register }: { item: TrayItem; fresh: boolean; delayed: boolean; tabbable: boolean; register: (element: HTMLLIElement | null) => void }) {
  const Icon = KIND_ICON[item.kind];
  return <li ref={register} className={`${styles.slot} ${fresh ? styles.fresh : ""} ${delayed ? styles.afterFlight : ""}`} title={item.title}>
    <Link prefetch={false} href={item.href} className={styles.thumb} tabIndex={tabbable ? 0 : -1} aria-label={`${KIND_LABEL[item.kind]}: ${item.title}`}>
      {item.image ? <img src={item.image} alt="" /> : <span>{item.title.slice(0, 1)}</span>}
    </Link>
    <span className={styles.kind} aria-hidden="true"><Icon size={10} fill={item.kind === "products" ? "currentColor" : "none"}/></span>
    <button className={styles.remove} type="button" tabIndex={tabbable ? 0 : -1} aria-label={`${item.title} — favoritlərdən çıxar`} onClick={() => void changeFavorite(item.kind, item.id, true)}><X size={10}/></button>
  </li>;
}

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
