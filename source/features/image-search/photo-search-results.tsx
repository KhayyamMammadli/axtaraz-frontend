import Link from "next/link";
import { ImageOff, X } from "lucide-react";
import { ListingCard } from "@/features/listings/listing-card";
import type { PhotoMatch } from "./search";
import styles from "./photo-results.module.css";

const percent = (score: number) => Math.round(Math.min(1, Math.max(0, score)) * 100);

// /full-search?photo={token}: the usual full-search results, plus the searched photo above them
// and the match percent of every ad on its card
// items: already narrowed by the page (similarity >= match, region and the filters of the filter bar)
export function PhotoSearchResults({ token, keyword, match, items }: {
  token: string;
  keyword: string;
  match: number;
  items: PhotoMatch[];
}) {
  const withoutPhoto = keyword ? `/full-search?${new URLSearchParams({ title: keyword })}` : "/full-search";

  return <>
    <div className={styles.panel}>
      <div className={styles.chip}>
        <img src={`/api/photo-search/${token}/photo`} alt="Axtarılan şəkil"/>
        <Link href={withoutPhoto} className={styles.remove} aria-label="Şəkli axtarışdan çıxar" title="Şəkli çıxar"><X size={13}/></Link>
      </div>
      <p className={styles.summary} role="status">
        <strong>Axtarılan şəkil</strong>
        <span>{items.length ? `${items.length} oxşar elan · ${match}% və daha çox uyğun` : "Oxşar elan tapılmadı"}{keyword && ` · “${keyword}”`}</span>
      </p>
    </div>

    {items.length ? <div className="listing-grid">
      {items.map(item => <ListingCard key={item.id} listing={item} badges={[`${percent(item.score)}% uyğun`]}/>)}
    </div> : <div className={styles.empty}>
      <ImageOff size={34} aria-hidden="true"/>
      <h2>Bu şəklə {match}% və daha çox oxşar elan tapılmadı</h2>
      <p>Filtrləri dəyiş, daha aydın şəkil yüklə və ya şəklin bir hissəsini seçib yenidən axtar.</p>
    </div>}
  </>;
}