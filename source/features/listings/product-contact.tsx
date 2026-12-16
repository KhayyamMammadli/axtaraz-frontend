"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, MessageCircle, Phone, Plus, UserRound } from "lucide-react";
import { profileLogoSources } from "@/features/auth/types";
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

export function SellerProfile({ seller, own = false }: { seller: Seller; own?: boolean }) {
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const src = seller.image && profileLogoSources(seller.image)[index];
  const business = seller.href.startsWith("/ownerships/");
  return (
    <div className={styles.sellerProfile}>
      <Link className={styles.sellerIdentity} href={seller.href} prefetch={business ? null : false}>
        <span className={styles.avatar}>
          {!loaded && <UserRound size={24} />}
          {src && (
            <img
              key={src}
              src={src}
              alt=""
              hidden={!loaded}
              onLoad={() => setLoaded(true)}
              onError={() => { setLoaded(false); setIndex((value) => value + 1); }}
            />
          )}
        </span>
        <span>
          <strong>{seller.name}</strong>
          <small>{business ? "Biznes" : "Fərdi satıcı"}</small>
          {seller.responseTime && <small className={styles.membership}>Tipik cavab müddəti · {seller.responseTime}</small>}
        </span>
      </Link>
      {business && !own && <FollowBusiness seller={seller} />}
      <Link className={styles.sellerLink} href={seller.href} prefetch={business ? null : false}>
        {seller.listingCount ? `Bütün elanlar (${seller.listingCount})` : business ? "Bütün elanlarına bax" : "Satıcının elanları"}
        <ArrowRight size={16} />
      </Link>
    </div>
  );
}

export function ProductContact({
  phone,
  phoneHref,
  messageHref,
  mobile = false,
}: {
  phone: string;
  phoneHref: string;
  messageHref: string;
  mobile?: boolean;
}) {
  return (
    <div className={mobile ? styles.mobileContact : styles.contact} role="group" aria-label="Satıcı ilə əlaqə">
      {phoneHref && (
        <a href={phoneHref}>
          <Phone size={18} />
          {mobile ? "Zəng et" : phone}
        </a>
      )}
      <Link href={messageHref}>
        <MessageCircle size={18} />
        Mesaj yaz
      </Link>
    </div>
  );
}
