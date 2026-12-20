import { notFound } from "next/navigation";
import { BusinessProfile } from "@/features/ownerships/business-profile";
import type { Ownership } from "@/features/ownerships/api";
import { localSamplesEnabled } from "@/features/search/sample-access";
import brand from "./brand.png";
import symbol from "./symbol.png";
import styles from "./birlik.module.css";
import { Memberships } from "./memberships";

export const metadata = { title: "Birlik İş Adamları Cəmiyyəti", robots: { index: false, follow: false } };

// An unpublished preview has no API identity, user permissions or paid subscription.
const profile: Ownership = {
  id: 0,
  status: "draft",
  title: "Birlik İş Adamları Cəmiyyəti",
  level: "premium",
  recommended: false,
  slogan: "Sahibkarlar üçün işgüzar görüşlər, təlimlər və tərəfdaşlıq imkanları",
  description: "Birlik İş Adamları Cəmiyyəti sahibkarları ofis ziyarətlərində, konfranslarda və biznes səfərlərində bir araya gətirir. Üzvlər Birlik Akademiyasının təlimlərinə qoşula, fərdi biznes məsləhəti ala və şirkətlərini tərəfdaşlara təqdim edə bilərlər.\n\nDörd illik üzvlük paketindən hər biri səsvermə hüququ, üzvlük sertifikatı və tərəfdaşlararası endirimlərdən istifadə imkanı verir. Görüşlərin sayı və tanıtım imkanları seçilən paketə görə dəyişir.",
  active_menu_links: ["about"],
  main_image: symbol.src,
  cover_image: brand.src,
  website: "https://www.birlikcemiyyeti.com",
  mobile_number: "+994559090903",
  email: "birlik@birlikcemiyyeti.com",
};

export default function BirlikPage() {
  if (!localSamplesEnabled()) notFound();
  return <div className={styles.profile}>
    <BusinessProfile draft business={profile} preview={false} posts={[]} offers={null} page={1} categories={[]} query=""
      draftHome={<Memberships/>}/>
  </div>;
}
