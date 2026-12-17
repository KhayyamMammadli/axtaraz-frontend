"use client";

import { Bell, BellRing, Check, Pause, Play, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { frequencies, nextCheck, reconcile, type Frequency, type Subscription } from "./tracking";
import { useSubscriptions } from "./use-tracking";
import { Panel } from "./panel";
import styles from "./plus.module.css";

type Target = Pick<Subscription, "href" | "label">;

type Hit = { id: string; slug: string; title: string };

export function Subscribe({ target, hits, partial }: { target: Target; hits: Hit[]; partial: boolean }) {
  const ids = useMemo(() => hits.map(hit => hit.id), [hits]);
  const { rows, ready, error, update } = useSubscriptions();
  const row = rows.find(item => item.href === target.href);
  const [open, setOpen] = useState(false);
  const [choice, choose] = useState<Frequency>("daily");
  const [message, setMessage] = useState("");
  const router = useRouter();
  const active = row && !row.paused;

  useEffect(() => {
    if (!active || error) return;
    const now = Date.now();
    if (now < nextCheck(row.since, row.frequency)) return;
    update(list => {
      const current = list.find(item => item.href === target.href);
      if (!current) return list;
      const next = reconcile(current, ids, now);
      return next === current ? list : list.map(item => item === current ? next : item);
    });
  }, [active, row, ids, target.href, update, error]);

  useEffect(() => {
    if (!active || error) return;
    // Only refresh a visible subscribed search. Never poll unrelated pages or hidden tabs.
    const due = nextCheck(row.since, row.frequency);
    let last = Date.now();
    function refresh() {
      const now = Date.now();
      if (document.visibilityState !== "visible" || now < due || now - last < 60_000) return;
      last = now;
      router.refresh();
    }
    const timer = window.setInterval(refresh, 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [active, row, router, error]);

  function save() {
    const entry: Subscription = {
      ...target, frequency: choice, paused: false, since: Date.now(),
      known: row && !row.paused ? row.known : ids, unread: [],
    };
    if (update(list => [entry, ...list.filter(item => item.href !== target.href)])) {
      setMessage(row ? "Abunəlik yeniləndi." : "Abunəlik bu brauzerdə saxlanıldı.");
    }
  }
  function change(remove: boolean) {
    if (!row) return;
    if (update(list => list.flatMap(item => item.href !== row.href ? [item] : remove ? []
      : [{ ...item, paused: !row.paused, known: ids, unread: [], since: Date.now() }]))) setOpen(false);
  }
  return <div className={styles.action}>
    <button type="button" aria-haspopup="dialog" className={styles.subscribe} aria-pressed={!!active}
      onClick={() => { choose(row?.frequency ?? "daily"); setMessage(""); setOpen(true); }}>
      {active ? <BellRing size={16}/> : <Bell size={16}/>}
      {active ? row.unread.length ? row.unread.length + " yeni" : "Abunəsiniz" : row ? "Fasilədə" : "Abunə ol"}
    </button>
    {open && <Panel title={row ? "Axtarış abunəliyi" : "Axtarışa abunə ol"} close={() => setOpen(false)}>
      <p className={styles.subject}>{target.label}</p>
      {row && row.unread.length > 0 && <>
      <div className={styles.note} role="status">
        {row.unread.length} yeni uyğun nəticə göründü.
        <button type="button" onClick={() => {
          if (update(list => list.map(item => item.href === row.href ? { ...item, unread: [] } : item))) setOpen(false);
        }}>Baxdım</button>
      </div>
      <div className={styles.matches}>
        {hits.filter(hit => row.unread.includes(hit.id)).map(hit => (
          <Link key={hit.id} prefetch={false} href={`/${hit.slug.startsWith("sample-") ? "sample-ad" : "ad"}/${encodeURIComponent(hit.slug)}`}>{hit.title}</Link>
        ))}
      </div>
      </>}
      <fieldset className={styles.choices}>
        <legend>Yeni elanlardan nə vaxt xəbər almaq istəyirsiniz?</legend>
        {(Object.keys(frequencies) as Frequency[]).map(value => <label key={value}>
          {frequencies[value]}
          <input type="radio" name="frequency" checked={choice === value} onChange={() => { choose(value); setMessage(""); }}/>
        </label>)}
      </fieldset>
      <p className={styles.hint}>Nəticələr bu brauzerdə axtarışı açanda və səhifə açıq qaldıqca yoxlanır. “Dərhal” seçimində hər dəqiqə yenilənir. Sayt bağlı olanda bildiriş göndərilmir.{partial && " Yalnız yüklənmiş nəticələr müqayisə olunur."}</p>
      {error && <p role="alert">{error}</p>}
      {message ? <div className={styles.note} role="status"><Check size={17}/>{message}<Link href="/favorites">Seçilmişlər</Link></div>
        : <button type="button" disabled={!ready} className={styles.primary} onClick={save}>{row ? row.paused ? "Abunəliyi davam etdir" : "Yadda saxla" : "Abunə ol"}</button>}
      {row && <div className={styles.controls}>
        <button type="button" onClick={() => change(false)}>{row.paused ? <Play size={15}/> : <Pause size={15}/>}{row.paused ? "Davam et" : "Dayandır"}</button>
        <button type="button" onClick={() => change(true)}><Trash2 size={15}/>Abunəliyi sil</button>
      </div>}
    </Panel>}
  </div>;
}
