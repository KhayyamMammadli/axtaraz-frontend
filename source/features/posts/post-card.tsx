"use client";

import { plainArticle } from "@/features/posts/article-images";
import Link from "next/link";
import { Pencil, Trash2, Heart, ArrowRight, BookOpen, CircleUserRound } from "lucide-react";
import { relatedProducts, formatPostDate, getPostImage, postInfo, type BlogPost } from "./api";
import { useFavorite } from "@/features/favorites/favorites-store";
import { GuideCover } from "./guide-cover";
import styles from "./post-card.module.css";

export function PostCard({ post, favoriteRemoval = false, onEdit, onDelete }: { post: BlogPost; favoriteRemoval?: boolean; onEdit?: () => void; onDelete?: () => void }) {
  const { saved, busy, toggle, remove } = useFavorite("posts", post.id, { title: post.title, image: getPostImage(post), href: `/post/${post.slug}` });
  if (favoriteRemoval) return <article className="favorite-blog-card">
    <Link prefetch={false} href={`/post/${post.slug}`} className="favorite-blog-image">{getPostImage(post) && <img src={getPostImage(post)} alt={post.title} />}</Link>
    <button className="favorite-remove-button favorite-blog-remove" type="button" aria-label="Bloqu favoritlərdən sil" disabled={busy} onClick={() => void remove()}><Trash2 size={17}/></button>
    <div className="favorite-blog-copy"><h2><Link prefetch={false} href={`/post/${post.slug}`}>{post.title}</Link></h2><p>{post.short_description || plainArticle(post.description)}</p></div>
  </article>;

  const { author, category, logo, date, minutes, related } = postInfo(post);
  const image = getPostImage(post);
  const hasLinks = relatedProducts(post).some(item => item.id_slug?.trim());
  const href = `/post/${post.slug}`;
  if (!onEdit && !onDelete) {
    const summary = (post.short_description || plainArticle(post.description)).replace(/<[^>]*>|&nbsp;/gi, " ").trim();
    return <article className={styles.publicCard} data-author-id={post.ownership_id || post.created_by?.id}>
      <Link prefetch={false} href={href} className={styles.story}>
        <div className={styles.cover}>
          <BookOpen size={32} aria-hidden="true" />
          {post.id < 0 && post.localGuide ? <GuideCover topic={post.localGuide}/> : image && <img src={image} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true; }} />}
        </div>
        <div className={styles.storyCopy}>
          {(category || minutes > 0 || related > 0) && <div className={styles.storyMeta}>
            {category && <span>{category}</span>}
            {minutes > 0 && <span>{minutes} dəq oxu</span>}
            {related > 0 && !hasLinks && <span>{related} əlaqəli elan</span>}
          </div>}
          <h2>{post.title}</h2>
          {summary && summary !== post.title && <p>{summary}</p>}
          {(author || date) && <footer>
            {author && <span className={styles.byline}>
              {logo && <img src={logo} alt="" loading="lazy" onError={event => { event.currentTarget.hidden = true; }}/>}
              <span>{author}</span>
            </span>}
            {date && <time dateTime={post.created_at}>{date}</time>}
          </footer>}
        </div>
      </Link>
      {hasLinks && <Link prefetch={false} className={styles.relatedLink} href={href + "#related-products"}>{related} əlaqəli elan →</Link>}
      {post.id > 0 && <button className={styles.saveStory} type="button" aria-pressed={saved} disabled={busy}
        aria-label={saved ? "Bloqu seçilmişlərdən çıxar" : "Bloqu seçilmişlərə əlavə et"} onClick={event => void toggle(event)}>
        <Heart size={22} fill={saved ? "currentColor" : "none"} />
      </button>}
    </article>;
  }
  return <article className={`${styles.card} ${styles.managedCard}`}>
    <div className={styles.ownerActions}>
      {onEdit && <button type="button" onClick={onEdit} aria-label={`${post.title} — redaktə et`}><Pencil size={16}/></button>}
      {onDelete && <button type="button" onClick={onDelete} aria-label={`${post.title} — sil`}><Trash2 size={16}/></button>}
    </div>
    <Link prefetch={false} href={href} className={styles.image} aria-label={post.title}>
      {image && <img src={image} alt={post.title} loading="lazy" />}
    </Link>
    <div className={styles.body}>
      <div className={styles.meta}>
        {author && <span className={styles.author} title={author}><CircleUserRound size={19}/><span>{author}</span></span>}
      </div>
      <h2><Link prefetch={false} href={href}>{post.title}</Link></h2>
      <p>{post.short_description || plainArticle(post.description)}</p>
      <footer><time dateTime={post.created_at}>{formatPostDate(post.created_at)}</time><Link prefetch={false} href={hasLinks ? href + "#related-products" : href} className={styles.read}>{hasLinks ? `${related} əlaqəli elan` : "Oxu"} <ArrowRight size={17}/></Link>
        <button className={styles.favorite} type="button" aria-pressed={saved} disabled={busy} aria-label={saved ? "Bloqu seçilmişlərdən çıxar" : "Bloqu seçilmişlərə əlavə et"} onClick={event => void toggle(event)}>
          <Heart size={17} fill={saved ? "currentColor" : "none"}/>
        </button></footer>
    </div>
  </article>;
}
