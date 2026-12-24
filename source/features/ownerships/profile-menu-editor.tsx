import { Fragment, useState, useSyncExternalStore } from "react";
import {
  BookOpen, Building2, CalendarDays, GraduationCap, Users, Ticket, Handshake, ChevronDown, ChevronUp, House, Images, Info, Layers,
  Store, LockKeyhole, Percent, Phone, RotateCcw, SlidersHorizontal, Star,
} from "lucide-react";
import { changeAreas, selectedAreas, type Area } from "./sector-selection";
import { SectorPicker } from "./sector-picker";
import type { Listing } from "@/features/listings/data";
import { ShowcasePicker, showcaseChoices, showcaseKey, showcaseOrder } from "./showcase-editor";
import type { CourseGroup } from "./course-groups";
import { BusinessDialog } from "./business-dialog";
import { arrangeMenu, defaultMenu, moveSection, readMenu, toggleSection, type MenuItem, type MenuSettings } from "./profile-menu";
import styles from "./profile-menu-editor.module.css";

const change = "axtar:profile-menu";
export function saveMenu(key: string, value: MenuSettings) {
  localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new Event(change));
}

function subscribe(listener: () => void) {
  window.addEventListener(change, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener(change, listener);
    window.removeEventListener("storage", listener);
  };
}

type PreviousShowcase = { businessId: number; ownerId: number; contacts: Parameters<typeof showcaseChoices>[1] };

export function useProfileMenu(key?: string, fallback = defaultMenu, previous?: PreviousShowcase) {
  const raw = useSyncExternalStore(subscribe, () => {
    try {
      if (!key) return null;
      const raw = localStorage.getItem(key);
      if (raw !== null || !previous) return raw;
      // Migrate the former tab-only order for the same authenticated owner.
      const oldKey = showcaseKey(previous.businessId, previous.ownerId);
      const saved = oldKey && sessionStorage.getItem(oldKey);
      if (!saved) return null;
      const valid = showcaseChoices(previous.businessId, previous.contacts, false);
      const picks = showcaseOrder(valid, JSON.parse(saved)).map(row => row.id);
      return picks.length ? JSON.stringify({ ...fallback, picks }) : null;
    }
    catch { return null; }
  }, () => null);
  return raw === null ? fallback : readMenu(raw);
}

const icons: Record<string, typeof House> = {
  featured: Star, intro: Info, benefits: Handshake, upcoming: CalendarDays, inventory: Store, catalog: BookOpen, schedule: CalendarDays, trainers: GraduationCap, team: Users, membership: Handshake, events: Ticket,
  home: House, about: Info, portfolio: Layers, gallery: Images, discounts: Percent,
  ratings: Star, contact: Phone, posts: BookOpen, branches: Building2,
};

type Props = {
  businessTitle: string;
  groups: CourseGroup[];
  home?: { catalog: Listing[]; featured: Listing[]; defaults: MenuSettings };
  storageKey: string;
  available: (areas: Area[]) => MenuItem[];
  suggested: Area;
  settings: MenuSettings;
  onSaved?: () => void;
  onApply?: (settings: MenuSettings) => void;
};

export function ProfileMenuEditor({ groups, home, businessTitle, storageKey, available: options, suggested, settings, onSaved, onApply }: Props) {
  const [draft, setDraft] = useState<MenuSettings | null>(null);
  const [error, setError] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const available = options(selectedAreas(draft ?? settings, suggested));
  const rows = arrangeMenu(available, draft ?? settings, true);

  function visibility(id: string, label: string) {
    if (!draft) return null;
    const visible = !draft.hidden.includes(id);
    return <button type="button" role="switch" aria-label={label} aria-checked={visible}
      title={visible ? "Gizlət" : "Göstər"} onClick={() => setDraft(toggleSection(draft, id))}>
      <span aria-hidden="true"/>
    </button>;
  }

  function save(value: MenuSettings) {
    try {
      if (onApply) onApply(value);
      else saveMenu(storageKey, value);
    } catch {
      setError(true);
      return;
    }
    setDraft(null);
    onSaved?.();
  }

  return <>
    <button className={styles.trigger} type="button" aria-haspopup="dialog" onClick={() => {
      setDraft(settings);
      setError(false);
      setAnnouncement("");
    }}>{home ? <Store size={16} aria-hidden="true"/> : <SlidersHorizontal size={16} aria-hidden="true"/>}
      {home ? "Vitrini idarə et" : "Menyunu idarə et"}</button>
    {draft && <BusinessDialog title={home ? "Ana səhifənin vitrini" : "Səhifə menyusu"} subtitle={businessTitle} onClose={() => setDraft(null)}
      footer={<>
        <p className={styles.hint} role={error ? "alert" : undefined}>
          {error ? "Yadda saxlamaq alınmadı. Brauzerin yaddaş icazəsini yoxlayın." : onApply ? "Dəyişikliklər formaya tətbiq olunur." : "Dəyişikliklər yalnız bu brauzerdə saxlanır."}
        </p>
        <div className={styles.controls}>
          <button type="button" onClick={() => { setDraft(home?.defaults ?? { ...defaultMenu, works: draft.works }); setAnnouncement("İlkin sıra və görünüş bərpa edildi."); }}>
            <RotateCcw size={15} aria-hidden="true"/>İlkin vəziyyət
          </button>
          <button type="button" onClick={() => save(draft)}>{onApply ? "Tətbiq et" : "Yadda saxla"}</button>
        </div>
      </>}>
      <span className="sr-only" role="status">{announcement}</span>
      {home ? <p className={styles.description}>Ana səhifədə görünən bölmələri və onların sırasını seçin. Bu seçimlər menyunu dəyişmir.</p> : <>
        <SectorPicker value={selectedAreas(draft, suggested)} onChange={areas => setDraft(changeAreas(draft, areas))}/>
        <p className={styles.description}>Boş bölmələr yalnız məlumat əlavə ediləndə səhifədə görünür.</p>
      </>}
      <ol className={styles.list}>
        {rows.map(({ id, label }, index) => {
          const Icon = icons[id] ?? Layers;
          const visible = id === "home" || !draft.hidden.includes(id);
          const move = (delta: -1 | 1) => {
            setDraft(moveSection(draft, available, id, delta));
            setAnnouncement(`${label}. Yeni mövqe ${index + 1 + delta}.`);
          };
          return <Fragment key={id}><li data-hidden={!visible}>
            <span className={styles.icon}><Icon size={18} aria-hidden="true"/></span>
            <span className={styles.label}>{label}</span>
            {id === "home" ? <span className={styles.fixed}><LockKeyhole size={14} aria-hidden="true"/>Sabit</span> : <>
              <button type="button" aria-label={label + " bölməsini yuxarı çək"} disabled={!index || rows[index - 1].id === "home"}
                onClick={() => move(-1)}><ChevronUp size={18}/></button>
              <button type="button" aria-label={label + " bölməsini aşağı çək"} disabled={index === rows.length - 1}
                onClick={() => move(1)}><ChevronDown size={18}/></button>
              {visibility(id, label)}
            </>}
          </li>
          {id === "featured" && home && home.catalog.length > 0 && visible && <li className={styles.schedule}>
            <ShowcasePicker catalog={home.catalog}
              selected={draft.picks ? draft.picks.flatMap(key => home.catalog.find(card => card.id === key) ?? []) : home.featured}
              onChange={picks => setDraft({ ...draft, picks })}/>
          </li>}
          {id === "schedule" && visible && <li className={styles.schedule}>
            {groups.length ? <details>
              <summary>Qrupları seç ({groups.filter(group => !draft.hidden.includes(group.key)).length}/{groups.length})</summary>
              {groups.map(group => <div key={group.key} className={styles.nested}>
                <span>{group.title}<small>{group.schedule}</small></span>
                {visibility(group.key, group.title + " " + group.schedule)}
              </div>)}
            </details> : "Qarşıda qrup yoxdur. Yeni qrup elan olunanda cədvəl avtomatik görünəcək."}
          </li>}
          </Fragment>;
        })}
      </ol>
    </BusinessDialog>}
  </>;
}
