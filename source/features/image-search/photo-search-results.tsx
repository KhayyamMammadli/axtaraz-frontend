"use client";
import { useHybridList } from "@/components/hybrid-list";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { publicEndpoints } from "@/features/public-endpoints";
import { ImageOff, X } from "lucide-react";
import { ListingCard } from "@/features/listings/listing-card";
import type { PhotoMatch } from "./search";
import styles from "./photo-results.module.css";

const noChanges = () => () => {};
const percent = (score: number) => Math.round(Math.min(1, Math.max(0, score)) * 100);

// /full-search?photo={token}: the usual full-search results, plus the searched photo above them
// and the match percent of every ad on its card
// items: already narrowed by the page (similarity >= match, region and the filters of the filter bar)
export function PhotoSearchResults({ token, keyword, match, items, originalCount, withoutPhoto }: {
  token: string;
  keyword: string;
  match: number;
  items: PhotoMatch[];
  originalCount: number;
  withoutPhoto: string;
}) {
  // The browser loads the photo from api.axtar.az itself; its address is known only in the browser
  const api = useSyncExternalStore(noChanges, () => publicEndpoints().api, () => "");
  const { limit, controls } = useHybridList({
    scope: JSON.stringify([token, keyword, match, withoutPhoto]), available: items.length, total: items.length,
  });
  return <>
    <div className={styles.panel}>
      <div className={styles.chip}>
        {api && <img src={`${api}photo-search/${token}/photo`} alt="Axtarılan şəkil"/>}
        <Link prefetch={false} href={withoutPhoto} className={styles.remove} aria-label="Şəkli axtarışdan çıxar" title="Şəkli çıxar"><X size={13}/></Link>
      </div>
      <p className={styles.summary} role="status">
        <strong>Vizual oxşarlıq</strong>
        <span>Faiz şəkillərin görünüşcə yaxınlığını göstərir. {originalCount !== items.length && `Filtrdən əvvəl ${originalCount}, sonra ${items.length} elan.`}</span>
        <span>{items.length ? `${items.length} oxşar elan · ${match}% və daha çox uyğun` : "Oxşar elan tapılmadı"}{keyword && ` · “${keyword}”`}</span>
      </p>
    </div>

    {items.length ? <div className="listing-grid">
      {items.slice(0, limit).map(item => <ListingCard key={item.id} listing={item} badges={[`${percent(item.score)}% uyğun`]}/>)}
    </div> : <div className={styles.empty}>
      <ImageOff size={34} aria-hidden="true"/>
      <h2>Bu şəklə {match}% və daha çox oxşar elan tapılmadı</h2>
      <p>Filtrləri dəyiş, daha aydın şəkil yüklə və ya şəklin bir hissəsini seçib yenidən axtar.</p>
    </div>}
    {controls}
  </>;
}