"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Rss } from "lucide-react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useSession } from "@/features/auth/session";
import { readPostDraft } from "@/features/posts/post-draft";
import { authorPosts, publicPostLink, type AuthorPost, type AuthorPosts } from "./author-content";
import styles from "./account-cabinet.module.css";
import management from "./author-content.module.css";

const statuses: Record<string, string> = {
  active: "Aktiv", pending: "Yoxlanışda", rework: "Dəyişiklik yoxlanılır", banned: "İmtina edilib",
};

function PostTitle({ post }: { post: AuthorPost }) {
  const href = publicPostLink(post);
  return href ? <Link prefetch={false} href={href}>{post.title}</Link> : <strong>{post.title}</strong>;
}

function PostList({ posts, listView }: { posts: AuthorPost[]; listView: boolean }) {
  if (listView) return <div className={styles.tableWrap}>
    <table className={styles.listingTable}>
      <caption className="sr-only">Ən çox oxunan bloqlarım</caption>
      <thead><tr><th scope="col">Bloq</th><th scope="col">Baxış</th><th scope="col">Status</th></tr></thead>
      <tbody>{posts.map(post => <tr key={post.id}>
        <td><div className={styles.businessTableIdentity}>
          {post.image && <img src={post.image} alt=""/>}<PostTitle post={post}/>
        </div></td>
        <td>{post.views}</td>
        <td>{statuses[post.status] ?? "Məlum deyil"}</td>
      </tr>)}</tbody>
    </table>
  </div>;
  return <div className={styles.postCards}>
    {posts.map(post => <article className={management.post} key={post.id}>
      {post.image ? <img src={post.image} alt="" loading="lazy"/> : <Rss size={24} aria-hidden="true"/>}
      <div><h3><PostTitle post={post}/></h3><p>{statuses[post.status] ?? "Məlum deyil"} · {post.views} baxış</p></div>
    </article>)}
  </div>;
}

export function AccountPosts({ listView }: { listView: boolean }) {
  const { customer, loading, error } = useSession();
  if (loading) return <LoadingSpinner label="Hesab yoxlanılır"/>;
  if (!customer || error) return <p role="alert">{error || "Bloqlara baxmaq üçün daxil olun."}</p>;
  return <AuthorDashboard key={customer.id} customerId={customer.id} listView={listView}/>;
}

function AuthorDashboard({ customerId, listView }: { customerId: number; listView: boolean }) {
  const [posts, setPosts] = useState<AuthorPosts>();
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    try {
      const saved = readPostDraft(sessionStorage.getItem("axtar:post:v1:" + customerId));
      setDraft(saved ? saved.data.title.trim() || "Adsız qaralama" : "");
    } catch { setDraft(""); }
  }, [customerId]);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    void fetch("/api/my/statistics?days=30", { signal: controller.signal, cache: "no-store" })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok || payload?.success !== true) throw new Error("Bloqlar yüklənmədi.");
        if (!controller.signal.aborted) setPosts(authorPosts(payload.data?.posts));
      })
      .catch(() => { if (!controller.signal.aborted) setError("Bloqlar yüklənmədi."); });
    return () => controller.abort();
  }, [attempt]);

  return <div className={styles.businessPanel}>
    <div className={styles.businessHeading}><h2>Bloqlarım{posts ? " · " + posts.total : ""}</h2>
      <Link prefetch={false} href="/posts/create"><Plus size={17}/> Yeni bloq yarat</Link></div>
    {draft && <Link prefetch={false} href="/posts/create" className={management.note}>Qaralamaya davam et · {draft}</Link>}
    {error ? <p role="alert" className={management.note}>{error} <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button></p>
      : !posts ? <LoadingSpinner label="Bloqlar yüklənir" size="page"/>
      : posts.total === 0 ? <div className={styles.empty}><Rss size={35}/><h2>Hələ bloq yoxdur</h2><p>İlk bloqunuzu yaradaraq başlayın.</p></div>
      : <>
        <p className={management.note}>{posts.items.length ? `Ən çox oxunan bloqlar · ${posts.items.length} yazı` : "Statistikada oxunma siyahısı hələ boşdur."}
          {" "}Redaktə və silmə üçün <Link prefetch={false} href="/messages?view=support&ticket=new">dəstəyə yazın</Link>.</p>
        {posts.items.length > 0 && <PostList listView={listView} posts={posts.items}/>}
      </>}
  </div>;
}
