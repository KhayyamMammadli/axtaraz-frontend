import { birlikCard } from "@/app/ownerships/birlik/profile";
import { teduCard } from "@/app/ownerships/tedu/profile";
import { localSamplesEnabled } from "@/features/search/sample-access";
import type { Ownership } from "./api";
import { unpublishedPreviews, type LocalPreview } from "./business-cards";

const drafts: LocalPreview[] = [
  { business: birlikCard, href: "/ownerships/birlik", title: "Birlik" },
  { business: teduCard, href: "/ownerships/tedu", title: "TEDU.az" },
];

export function localBusinessPreviews(businesses: Ownership[]) {
  if (!localSamplesEnabled()) return [];
  return unpublishedPreviews(businesses, drafts);
}
