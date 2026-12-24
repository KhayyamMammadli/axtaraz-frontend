import type { Ownership } from "./api";
import type { Blocks } from "./business-form";
import type { MenuSettings } from "./profile-menu";

// Only for the six-plan preview. A local package choice never grants account privileges.
export function profileForPlan(business: Ownership, ids: ReadonlySet<number>, setup?: MenuSettings) {
  const location = ids.has(10);
  const profile: Ownership = {
    ...business,
    address: location ? business.address : null,
    city: location ? business.city : null,
    lat: location ? business.lat : null,
    lng: location ? business.lng : null,
    latitude: location ? business.latitude : null,
    longitude: location ? business.longitude : null,
    subway: location ? business.subway : null,
    work_schedule: ids.has(11) ? business.work_schedule : null,
    work_day_names: ids.has(11) ? business.work_day_names : [],
    work_days: ids.has(11) ? business.work_days : [],
    branches: ids.has(55) ? business.branches : [],
    images_full: ids.has(21) ? business.images_full : [],
    images: ids.has(21) ? business.images : [],
    subdomain: ids.has(69) ? business.subdomain : null,
  };
  return { business: profile, setup: setup && !ids.has(20) ? { ...setup, works: [] } : setup };
}

const extraFeatures: Partial<Record<keyof Blocks, number>> = { videos: 21, team: 36, branches: 55, partners: 38, events: 40, phones: 13 };
export function hasBlock(key: keyof Blocks, ids?: ReadonlySet<number>) {
  const feature = extraFeatures[key];
  return !ids || !feature || ids.has(feature);
}
