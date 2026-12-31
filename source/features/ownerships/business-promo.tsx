import Link from "next/link";
import { ArrowRight, MessageCircle, Phone, Star } from "lucide-react";
import { manat } from "./package-match";
import styles from "./business-promo.module.css";

// What the owner receives from the page; the chips appear one after another
const events = [
  { Icon: MessageCircle, title: "Yeni mesaj", text: "Çatdırılma var?" },
  { Icon: Phone, title: "Yeni zəng", text: "Müştəri zəng edir" },
  { Icon: Star, title: "Yeni rəy", text: "★★★★★" },
];

/** Shop-window banner on top of /ownerships/create; `from` is the cheapest package of the chosen period */
export function BusinessPromo({ from, days, onStart }: { from?: number; days: number; onStart?: () => void }) {
  return <section className={styles.promo} aria-labelledby="business-promo-title">
    <div className={styles.text}>
      <h1 id="business-promo-title">Biznes səhifənizi yaradın</h1>
      <p>Ayrıca sayt qurmadan, domen almadan səhifənizi öz saytınız kimi idarə edin.</p>
      <div className={styles.actions}>
        <button type="button" onClick={onStart} disabled={!onStart}>Yeni biznes yerləşdir <ArrowRight size={16} aria-hidden/></button>
        <Link prefetch={false} href="/account/businesses">Bizneslərim</Link>
      </div>
      <div className={styles.price}>{from !== undefined && <>{days} günlük paketlər <strong>{manat(from)}</strong>-dan başlayır</>}</div>
    </div>
    <div className={styles.window}>
      <div className={styles.stage}>
        {/* One picture cut in two, so that the phone moves apart from the laptop */}
        <img className={styles.laptop} src="/images/biznes-mockup.webp" width={1600} height={800} fetchPriority="high"
          alt="Biznes səhifəsinin kompüterdə və telefonda görünüşü"/>
        <img className={styles.phone} src="/images/biznes-mockup.webp" width={1600} height={800} alt=""/>
        {events.map(({ Icon, title, text }) => <div key={title} className={styles.event} aria-hidden>
          <span><Icon size={16}/></span><div><strong>{title}</strong>{text}</div>
        </div>)}
      </div>
    </div>
  </section>;
}
