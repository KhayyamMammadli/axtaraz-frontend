"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Heart, Share2 } from "lucide-react";
import { authorHref, topicScore } from "./post-utils";
import { postDirectoryHref } from "./post-filter-url";

import { ImageViewer } from "@/components/image-viewer";
import { listingClicks } from "./listing-click";
import { relatedProducts, postTags, postInfo, postGallery, getPostImage, type BlogPost } from "./api";
import { useFavorite } from "@/features/favorites/favorites-store";
import { articleLayout, plainArticle } from "./article-images";
import { PostHelpfulness } from "./post-helpfulness";
import { PostCard } from "./post-card";
import { GuideCover, guideDesign } from "./guide-cover";
import styles from "./post-detail.module.css";

export function PostDetail({ post, similar, draft = false }: { draft?: boolean; post: BlogPost; similar: BlogPost[] }) {
  const guide = post.id < 0 && post.localGuide ? guideDesign[post.localGuide] : null;
  const byline = authorHref(post);
  const matched = similar.filter(item => topicScore(post, item) > 0);
  const stories = matched.length ? matched : similar;
  const { saved, busy: favoritePending, toggle: toggleFavorite } = useFavorite("posts", post.id, { title: post.title, image: post.attachment_full || getPostImage(post), href: `/post/${post.slug}` });
  const [preview, setPreview] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [recordListingClick] = useState(() => listingClicks());
  const galleryRef = useRef<HTMLDivElement>(null);
  const touchingGallery = useRef(false);
  const lastGalleryInteraction = useRef(0);
  const opener = useRef<HTMLButtonElement | null>(null);
  const tags = postTags(post);
  const links = relatedProducts(post).filter(item => item.id_slug?.trim());
  const { blocks, gallery } = articleLayout(post.description ?? "", draft ? post.images_full ?? [] : postGallery(post));
  const inline = blocks.flatMap(block => "src" in block ? [block.src] : []);
  const photos = [...inline, ...gallery];
  useEffect(() => {
    if (gallery.length < 2) return;
    const interval = window.setInterval(() => {
      const track = galleryRef.current;
      if (!track || preview !== null || touchingGallery.current || document.hidden || track.contains(document.activeElement) || Date.now() - lastGalleryInteraction.current < 4500 || !window.matchMedia("(max-width: 640px)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const bounds = track.getBoundingClientRect();
      if (bounds.bottom <= 0 || bounds.top >= window.innerHeight) return;
      const slideWidth = track.firstElementChild?.getBoundingClientRect().width || track.clientWidth;
      const current = Math.round(track.scrollLeft / slideWidth);
      const next = (current + 1) % track.children.length;
      track.scrollTo({ left: next * slideWidth, behavior: "smooth" });
    }, 4000);
    return () => window.clearInterval(interval);
  }, [preview, gallery.length]);
  const cover = post.attachment_full || getPostImage(post);
  const { author, logo, date, category, minutes, related } = postInfo(post);
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: post.title, url: window.location.href });
      else { await navigator.clipboard.writeText(window.location.href); setNotice("Keçid kopyalandı."); }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setNotice("Keçid paylaşılmadı. Yenidən cəhd edin.");
    }
  }
  return <div className={`page-shell ${styles.page}`} data-post-detail>
    <nav className={styles.breadcrumb} aria-label="Səhifə yolu">
      <Link prefetch={false} href="/" className={styles.home}>Ana səhifə</Link>
      <Link prefetch={false} href="/posts"><ArrowLeft size={18} aria-hidden="true"/>Bloqlar</Link>
    </nav>
    <article>
      <header className={styles.title}>
        <div className={styles.topics}>
          {category && <Link prefetch={false} className={styles.category} href={postDirectoryHref("", { postCategory: [category] })}>{category}</Link>}
          <div className={styles.actions}>{(draft || post.id > 0) && <button type="button" aria-label={saved ? "Seçilmişlərdən çıxar" : "Seçilmişlərə əlavə et"} aria-pressed={saved} disabled={favoritePending} onClick={event => void toggleFavorite(event)}><Heart size={20} fill={saved ? "currentColor" : "none"}/></button>}<button aria-label="Paylaş" onClick={share}><Share2 size={19}/></button></div>
        </div>
        <h1>{post.title}</h1>
        {post.short_description && post.short_description.trim() !== plainArticle(post.description) && post.short_description.trim() !== post.title.trim() && <p className={styles.summary}>{post.short_description}</p>}
        <div className={styles.meta}>
          {author && <div className={styles.author}>
            {logo && <img src={logo} alt="" onError={event => { event.currentTarget.hidden = true; }}/>}
            <strong>{byline ? <Link prefetch={false} href={byline}>{author}</Link> : author}</strong>
          </div>}
          <div className={styles.stats}>
            {date && <time dateTime={post.created_at}>{date}</time>}
            {minutes > 0 && <span>{minutes} dəq oxu</span>}
            {links.length > 0 ? <a href="#related-products">{links.length} əlaqəli elan</a> : related > 0 && <span>{related} əlaqəli elan</span>}
          </div>
        </div>
      </header>
      {(guide || cover) && <div className={styles.hero}>{guide && post.localGuide ? <GuideCover hero topic={post.localGuide}/> : cover && <img src={cover} alt={post.title}/>}</div>}
      <section className={styles.content} aria-label="Bloq mətni">
        {blocks.length > 0 && <div className={styles.text}>{blocks.map((block, index) => {
          if ("src" in block) return <button key={block.src} type="button" className={styles.inlineImage}
            onClick={event => { opener.current = event.currentTarget; setPreview(inline.indexOf(block.src)); }}
            aria-label="Mətn şəklini böyüt">
            <img src={block.src} alt={post.title} loading="lazy"/>
          </button>;
          const heading = block.text.match(/^#{2,3}\s+([^\n]+)$/);
          return heading ? <h2 key={index}>{heading[1]}</h2> : <p key={index}>{block.text}</p>;
        })}</div>}
        {gallery.length > 0 && <div ref={galleryRef} className={styles.gallery} aria-label="Bloq şəkilləri"
          onTouchStart={() => { touchingGallery.current = true; }}
          onTouchEnd={() => { touchingGallery.current = false; lastGalleryInteraction.current = Date.now(); }}
          onTouchCancel={() => { touchingGallery.current = false; lastGalleryInteraction.current = Date.now(); }}>
          {gallery.map((src, index) => <button key={src} type="button" onClick={event => { opener.current = event.currentTarget; setPreview(inline.length + index); }} aria-label={`${index + 1}-ci bloq şəklini böyüt`}>
            <img src={src} alt="" loading="lazy"/>
          </button>)}
        </div>}
      </section>
      {tags.length > 0 && <nav className={styles.tags} aria-label="Mövzular">{tags.map(tag => <Link prefetch={false} key={tag} href={postDirectoryHref(tag, {})}>#{tag}</Link>)}</nav>}
      {links.length > 0 && <section id="related-products" className={styles.productLinks}>
      <h2>Əlaqəli elanlar</h2>
      {links.map(item => <Link prefetch={false} key={item.id} onClick={event => recordListingClick(post.id, item.id, event)}
        onAuxClick={event => recordListingClick(post.id, item.id, event)} href={"/ad/" + encodeURIComponent(item.id_slug!)}>{item.title || "Elan № " + item.id}</Link>)}
      </section>}
      {guide && <nav className={styles.productLinks} aria-label="Mövzu üzrə keçid"><Link prefetch={false} href={guide.href}>{guide.label} →</Link></nav>}
      {!draft && !links.length && !guide && <section id="related-products" className={styles.unavailableLinks}>
        <h2>Əlaqəli elanlar</h2>
        <p>Hazırda bu bloqa aid əlçatan elan yoxdur.</p>
        {byline?.startsWith("/ownerships/") && <Link prefetch={false} href={byline}>Biznesə bax</Link>}
        <Link prefetch={false} href="/full-search">Bütün elanlara bax</Link>
      </section>}
      {!draft && <PostHelpfulness postId={post.id}/>}
    </article>
    {stories.length>0 && <section className={styles.related}><div className={styles.heading}><h2>{matched.length ? "Oxşar mövzular" : "Digər bloqlar"}</h2><Link prefetch={false} href="/posts">Hamısı<img src="/img/arrow-right.svg" alt=""/></Link></div><div className={styles.posts}>{stories.map(item=><PostCard key={item.id} post={item}/>)}</div></section>}
    {preview !== null && <ImageViewer title={post.title} images={photos.map(src=>({src,alt:post.title}))} initialIndex={preview} onClose={() => { setPreview(null); requestAnimationFrame(() => opener.current?.focus({ preventScroll: true })); }}/>}
    {notice && <button className={styles.notice} onClick={()=>setNotice("")}>{notice}</button>}
  </div>;
}
