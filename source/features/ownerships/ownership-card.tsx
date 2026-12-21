"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { CreditCard, MapPin, Star, Trash2, Truck } from "lucide-react";

import { AcademyCardCover } from "@/app/ownerships/aveo-academy/cover";
import { academyId } from "./business-cards";
import { BirlikCardCover, BirlikLogo } from "@/app/ownerships/birlik/cover";
import { birlikId } from "./business-contact";
import { useFavorite } from "@/features/favorites/favorites-store";

export type OwnershipCardData = { id: string; name: string; count: string; image: string; avatar?: string };

export function OwnershipCard({ ownership, favoriteRemoval = false }: { ownership: OwnershipCardData; favoriteRemoval?: boolean }) {
  const academy = ownership.id === String(academyId);
  const birlik = ownership.id === String(birlikId);
  const { saved, busy, toggle, remove } = useFavorite("ownerships", Number(ownership.id), { title: ownership.name, image: ownership.avatar || ownership.image, href: `/ownerships/${ownership.id}` });
  function openBusiness(event: MouseEvent<HTMLElement>) {
    const link = (event.target as Element).closest<HTMLAnchorElement>("a");
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      link.target = window.matchMedia("(max-width: 640px)").matches ? "_self" : "_blank";
    }
  }
  return <article className="business-card" onClickCapture={openBusiness}>
    <Link className="business-cover" href={`/ownerships/${ownership.id}`} target="_blank" rel="noopener noreferrer" aria-label={ownership.name}>
      {birlik ? <BirlikCardCover/> : academy ? <AcademyCardCover/> : ownership.image && <img src={ownership.image} alt={ownership.name} />}
    </Link>
    <div className="business-avatar">{birlik ? <BirlikLogo/> : ownership.avatar || ownership.image ? <img src={ownership.avatar || ownership.image} alt="" /> : ownership.name[0]}</div>
    <div className="business-toolbar">
      {favoriteRemoval
        ? <button className="favorite-remove-button" type="button" aria-label={`${ownership.name} favoritlərdən sil`} disabled={busy} onClick={() => void remove()}><Trash2 size={17} /></button>
        : <span className="business-star"><Star size={17} fill="currentColor" /></span>}
      <button className="outline-button" type="button" aria-pressed={saved} disabled={busy} onClick={event => void (favoriteRemoval ? remove() : toggle(event))}>{saved ? "İzlənir" : "İzlə"}</button>
    </div>
    <div className="business-body"><h2><Link href={`/ownerships/${ownership.id}`} target="_blank" rel="noopener noreferrer">{ownership.name}</Link></h2><span className="business-count">{ownership.count} elan</span></div>
    <div className="business-features"><span><MapPin size={18}/></span><span><Truck size={18}/></span><span><CreditCard size={18}/></span><span className="business-online" role="img" aria-label="Onlayn"/></div>
  </article>;
}
