"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowUpRight, QrCode } from "lucide-react";
import { arrivalId, readCards, registryKey, updateCards, type CardAction } from "./card-registry-data";
import styles from "./card-registry.module.css";

export { newCardId } from "./card-registry-data";

const path = "/ownerships/aveo-academy";

function demo() {
  return process.env.NODE_ENV === "development" && typeof window !== "undefined"
    && window.location.pathname.replace(/\/$/, "") === path;
}

function snapshot() {
  if (!demo()) return null;
  try { return window.localStorage.getItem(registryKey); }
  catch { return ""; }
}

function subscribe(refresh: () => void) {
  window.addEventListener(registryKey, refresh);
  window.addEventListener("storage", refresh);
  return () => {
    window.removeEventListener(registryKey, refresh);
    window.removeEventListener("storage", refresh);
  };
}

function useCards() {
  return readCards(useSyncExternalStore(subscribe, snapshot, () => null));
}

function apply(action: CardAction) {
  if (!demo()) return false;
  const current = readCards(snapshot());
  if (!current) return false;
  const next = updateCards(current, action);
  if (!next) return false;
  if (next === current) return true;
  try {
    window.localStorage.setItem(registryKey, JSON.stringify(next));
    window.dispatchEvent(new Event(registryKey));
    return true;
  } catch { return false; }
}

export function registerCard(id: string, name: string, role: string) {
  return apply({ type: "register", id, name, role });
}

export function CardArrival({ onScan }: { onScan: () => void }) {
  const query = useSearchParams();
  const id = arrivalId(query);
  const cards = useCards();
  const last = useRef<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(demo());
    if (last.current === id) return;
    last.current = id;
    if (id && apply({ type: "scan", id })) queueMicrotask(onScan);
  }, [id, onScan]);

  if (!id || !ready) return null;
  const card = cards?.find(item => item.id === id);
  return <div className={styles.arrival} role="status">
    <QrCode size={18} aria-hidden="true"/>
    <span>{!card ? "Bu sınaq kartı brauzerdə tapılmadı." : card.disabled
      ? "Bu vizit kartı deaktiv edilib. Əlaqə üçün biznesin profilindən istifadə edin."
      : ["Yerli sınaq kartı", card.name, card.role].filter(Boolean).join(" · ")}</span>
  </div>;
}

export function CardRegistry() {
  const cards = useCards();
  const [confirm, setConfirm] = useState("");
  const [failed, setFailed] = useState(false);
  if (!cards) return <p role="alert">Bu brauzerdə sınaq kartlarını oxumaq mümkün olmadı.</p>;
  if (!cards.length) return null;

  function disable(id: string) {
    setFailed(!apply({ type: "disable", id }));
    setConfirm("");
  }

  return <section className={styles.registry}>
    <h3>Əməkdaşların vizit kartları</h3>
    <p>QR keçidinin açılması və kartın deaktiv edilməsi yalnız bu brauzerdə sınaqdan keçirilir.</p>
    <ul>{cards.map(card => <li key={card.id}>
      <div className={styles.person}>
        <strong>{card.name}</strong>
        <span>{[card.role, "№ " + card.id.slice(-6).toUpperCase()].filter(Boolean).join(" · ")}</span>
      </div>
      <span className={styles.count}>QR keçidi · {card.scans.toLocaleString("az-AZ")} açılış</span>
      {card.disabled ? <span className={styles.status}>Deaktiv</span>
        : confirm === card.id ? <div className={styles.actions}>
          <span>Kart deaktiv edilsin?</span>
          <button type="button" onClick={() => setConfirm("")}>Ləğv et</button>
          <button type="button" onClick={() => disable(card.id)}>Təsdiqlə</button>
        </div> : <div className={styles.actions}>
          <a href={path + "?card=" + card.id} target="_blank" rel="noopener noreferrer">
            Keçidi sına <ArrowUpRight size={15} aria-hidden="true"/>
          </a>
          <button type="button" aria-label={card.name + " üçün kartı deaktiv et"}
            onClick={() => setConfirm(card.id)}>Deaktiv et</button>
        </div>}
    </li>)}</ul>
    {failed && <p role="alert">Kartı deaktiv etmək mümkün olmadı.</p>}
  </section>;
}
