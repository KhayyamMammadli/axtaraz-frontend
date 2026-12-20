import { Suspense } from "react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { ArrowUpRight } from "lucide-react";
import { birlikCard } from "@/app/ownerships/birlik/profile";
import { localSamplesEnabled } from "@/features/search/sample-access";
import { getOwnershipById } from "./public-ownership";
import styles from "./business-landing.module.css";

type Example = { title: string; category: string; href: string; logo?: string | null };

// Only display the selected public profiles. An ID can refer to a different owner on another server.
async function publicExample(id: string, title: string, category: string): Promise<Example | null> {
  const business = await getOwnershipById(id, AbortSignal.timeout(4000)).catch(() => null);
  if (business?.status !== "active" || business.title.trim().toLocaleLowerCase("az") !== title.toLocaleLowerCase("az")) return null;
  return { title, category, href: "/ownerships/" + id, logo: business.main_image || business.images?.[0] };
}

export function BusinessExamples() {
  return <Suspense fallback={<LoadingSpinner label="Nümunələr yüklənir"/>}>
    <ExampleList/>
  </Suspense>;
}

async function ExampleList() {
  const examples = await Promise.all([
    publicExample("6", "AveoAcademy", "Təhsil"),
    localSamplesEnabled() ? {
      title: "Birlik", category: "İş Adamları Cəmiyyəti", href: "/ownerships/birlik", logo: birlikCard.main_image,
    } : null,
    publicExample("1", "Merta MMC", "Nəqliyyat"),
  ]);
  if (!examples.some(Boolean)) return <p role="status">Hazırda nümunələr əlçatan deyil. Bütün bizneslərə baxa bilərsiniz.</p>;

  return <ul className={styles.examplesList}>
    {examples.map(example => example && <li key={example.href}>
      <a href={example.href} target="_blank" rel="noopener">
        <span className={styles.exampleLogo} aria-hidden="true">
          {example.logo ? <img src={example.logo} alt="" width={50} height={50} loading="lazy"/> : example.title[0]}
        </span>
        <span><strong>{example.title}</strong><small>{example.category}</small></span>
        <ArrowUpRight size={18} aria-hidden="true"/>
        <span className="sr-only">Yeni vərəqdə açılır</span>
      </a>
    </li>)}
  </ul>;
}
