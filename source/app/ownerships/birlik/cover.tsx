import Image from "next/image";
import panorama from "./baku.png";
import symbol from "./symbol.png";
import styles from "./birlik.module.css";

export const birlikCover = {
  image: panorama.src,
  brand: (
    <div className={styles.wordmark} aria-hidden="true">
      <Image src={symbol} alt="" sizes="(max-width: 700px) 60px, 116px"/>
      <div>BİRLİK<span>İŞ ADAMLARI CƏMİYYƏTİ</span></div>
    </div>
  ),
};
