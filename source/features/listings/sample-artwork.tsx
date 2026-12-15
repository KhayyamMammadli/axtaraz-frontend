import { CatalogPhotoIcon } from "@/components/catalog-photo-icon";
import styles from "./sample-artwork.module.css";

export function SampleArtwork({ categoryId }: { categoryId: number }) {
  return <span className={styles.frame} aria-hidden="true">
    <CatalogPhotoIcon categoryId={categoryId} size={112} fallback={null} />
  </span>;
}
