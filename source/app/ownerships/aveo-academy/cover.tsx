import Image from "next/image";
import book from "./book.png";
import styles from "./cover.module.css";

export const academyCover = { image: book.src, academy: true };

export function AcademyCardCover({ priority = false }: { priority?: boolean }) {
  return (
    <span className={styles.cover} aria-hidden="true">
      <Image src={book} alt="" sizes="(max-width: 700px) 52vw, 320px"
        loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} />
      <span>AveoAcademy</span>
    </span>
  );
}
