"use client";

import { useEffect, useSyncExternalStore, useState } from "react";
import { withTopicLinks } from "@/features/search/discovery-topics";
import { loadCatalog, type CatalogCategory } from "./catalog-panel-data";
import { DesktopCatalog } from "./catalog-panel-desktop";
import { MobileCatalog } from "./catalog-panel-mobile";

const mobileCatalog = "(max-width: 640px)";

function subscribeToMobileCatalog(onChange: () => void) {
  const query = window.matchMedia(mobileCatalog);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function isMobileCatalog() {
  return window.matchMedia(mobileCatalog).matches;
}

export function CatalogPanel({ id, close }: { id: string; close: () => void }) {
  const [categories, setCategories] = useState<CatalogCategory[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const mobile = useSyncExternalStore(subscribeToMobileCatalog, isMobileCatalog, () => false);

  useEffect(() => {
    let mounted = true;
    loadCatalog().then(data => {
      if (mounted) setCategories(withTopicLinks(data));
    }).catch(() => {
      if (mounted) setFailed(true);
    });
    return () => { mounted = false; };
  }, [attempt]);

  return (
    <div id={id} className="catalog-panel" role="region" aria-label="Kataloq" aria-busy={!failed && !categories}>
      {categories?.length ? (
        mobile ? <MobileCatalog categories={categories} close={close} /> : <DesktopCatalog categories={categories} close={close} />
      ) : (
        <div className="catalog-status" role="status">
          {failed ? <>Kateqoriyalar yüklənmədi.{" "}
            <button type="button" onClick={() => { setFailed(false); setAttempt(value => value + 1); }}>Yenidən cəhd et</button>
          </> : categories ? "Kateqoriya tapılmadı." : "Yüklənir…"}
        </div>
      )}
    </div>
  );
}
