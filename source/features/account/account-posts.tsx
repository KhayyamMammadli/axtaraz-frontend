"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Rss } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useSession } from "@/features/auth/session";
import { accountJson } from "@/features/auth/account-scope";
import { readPostDraft } from "@/features/posts/post-draft";
import { formatPostDate } from "@/features/posts/api";
import { publicPostLink, publicationLabel, publicationStatuses, type OwnerPost } from "./author-content";
import styles from "./author-content.module.css";

function PostRow({ post }: { post: OwnerPost }) {
  const href = publicPostLink(post);
  const date = formatPostDate(post.created_at);
  const [failed, setFailed] = useState(false);
  return <article className={styles.post}>
    <span className={styles.picture}>
      {post.image && !failed ? <img src={post.image} alt="" loading="lazy" onError={() => setFailed(true)}/> : <Rss size={21} aria-hidden="true"/>}
    </span>
    <div>
      <span className={styles.status} data-state={post.status}>{publicationLabel(post.status)}</span>
      <h3>{href ? <Link prefetch={false} href={href}>{post.title}</Link> : post.title}</h3>
      <p>{[date, post.views != null ? post.views + " baxış" : ""].filter(Boolean).join(" · ")}</p>
    </div>
  </article>;
}

export function AccountPosts({ listView }: { listView: boolean }) {
  const { customer, loading, error } = useSession();
  if (loading) return <LoadingSpinner label="Hesab yoxlanılır"/>;
  if (!customer || error) return <p role="alert">{error || "Bloqlara baxmaq üçün daxil olun."}</p>;
  return <AuthorDashboard key={customer.id} customerId={customer.id} listView={listView}/>;
}

function AuthorDashboard({ customerId, listView }: { customerId: number; listView: boolean }) {
  const [posts, setPosts] = useState<OwnerPost[]>();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => {
    try {
      const saved = readPostDraft(sessionStorage.getItem("axtar:post:v1:" + customerId));
      setDraft(saved ? saved.data.title.trim() || "Adsız qaralama" : "");
    } catch { setDraft(""); }
  }, [customerId]);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    void accountJson("/api/my/posts", { signal: controller.signal }).then(({ response, payload }) => {
      if (!response.ok || payload?.success !== true || !Array.isArray(payload.data)) throw new Error();
      if (!controller.signal.aborted) setPosts(payload.data);
    }).catch(() => { if (!controller.signal.aborted) setError("Bloqlar yüklənmədi."); });
    return () => controller.abort();
  }, [attempt]);

  const filtered = posts?.filter(post => !status || post.status === status) ?? [];
  const perPage = 12;
  const lastPage = Math.ceil(filtered.length / perPage);
  return <div className={styles.panel}>
    <div className={styles.header}>
      {posts?.length ? <select aria-label="Bloq statusu" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}>
        <option value="">Hamısı ({posts.length})</option>
        {publicationStatuses.map(item => {
          const count = posts.filter(post => post.status === item.value).length;
          return count > 0 && <option key={item.value} value={item.value}>{item.label} ({count})</option>;
        })}
      </select> : <span/>}
      <Link prefetch={false} href="/posts/create"><Plus size={17}/>Yeni bloq</Link>
    </div>
    {draft && <Link prefetch={false} href="/posts/create" className={styles.note}>Qaralamaya davam et · {draft}</Link>}
    {error ? <div role="alert" className={styles.error}>{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button></div>
      : !posts ? <LoadingSpinner label="Bloqlar yüklənir" size="page"/>
      : !posts.length ? <div className={styles.empty}><Rss size={32}/><h2>Hələ bloq yoxdur</h2><p>İlk yazınızı “Yeni bloq” düyməsi ilə yaradın.</p></div>
      : <>
        <div className={styles.grid} data-list={listView}>
          {filtered.slice((page - 1) * perPage, page * perPage).map(post => <PostRow key={post.id} post={post}/>)}
        </div>
        {lastPage > 1 && <nav className={styles.pages} aria-label="Bloq səhifələri">
          <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>Əvvəlki</button>
          <span aria-live="polite">{page} / {lastPage}</span>
          <button type="button" disabled={page === lastPage} onClick={() => setPage(page + 1)}>Növbəti</button>
        </nav>}
        <p className={styles.note}>Redaktə və silmə üçün <Link prefetch={false} href="/messages?view=support&ticket=new">dəstəyə yazın</Link>.</p>
      </>}
  </div>;
}
