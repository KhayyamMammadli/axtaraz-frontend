import { useState } from "react";
import { BarChart3, CalendarClock, ChevronLeft, ChevronRight, Database, Link2, Tags, MessagesSquare } from "lucide-react";
import { BusinessDialog } from "./business-dialog";
import type { Entry } from "./business-requests";
import type { Trial } from "./reservation-trial";
import { fromListings, reportRows } from "./shop-trial";
import type { Listing } from "../listings/data";
import type { Controls } from "./shop-controls";
import type { Delivery } from "./advanced-analysis";
import { transfers, type Transfer, type Mapping } from "./advanced-bridge";
import { PeerComparison, PriceComparison } from "./advanced-comparison";
import { ReportSchedule } from "./advanced-delivery";
import { Support } from "./advanced-support";
import { supportChange, type SupportTrial } from "./advanced-support-trial";
import type { Ownership } from "./api";
import { previewInsights } from "./business-insights";
import { GrowthReport } from "./growth-report";
import { DataRules, Connections, type StockRules } from "./advanced-connections";
import s from "./owner-workspace.module.css";

const options = [
  [71, "Sahə üzrə müqayisə", "100 ziyarətə düşən əlaqə cəhdləri", BarChart3],
  [72, "Qiymət müqayisəsi", "Oxşar elanlar üzrə qiymət aralığı", Tags],
  [73, "Hesabat cədvəli", "Gün, saat və fayl növü", CalendarClock],
  [74, "İnkişaf tövsiyələri", "Səhifə, elanlar və müraciətlər", BarChart3],
  [58, "Sürətli dəstək", "Dəstək müraciətlərini izləyin", MessagesSquare],
  [75, "Məlumat ötürmə", "Təsdiqlənmiş məhsulları seçin", Database],
  [76, "Proqram bağlantıları", "Anbar və müştəri məlumatları", Link2],
] as const;
type Props = Controls & {
  business:Ownership; title: string; trial: Trial; catalog: Listing[]; inquiries: Entry[]; has: (id: number) => boolean;
  close: () => void; back: () => void; visible: boolean;
};
export default function AdvancedPanel({ business,title, trial, catalog, inquiries, has, visible, close, back, ...controls }: Props) {
  const [section, navigate] = useState<number>();
  const [delivery, schedule] = useState<Delivery>();
  const [rules, setRules] = useState<{ mapping: Mapping; accepted: string }>();
  const [support, saveSupport] = useState<SupportTrial>({ requests: [] });
  const [stock, setStock] = useState<StockRules>(() => ({ stamps: new Map() }));
  const [ledger, record] = useState<Transfer[]>([]);
  if (!visible || (!has(58) && !has(71))) return null;
  const optionsForPlan = options.filter(([id]) => has(id));
  const active = optionsForPlan.find(([id]) => id === section);
  const menu = has(58) ? "Təhlil və dəstək" : "Təhlil və bağlantılar";
  const { shop } = controls;
  const toMenu = () => navigate(undefined);
  const subtitle = title === "Biznesin adı" ? "Sınaq" : title;
  return <BusinessDialog title={active?.[1] ?? menu} key={active?.[0] ?? 0} subtitle={subtitle} onClose={() => { toMenu(); close(); }}>
    <div className={s.panel}>
      <button type="button" className={s.back} onClick={active ? toMenu : back}>
        <ChevronLeft size={16}/>{active ? menu : "Biznes alətləri"}</button>
      {!active && <div className={s.menu}>
        {optionsForPlan.map(([id, label, detail, Icon]) =>
          <button type="button" key={id} aria-label={label} onClick={() => navigate(id)}>
            <i><Icon size={19}/></i><span>{label}<small>{detail}</small></span><ChevronRight size={16}/>
          </button>)}
      </div>}
      {active?.[0] === 71 && <PeerComparison/>}
      {active?.[0] === 72 && <PriceComparison ownIds={new Set(catalog.map(({ id }) => id))} products={shop.products.length ? shop.products : fromListings(catalog)}/>}
      {active?.[0] === 73 && <ReportSchedule saved={delivery} save={schedule} title={subtitle} rows={reportRows(trial, shop)}/>}
      {active?.[0] === 74 && <GrowthReport data={previewInsights(business,catalog,inquiries)}/>}
      {active?.[0] === 58 && <Support has={has} trial={support} dispatch={event=>{
        const next=supportChange(support,event,has,Date.now());
        if(next)saveSupport(next);
        return !!next;
      }}/>}
      {active?.[0] === 75 && <DataRules {...controls} mode="add" rules={rules} saveRules={setRules}/>}
      {active?.[0] === 76 && <Connections {...controls} stock={stock} setStock={setStock} events={transfers(shop, trial, inquiries)} ledger={ledger} save={record}/>}
      <small className={s.notice}>Sınaq rejimi · Məlumatlar başqa sistemə göndərilmir. Səhifə yenilənəndə seçimlər silinir.</small>
    </div>
  </BusinessDialog>;
}
