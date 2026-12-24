import { BriefcaseBusiness, Handshake, Hotel, Landmark, UsersRound, type LucideIcon } from "lucide-react";
import { getCatalogCategoryIcon } from "@/components/catalog-category-icons";
import { CatalogPhotoIcon } from "@/components/catalog-photo-icon";
import type { Sector } from "./business-activity";
import type { Area } from "./sector-selection";
import styles from "./sector.module.css";

// Keep icons consistent when an older profile stores a sector key instead of a category ID.
const icons: Record<Sector, number | LucideIcon> = {
  education: 94, retail: 6, dining: 26, clinic: 105, salon: 103, realty: 3, construction: 10,
  auto: 57, travel: 136, legal: 106, wholesale: 13, services: 4, carService: 96, parts: 56,
  rental: 90, logistics: 93, it: 92, marketing: 91, accounting: 99, insurance: 108,
  agriculture: 122, jobs: 18, sport: 28, photography: 102, vet: 109, events: 100,
  repair: 88, lost: 20, pets: 22,
  association: Handshake, consulting: UsersRound, hotel: Hotel, ngo: Landmark, general: BriefcaseBusiness,
};

export function SectorIcon({ area, compact = false }: { area: Area; compact?: boolean }) {
  const icon = typeof area === "number" ? area : icons[area];
  const Icon = typeof icon === "number" ? getCatalogCategoryIcon(icon) : icon;
  const fallback = <Icon size={compact ? 16 : 21} strokeWidth={1.7}/>;
  return <span className={compact ? styles.compactIcon : styles.sectorIcon} aria-hidden="true">
    {typeof icon === "number" ? <CatalogPhotoIcon categoryId={icon} size={compact ? 20 : 34} fallback={fallback}/> : fallback}
  </span>;
}
