"use client";

import Link from "next/link";
import { Pencil, Trash2, Heart, Tag, ArrowRight, BadgeCheck, CircleUserRound } from "lucide-react";
import { formatPostDate, getPostAuthor, getPostImage, type BlogPost } from "./api";
import { useFavorite } from "@/features/favorites/favorites-store";
import styles from "./post-card.module.css";

export function PostCard({ post, favoriteRemoval = false, onEdit, onDelete }: { post: BlogPost; favoriteRemoval?: boolean; onEdit?: () => void; onDelete?: () => void }) {
  const { saved, busy, toggle, remove } = useFavorite("posts", post.id, { title: post.title, image: getPostImage(post), href: `/post/${post.slug}` });
  if (favoriteRemoval) return <article className="favorite-blog-card">
    <Link href={`/post/${post.slug}`} className="favorite-blog-image">{getPostImage(post) && <img src={getPostImage(post)} alt={post.title} />}</Link>
    <button className="favorite-remove-button favorite-blog-remove" type="button" aria-label="Bloqu favoritlərdən sil" disabled={busy} onClick={() => void remove()}><Trash2 size={17}/></button>
    <div className="favorite-blog-copy"><h2><Link href={`/post/${post.slug}`}>{post.title}</Link></h2><p>{post.short_description || post.description || ""}</p></div>
  </article>;

  const author = getPostAuthor(post);
  const image = getPostImage(post);
  const href = `/post/${post.slug}`;
  const isManaged = Boolean(onEdit || onDelete);
  return <article className={`${styles.card} ${isManaged ? styles.managedCard : ""}`}>
    {isManaged && <div className={styles.ownerActions}>
      {onEdit && <button type="button" onClick={onEdit} aria-label={`${post.title} — redaktə et`}><Pencil size={16}/></button>}
      {onDelete && <button type="button" onClick={onDelete} aria-label={`${post.title} — sil`}><Trash2 size={16}/></button>}
    </div>}
    <Link href={href} className={styles.image} aria-label={post.title}>
      {image && <img src={image} alt={post.title} loading="lazy" />}
    </Link>
    <div className={styles.body}>
      <div className={styles.meta}>
        <span className={styles.category}><span className={styles.tag}><Tag size={14}/></span>Bloq kateqoriyası</span>
        {author && <span className={styles.author} title={author}><CircleUserRound size={19}/><span>{author}</span><BadgeCheck size={19}/></span>}
      </div>
      <h2><Link href={href}>{post.title}</Link></h2>
      <p>{post.short_description || post.description || ""}</p>
      <footer><time dateTime={post.created_at}>{formatPostDate(post.created_at)}</time><Link href={href} className={styles.read}>{isManaged ? `${post.view_count ?? 0} baxış` : "Bloqu oxu"} <ArrowRight size={17}/></Link>
        <button className={styles.favorite} type="button" aria-pressed={saved} disabled={busy} aria-label={saved ? "Bloqu seçilmişlərdən çıxar" : "Bloqu seçilmişlərə əlavə et"} onClick={event => void toggle(event)}>
          <Heart size={17} fill={saved ? "currentColor" : "none"}/>
        </button></footer>
    </div>
  </article>;
}
