"use client";

import { useEffect, useId, useState } from "react";
import { ChevronDown, FileText, Flag } from "lucide-react";
import type { PageLayer } from "@/features/pages/api";
import { PageLayers } from "@/features/pages/page-layers";

const sections = [
  { slug: "haqqimizda", label: "Haqqımızda", icon: Flag },
  { slug: "qaydalar", label: "Qaydalar", icon: FileText },
] as const;

type InfoSection = (typeof sections)[number];

function InfoDisclosure({ section, open, toggle }: { section: InfoSection; open: boolean; toggle: () => void }) {
  const { slug, label, icon: Icon } = section;
  const id = useId();
  const [layers, setLayers] = useState<PageLayer[] | null>(null);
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
        if (!controller.signal.aborted) setLayers(data.layers);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    void loadLayers();
    return () => controller.abort();
  }, [open, slug, layers, failed]);

  return (
    <div className="info-disclosure">
      <h2>
        <button
          type="button"
          id={`${id}-trigger`}
          aria-controls={`${id}-body`}
          aria-expanded={open}
          onClick={toggle}
        >
          <span className="info-menu-icon"><Icon size={18} aria-hidden="true" /></span>
          {label}
          <ChevronDown size={16} aria-hidden="true" />
        </button>
      </h2>
      <div id={`${id}-body`} role="region" aria-labelledby={`${id}-trigger`}
        className="info-disclosure-panel" data-open={open} inert={!open}>
        <div className="info-disclosure-inner">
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
        </div>
      </div>
    </div>
  );
}

export function SiteInfoAccordion() {
  const [active, setActive] = useState<InfoSection["slug"] | null>(null);

  return (
    <section className="info-menu-links" aria-label="Məlumat">
      {sections.map(section => (
        <InfoDisclosure key={section.slug} section={section} open={active === section.slug}
          toggle={() => setActive(current => current === section.slug ? null : section.slug)} />
      ))}
    </section>
  );
}
