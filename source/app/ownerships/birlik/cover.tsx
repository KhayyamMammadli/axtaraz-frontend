import Image from "next/image";
import panorama from "./baku.png";
import symbol from "./symbol.png";
import styles from "./birlik.module.css";

export function BirlikLogo({ alt = "" }: { alt?: string }) {
  return <Image className={styles.emblem} src={symbol} alt={alt} sizes="(max-width: 700px) 60px, 92px"/>;
}

export function BirlikCardCover({ priority = false }: { priority?: boolean }) {
  return <span className={styles.cardCover} aria-hidden="true">
    <Image src={panorama} alt="" fill sizes="(max-width: 700px) 52vw, 280px"
      loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"}/>
    <span>BİRLİK</span>
  </span>;
}

export const birlikCover = {
  logo: <BirlikLogo alt="Birlik İş Adamları Cəmiyyəti loqosu"/>,
  image: panorama.src,
  brand: (
    <div className={styles.wordmark} aria-hidden="true">
      <Image src={symbol} alt="" sizes="(max-width: 700px) 60px, 116px"/>
      <div>BİRLİK<span>İŞ ADAMLARI CƏMİYYƏTİ</span></div>
    </div>
  ),
};
