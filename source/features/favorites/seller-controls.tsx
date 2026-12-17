"use client";

import { useSyncExternalStore, useState } from "react";
import Link from "next/link";
import { Check, Plus, X } from "lucide-react";
import { useSession } from "@/features/auth/session";
import { readSellers, toggleSeller, type FollowedSeller } from "./followed-sellers";
import styles from "./favorites.module.css";

const changed = "axtar.sellers.changed";

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(changed, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(changed, refresh);
  };
}

function useFollowedSellers() {
  const { customer, loading, error } = useSession();
  const key = !loading && !error ? `axtar.sellers.v1.${customer?.id ?? "guest"}` : null;
  const [failed, setFailed] = useState(false);
  function snapshot() {
    try { return key ? localStorage.getItem(key) : null; }
    catch { return null; }
  }
  const stored = useSyncExternalStore(subscribe, snapshot, () => null);
  function toggle(seller: FollowedSeller) {
    if (!key) return;
    try {
      const next = toggleSeller(readSellers(snapshot()), seller);
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(changed));
      setFailed(false);
    } catch { setFailed(true); }
  }
  return { sellers: readSellers(stored), toggle, failed, ready: Boolean(key) };
}

const failure = "Satıcını bu brauzerdə yadda saxlamaq mümkün olmadı.";

export function FollowSeller({ seller, className }: { seller: FollowedSeller; className: string }) {
  const { sellers, toggle, failed, ready } = useFollowedSellers();
  const saved = sellers.some(item => item.id === seller.id);
  return <>
    <button type="button" className={className} disabled={!ready} aria-pressed={saved}
      title="Bu brauzerdə Seçilmişlər bölməsində saxlanılır" onClick={() => toggle(seller)}>
      {saved ? <Check size={16} /> : <Plus size={16} />}
      {saved ? "İzlənir" : "İzlə"}
    </button>
    {failed && <small role="alert">{failure}</small>}
  </>;
}

export function FollowedSellers() {
  const { sellers, toggle, failed } = useFollowedSellers();
  if (!sellers.length) return null;
  return <details className={styles.sellers}>
    <summary>İzlədiyim satıcılar ({sellers.length})</summary>
    <small>Yalnız bu brauzerdə saxlanılır.</small>
    {sellers.map(seller => <div key={seller.id}>
      <Link href={seller.href} prefetch={false}>{seller.name}</Link>
      <button type="button" onClick={() => toggle(seller)} aria-label={seller.name + " — izləməni dayandır"}><X size={17} /></button>
    </div>)}
    {failed && <p role="alert">{failure}</p>}
  </details>;
}
