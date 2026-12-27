import { ProfileMenuEditor } from "./profile-menu-editor";
import { arrangeMenu, type MenuSettings } from "./profile-menu";
import { activityMenu, sectorOf, selectedAreas, type Area } from "./sector-selection";
import { storefrontDefaults, storefrontSections } from "./storefront";
import { orderedSections } from "./create-fields";
import styles from "./business-form.module.css";

type Props = {
  menuAllowed: boolean; homeAllowed: boolean;
  tabs: { id: string; label: string }[];
  title: string; links: string[]; suggested: Area; birlik: boolean;
  setup: MenuSettings; home?: MenuSettings;
  setSetup: (settings: MenuSettings) => void; setHome: (settings: MenuSettings) => void;
};

export function FormNavigation({ menuAllowed, homeAllowed, tabs, title, links, suggested, setup, home, setSetup, setHome, birlik }: Props) {
  const areas = selectedAreas(setup, suggested);
  const education = areas.some(area => sectorOf(area) === "education");
  const membership = areas.includes("association");
  const defaults = storefrontDefaults(membership, false);
  const preferences = home ?? defaults;
  const available = (selected: Area[]) => {
    const base = orderedSections([
    { id: "home", label: "Ana səhifə" },
    ...activityMenu(selected, links, birlik),
    ...(links.includes("about") ? [{ id: "about", label: "Haqqımızda" }] : []),
    { id: "portfolio", label: "Portfolio" },
    ...(links.includes("gallery") ? [{ id: "gallery", label: "Qalereya" }] : []),
    { id: "discounts", label: "Kampaniyalar" }, { id: "ratings", label: "Rəylər" },
    { id: "contact", label: "Əlaqə" },
    ...(links.includes("blog") ? [{ id: "posts", label: "Bloqlar" }] : []),
    ]);
    return [...base, ...tabs.filter(tab => !base.some(item => item.id === tab.id))];
  };
  const blocks = storefrontSections({
    intro: links.includes("about"), featured: links.includes("products"), education, membership,
    groups: education, discounts: true, portfolio: true, reviews: true, contact: true,
    gallery: links.includes("gallery"), posts: links.includes("blog"),
  }, preferences, tabs);
  return <div className={styles.navigation}>
    {menuAllowed && <ProfileMenuEditor businessTitle={title} settings={setup} suggested={suggested}
      groups={[]} available={available} onApply={setSetup}/>}
    {homeAllowed && <ProfileMenuEditor businessTitle={title} settings={preferences} suggested={suggested}
      groups={[]} available={() => blocks.available} home={{ catalog: [], featured: [], defaults }} onApply={setHome}/>}
    <p className={styles.hint}>Menyunun və ana səhifənin sırasını ayrı seçin. Boş bölmələr gizli qalır.</p>
  </div>;
}

export function ActivitySummary({ areas, links, setup, birlik }: {
  areas: Area[]; links: string[]; setup: MenuSettings; birlik: boolean;
}) {
  const rows = arrangeMenu(activityMenu(areas, links, birlik), setup);
  return <div className={styles.automatic} role="status" aria-live="polite">
    {rows.length ? <>
      <strong>Sahəyə uyğun bölmələr</strong>
      <span>{rows.map(item => item.label).join(" · ")}</span>
    </> : <span>{links.includes("products") ? "Bölmələri menyudan aktivləşdirə bilərsiniz." :
      "Sahəyə uyğun bölmələr üçün «Elanlar»ı aktivləşdirin."}</span>}
  </div>;
}
