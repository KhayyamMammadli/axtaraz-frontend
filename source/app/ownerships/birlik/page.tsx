import { notFound } from "next/navigation";
import { BusinessProfile } from "@/features/ownerships/business-profile";
import { localSamplesEnabled } from "@/features/search/sample-access";
import { profile } from "./profile";
import { birlikCover } from "./cover";
import styles from "./birlik.module.css";
import { MemberPortfolio, Memberships } from "./memberships";

export const metadata = { title: "Birlik İş Adamları Cəmiyyəti", robots: { index: false, follow: false } };

export default async function BirlikPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  if (!localSamplesEnabled()) notFound();
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim().slice(0, 200) : "";
  return <div className={styles.profile}>
    <BusinessProfile draft localProfile="birlik" business={profile} preview={false} posts={[]} offers={null} page={1} categories={[]} query={query}
      customCover={birlikCover} homeContent={!query && <Memberships/>} draftPortfolio={<MemberPortfolio/>}/>
  </div>;
}
