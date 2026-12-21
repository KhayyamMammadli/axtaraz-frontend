import { ArrowUpRight, BookOpen, GraduationCap, School, UsersRound } from "lucide-react";
import { notFound } from "next/navigation";
import { BusinessProfile } from "@/features/ownerships/business-profile";
import { localSamplesEnabled } from "@/features/search/sample-access";
import { profile } from "./profile";
import styles from "./tedu.module.css";

export const metadata = { title: "TEDU.az", robots: { index: false, follow: false } };

const destinations = [
  { title: "Təlim elanları", path: "/catalog", icon: BookOpen },
  { title: "Təlim mərkəzləri", path: "/centers?type=training_center", icon: School },
  { title: "Hazırlıq kursları", path: "/centers?type=preparation_course", icon: GraduationCap },
  { title: "Müəllimlər və təlimçilər", path: "/experts", icon: UsersRound },
];

function Directory() {
  return <section className={styles.directory}>
    <h2>TEDU.az-da axtar</h2>
    <div>
      {destinations.map(({ title, path, icon: Icon }) =>
        <a key={path} href={"https://tedu.az" + path} target="_blank" rel="noopener noreferrer">
          <Icon size={22} aria-hidden="true"/>
          <span>{title}</span>
          <ArrowUpRight size={18} aria-hidden="true"/>
        </a>)}
    </div>
  </section>;
}

export default function TeduPage() {
  if (!localSamplesEnabled()) notFound();
  return <div className={styles.profile}>
    <BusinessProfile draft localProfile="tedu" business={profile} preview={false} posts={[]} offers={null}
      page={1} categories={[]} query="" homeContent={<Directory/>}/>
  </div>;
}
