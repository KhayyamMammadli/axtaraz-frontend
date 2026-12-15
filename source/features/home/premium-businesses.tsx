import { ChevronDown } from "lucide-react";
import type { Ownership } from "@/features/ownerships/api";
import styles from "./home-page.module.css";

export function BusinessShortcut({ businesses }: { businesses: Ownership[] }) {
  return (
    <a href="#premium-businesses-title" className={styles.businessShortcut}>
      <span className={styles.businessLogos} aria-hidden="true">
        {businesses.slice(0, 3).map(business => {
          const logo = business.main_image_full || business.main_image || business.images_full?.[0];
          return logo ? <img key={business.id} src={logo} alt="" width={26} height={26} /> : null;
        })}
      </span>
      Seçilmiş bizneslər <ChevronDown size={16} aria-hidden="true" />
    </a>
  );
}
