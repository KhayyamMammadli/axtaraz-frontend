"use client";

import type { BlogPost } from "./api";
import { useCategoryImage } from "@/components/category-images";
import { guideDesign } from "./guide-design";
import styles from "./guide-cover.module.css";

export { guideDesign };

function GuidePhoto({ categoryId }: { categoryId: number }) {
  const image = useCategoryImage(categoryId);
  return <span style={image ? { backgroundImage: `url(${JSON.stringify(image)})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}/>;
}

export function GuideCover({ topic, hero }: { topic: NonNullable<BlogPost["localGuide"]>; hero?: boolean }) {
  const { color, photos } = guideDesign[topic];
  return <div aria-hidden="true" className={hero ? styles.hero : styles.cover} style={{ backgroundColor:color }}>
    {photos.map(id => <GuidePhoto key={id} categoryId={id}/>)}
  </div>;
}
