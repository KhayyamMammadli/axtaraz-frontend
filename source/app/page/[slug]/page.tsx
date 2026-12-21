import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, FileText, Flag, Phone } from "lucide-react";
import { getSitePage } from "@/features/pages/api";
import { PageLayers } from "@/features/pages/page-layers";

export const revalidate = 60;

const icons: Record<string, typeof Flag> = { haqqimizda: Flag, qaydalar: FileText, elaqe: Phone };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = await getSitePage(slug);
  if (!page) return {};
  return { title: page.meta_title, description: page.meta_description ?? undefined, alternates: { canonical: `/page/${page.slug}` } };
}

export default async function BuilderPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getSitePage(slug);
  if (!page) notFound();

  return <div className="page-shell builder-page">
    {page.tabs.length > 1 && <nav className="builder-tabs" aria-label={page.group?.title}>
      {page.tabs.map((tab) => {
        const Icon = icons[tab.slug] ?? FileText;
        return <Link prefetch={false} key={tab.slug} href={`/page/${tab.slug}`} className={tab.slug === page.slug ? "is-active" : ""} aria-current={tab.slug === page.slug ? "page" : undefined}><span><Icon size={21} /></span>{tab.title}<ChevronRight size={16} /></Link>;
      })}
    </nav>}
    <article className="builder-content"><PageLayers layers={page.layers} /></article>
  </div>;
}
