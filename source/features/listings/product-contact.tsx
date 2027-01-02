"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, MessageCircle, Phone, Plus, UserRound } from "lucide-react";
import { profileLogoSources } from "@/features/auth/types";
import { FollowSeller } from "@/features/favorites/seller-controls";
import { BirlikLogo } from "@/app/ownerships/birlik/cover";
import { birlikId } from "@/features/ownerships/business-contact";
import { useFavorite } from "@/features/favorites/favorites-store";
import type { Listing } from "./data";
import styles from "./product-detail.module.css";

type Seller = NonNullable<Listing["seller"]>;

function FollowBusiness({ seller }: { seller: Seller }) {
  const { saved, busy, toggle } = useFavorite("ownerships", seller.id, {
    title: seller.name,
    image: seller.image,
    href: seller.href,
  });
  return (
    <button
      type="button"
      className={styles.follow}
      title="Biznes Seçilmişlərə əlavə olunur. Bu düymə bildirişləri aktivləşdirmir."
      onClick={(event) => void toggle(event)}
      disabled={busy}
      aria-pressed={saved}
    >
      {saved ? <Check size={16} /> : <Plus size={16} />}
      {saved ? "İzlənir" : "İzlə"}
    </button>
  );
}

function SampleFollow({ id }: { id: number }) {
  const key = "axtar.sample.follow." + id;
  const [following, setFollowing] = useState(false);
  useEffect(() => {
    try { setFollowing(sessionStorage.getItem(key) === "1"); } catch { /* tab storage unavailable */ }
  }, [key]);
  function toggle() {
    try {
      if (following) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, "1");
    } catch { /* The control still works for this page. */ }
    setFollowing(!following);
  }
  return <button type="button" className={styles.follow} aria-pressed={following} onClick={toggle}>
    {following ? <Check size={16}/> : <Plus size={16}/>}
    {following ? "İzlənir" : "İzlə"}
  </button>;
}

export function SellerProfile({
  seller, own = false, preview = false, sample = false, fallbackName, business = seller?.href.startsWith("/ownerships/"),
}: { seller?: Seller; own?: boolean; preview?: boolean; sample?: boolean; fallbackName: string; business?: boolean }) {
  const [index, setIndex] = useState(0);
  const follow = preview ? (
    <button type="button" className={styles.follow} disabled>
      <Plus size={16} aria-hidden="true" />İzlə
    </button>
  ) : own || !seller ? null
    : sample ? <SampleFollow id={seller.id} />
    : business ? <FollowBusiness seller={seller} />
    : <FollowSeller seller={seller} className={styles.follow} />;

  if (!seller) {
    return <div className={styles.sellerProfile}>
      <div className={styles.sellerIdentity}>
        <span className={styles.avatar}><UserRound size={24} /></span>
        <strong>{fallbackName}</strong>
      </div>
      {follow}
    </div>;
  }
  const src = seller.image && profileLogoSources(seller.image)[index];
  return (
    <div className={styles.sellerProfile}>
      <Link className={styles.sellerIdentity} href={seller.publicHref ?? seller.href} prefetch={false}>
        <span className={styles.avatar}>
          {business && seller.id === birlikId ? <BirlikLogo/> : src ? (
            <img
              key={src}
              src={src}
              alt=""
              onError={() => setIndex((value) => value + 1)}
            />
          ) : <UserRound size={24} />}
        </span>
        <span>
          <strong>{seller.name}</strong>
          <small>{business ? "Biznes" : "Fərdi satıcı"}</small>
          {seller.responseTime && <small className={styles.membership}>Tipik cavab müddəti · {seller.responseTime}</small>}
        </span>
      </Link>
      {follow}
      <Link className={styles.sellerLink} href={seller.publicHref ?? seller.href} prefetch={false}>
        {seller.listingCount ? `Bütün elanlar (${seller.listingCount})` : business ? "Bütün elanlarına bax" : "Satıcının elanları"}
        <ArrowRight size={16} />
      </Link>
    </div>
  );
}

export function ProductContact({
  phone,
  phoneHref,
  available,
  busy = false,
  error = "",
  messageHref,
  messageLabel = "Mesaj yaz",
  onSampleContact,
  preview = false,
  mobile = false,
  revealed,
  onReveal,
  onCall,
}: {
  phone: string;
  phoneHref: string;
  /** There is a number, even when the api hides it until "Nömrəni göstər" (onReveal loads it) */
  available: boolean;
  busy?: boolean;
  error?: string;
  messageHref: string;
  messageLabel?: string;
  onSampleContact?: () => void;
  preview?: boolean;
  mobile?: boolean;
  revealed: boolean;
  /** call: the mobile "Zəng et" button, which dials as soon as the number is loaded */
  onReveal: (call: boolean) => void;
  onCall: () => void;
}) {
  return (
    <div className={mobile ? styles.mobileContact : styles.contact} role="group" aria-label="Satıcı ilə əlaqə" title={preview ? "Əlaqə düymələri elan dərc olunandan sonra işləyəcək" : undefined}>
      {available && (!preview && phoneHref && (mobile || revealed) ? (
        <a href={phoneHref} onClick={onCall} aria-label={mobile ? "Zəng et" : `Zəng et, ${phone}`}>
          <Phone size={18} />
          {mobile ? "Zəng et" : phone}
        </a>
      ) : (
        <button type="button" onClick={preview ? undefined : () => onReveal(mobile)} disabled={preview || busy} aria-busy={busy}>
          <Phone size={18} />
          {mobile ? "Zəng et" : "Nömrəni göstər"}
        </button>
      ))}
      {preview || onSampleContact ? <button type="button" disabled={preview} onClick={preview ? undefined : onSampleContact}>
        <MessageCircle size={18} />
        {messageLabel}
      </button> : <Link prefetch={false} href={messageHref}>
        <MessageCircle size={18} />
        {messageLabel}
      </Link>}
      {error && <small className={styles.contactError} role="alert">{error}</small>}
    </div>
  );
}
