import { useState } from "react";
import { ChevronLeft, ChevronRight, ChartNoAxesCombined, CircleHelp, ContactRound, UsersRound, Star, TrendingUp } from "lucide-react";
import { profileTrust } from "./profile-trust";
import type { Ownership } from "./api";
import { BusinessDialog } from "./business-dialog";
import { Sales } from "./owner-sales";
import { Campaigns, Questions, Reviews, Staff } from "./owner-tools";
import { recordedSale, workspacePlan, type Step, type Workspace } from "./owner-workspace";
import { stateOf, type Closed, type Entry } from "./business-requests";
import s from "./owner-workspace.module.css";

const sections = [
  [46, "Satışlar", "Mərhələ, qeyd və nəticə", TrendingUp],
  [47, "Müştərilər", "Əlaqə və müraciət tarixçəsi", ContactRound],
  [45, "Sorğu forması", "Müştəriyə verilən suallar", CircleHelp],
  [66, "Reklamın nəticəsi", "Keçid, xərc və satış", ChartNoAxesCombined],
  [54, "Əməkdaşlar", "Dəvətlər və giriş", UsersRound],
  [23, "Rəylər", "Cavabın önbaxışı", Star],
] as const;

export type Management = {
  business: Ownership; ownerId?: number; ids?: ReadonlySet<number>; work: Workspace; change: (patch: Partial<Workspace>) => void;
  simulate?: () => void; example?: () => void;
};
type Props = Management & {
  rows: Entry[]; closed: Closed; toggle: (row: Entry) => void; back: () => void; close: () => void;
  range?: string; failed: boolean;
};

export function OwnerPanel({ business, ids, work, change, simulate, example, rows, closed, toggle, back, close, range, failed }: Props) {
  const { has, staff } = workspacePlan(business.package?.title || business.level || "", ids);
  const [section, select] = useState<number>();
  const available = sections.filter(([id]) => has(id));
  const active = available.find(([id]) => section === id);
  const controls = { work, change };
  function save(row: Entry, step: Step) {
    const done = step.stage === "won" || step.stage === "lost";
    if (simulate && done !== (stateOf(row, closed) === "closed")) toggle(row);
    change(recordedSale(work, row, step));
  }
  const path = !simulate ? "/ownerships/" + business.id :
    /^\/ownerships\/(tedu|birlik)$/.test(location.pathname) ? location.pathname : undefined;
  const url = path ? new URL(path, location.origin).href : undefined;
  return <BusinessDialog key={section ?? 0} title={active?.[1] ?? "İdarəetmə"} subtitle={business.title} onClose={close}>
    <div className={s.panel}>
      <button type="button" className={s.back} onClick={active ? () => select(undefined) : back}>
        <ChevronLeft size={16}/>{active ? "İdarəetmə" : "Müraciətlər"}
      </button>
      {!active && <>
        <div className={s.menu}>{available.map(([id, title, detail, Icon]) =>
          <button type="button" key={id} onClick={() => select(id)} aria-label={title}>
            <i><Icon size={19} strokeWidth={1.8}/></i><span>{title}<small>{detail}</small></span><ChevronRight size={16}/>
          </button>)}</div>
        {example && has(46) && !rows.length && <button type="button" className={s.primary} onClick={example}>Nümunə müraciətlərlə sına</button>}
      </>}
      {(section === 46 || section === 47) && <Sales rows={rows} closed={closed} customers={section === 47} work={work} save={save}/>}
      {section === 45 && <Questions {...controls} simulation={!!simulate}/>}
      {section === 66 && <Campaigns {...controls} rows={rows} url={url} simulate={simulate}/>}
      {section === 54 && <Staff {...controls} custom={has(78)} limit={staff}/>}
      {section === 23 && <Reviews {...controls} trust={profileTrust(business)} simulation={!!simulate}/>}
      {failed && <p role="alert">Müraciətlər yüklənmədi.</p>}
      {range && <small>Yalnız açılan səhifələr üzrə · {range}</small>}
      <p className={s.notice}>Sınaq rejimi · Bu bölmədəki dəyişikliklər səhifəni yeniləyəndə silinir.</p>
    </div>
  </BusinessDialog>;
}
