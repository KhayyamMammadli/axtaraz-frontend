import { notFound } from "next/navigation";
import { BusinessProfile } from "@/features/ownerships/business-profile";
import { localSamplesEnabled } from "@/features/search/sample-access";
import { profile } from "./profile";
import { birlikCover } from "./cover";
import styles from "./birlik.module.css";
import { MemberPortfolio, Memberships } from "./memberships";

export const metadata = { title: "Birlik İş Adamları Cəmiyyəti", robots: { index: false, follow: false } };

export default function BirlikPage() {
  if (!localSamplesEnabled()) notFound();
  return <div className={styles.profile}>
    <BusinessProfile draft localProfile="birlik" business={profile} preview={false} posts={[]} offers={null} page={1} categories={[]} query=""
      customCover={birlikCover} homeContent={<Memberships/>} draftPortfolio={<MemberPortfolio/>}/>
  </div>;
}
