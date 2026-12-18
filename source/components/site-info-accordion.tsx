"use client";
import { siteContact } from "./site-contact";

import { useEffect, useId, useState, type ReactNode } from "react";
import { ChevronRight, FileText, Flag, Mail, MapPin, Phone, type LucideIcon } from "lucide-react";
import type { PageLayer } from "@/features/pages/api";
import { PageLayers } from "@/features/pages/page-layers";

const sections = [
  { slug: "haqqimizda", label: "Haqqımızda", icon: Flag },
  { slug: "qaydalar", label: "Qaydalar", icon: FileText },
] as const;

type PageSlug = (typeof sections)[number]["slug"];
type InfoSection = PageSlug | "elaqe";

const pages = new Map<PageSlug, PageLayer[]>();

function SitePageContent({ slug, open }: { slug: PageSlug; open: boolean }) {
  const [layers, setLayers] = useState<PageLayer[] | null>(() => pages.get(slug) ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open || layers !== null || failed) return;

    const controller = new AbortController();
    async function loadLayers() {
      try {
        const response = await fetch(`/api/site-info/${slug}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Could not load site information");
        const data = await response.json();
        if (!Array.isArray(data.layers)) throw new Error("Invalid site information");
        if (!controller.signal.aborted) { pages.set(slug, data.layers); setLayers(data.layers); }
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    void loadLayers();
    return () => controller.abort();
  }, [open, slug, layers, failed]);

  return (
    <div className="info-disclosure-content builder-content">
      {failed ? (
        <>
          <p role="status">Məlumatı yükləmək mümkün olmadı.</p>
          <button type="button" className="info-disclosure-retry" onClick={() => setFailed(false)}>
            Yenidən cəhd et
          </button>
        </>
      ) : layers === null ? (
        open && <p role="status">Məlumat yüklənir…</p>
      ) : (
        <PageLayers layers={layers} />
      )}
    </div>
  );
}

function InfoDisclosure({ label, icon: Icon, open, toggle, children }: {
  label: string;
  icon: LucideIcon;
  open: boolean;
  toggle: () => void;
  children: ReactNode;
}) {
  const id = useId();

  return (
    <div className="info-disclosure">
      <h2>
        <button
          type="button"
          id={`${id}-trigger`}
          aria-controls={`${id}-body`}
          aria-expanded={open}
          onClick={event => {
            const button = event.currentTarget;
            toggle();
            if (!open) requestAnimationFrame(() => button.scrollIntoView({ block: "nearest" }));
          }}
        >
          <span className="info-menu-icon"><Icon size={18} aria-hidden="true" /></span>
          {label}
          <ChevronRight size={16} aria-hidden="true" />
        </button>
      </h2>
      <div id={`${id}-body`} role="region" aria-labelledby={`${id}-trigger`}
        className="info-disclosure-panel" data-open={open} inert={!open}>
        <div className="info-disclosure-inner">{children}</div>
      </div>
    </div>
  );
}

function ContactDetails() {
  return (
    <address className="info-contacts">
      <a href={`mailto:${siteContact.email}`}>
        <span className="info-menu-icon"><Mail size={18} aria-hidden="true" /></span>
        <span><small>E-poçt</small><strong>{siteContact.email}</strong></span>
      </a>
      <a href={siteContact.telephone}>
        <span className="info-menu-icon"><Phone size={18} aria-hidden="true" /></span>
        <span><small>Telefon</small><strong>{siteContact.phone}</strong></span>
      </a>
      <div>
        <span className="info-menu-icon"><MapPin size={18} aria-hidden="true" /></span>
        <span><small>Ünvan</small><strong>{siteContact.address}</strong></span>
      </div>
    </address>
  );
}

export function SiteInfoAccordion() {
  const [active, setActive] = useState<InfoSection | null>("elaqe");

  function toggle(section: InfoSection) {
    setActive(current => current === section ? null : section);
  }

  return (
    <section className="info-menu-links" aria-label="Məlumat">
      {sections.map(({ slug, label, icon }) => (
        <InfoDisclosure key={slug} label={label} icon={icon} open={active === slug} toggle={() => toggle(slug)}>
          <SitePageContent slug={slug} open={active === slug} />
        </InfoDisclosure>
      ))}
      <InfoDisclosure label="Əlaqə" icon={Phone} open={active === "elaqe"} toggle={() => toggle("elaqe")}>
        <ContactDetails />
      </InfoDisclosure>
    </section>
  );
}
