"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, Inbox, MessageCircleQuestion, PhoneIncoming } from "lucide-react";
import { openLoginModal } from "../auth/login-modal-store";
import { useSession } from "../auth/session";
import type { Listing } from "../listings/data";
import { requestAccess, toggleClosed, type Closed, type Entry, type RequestKind } from "./business-requests";
import { emptyWorkspace, exampleRequests, lastStep, recordedSale, workspacePlan, type Workspace } from "./owner-workspace";
import { RequestForm } from "./request-form";
import { RequestInbox } from "./request-inbox";
import type { Ownership } from "./api";
import { BusinessTools } from "./business-tools";
import styles from "./business-requests.module.css";

type Props = {
  business: Ownership; catalog: Listing[]; ownerId?: number; simulation: boolean; ids?: ReadonlySet<number>;
};

function readClosed(key?: string): Closed {
  if (key) try {
    const value = JSON.parse(localStorage.getItem(key) ?? "{}");
    if (value && typeof value === "object" && !Array.isArray(value)) return value;
  } catch { /* Private browsing can disable storage. */ }
  return {};
}

export function BusinessRequestActions(props: Props) {
  const { customer, loading } = useSession();
  const { business, simulation, ids } = props;
  if (!requestAccess(business, simulation, ids) || (!simulation && loading)) return null;
  return <Actions key={[business.id, business.title, customer?.id, props.ownerId, simulation].join(":")}
    {...props} signedIn={!!customer}/>;
}

function Actions({ business, catalog, simulation, ownerId, signedIn, ids }: Props & { signedIn: boolean }) {
  const [panel, setPanel] = useState<RequestKind | "inbox">();
  const [work, setWork] = useState(emptyWorkspace);
  const plan = workspacePlan(business.package?.title || business.level || "", simulation ? ids : undefined);
  const change = (patch: Partial<Workspace>) => setWork(prev => ({ ...prev, ...patch }));
  const [demo, setDemo] = useState<Entry[]>([]);
  const key = !simulation && ownerId ? "axtar:requests:closed:v1:" + ownerId + ":" + business.id : undefined;
  const [closed, setClosed] = useState(() => readClosed(key));
  const [warning, setWarning] = useState("");
  function toggle(entry: Entry) {
    const next = toggleClosed(entry, closed);
    setClosed(next);
    if (key) try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      setWarning("Statusu yalnız səhifə açıq olduğu müddətdə saxlamaq mümkündür.");
    }
  }
  function open(kind: RequestKind) {
    if (!simulation && !signedIn) return openLoginModal({ next: "/ownerships/" + business.id });
    setPanel(kind);
  }
  function toggleFromInbox(entry: Entry) {
    const step = lastStep(work, entry);
    if (step && (step.stage === "won" || step.stage === "lost") && closed[entry.id] === entry.version) {
      change(recordedSale(work, entry, { ...step, stage: "new", at: Date.now(), note: "Yenidən açıldı", amount: 0 }));
    }
    toggle(entry);
  }
  const close = () => {
    change({ activeCampaign: undefined });
    setPanel(undefined);
  };
  const showInbox = () => setPanel("inbox");
  const common = { title: business.title, businessId: business.id, close };
  const management = {
    business, ids, work, change, ownerId,
    simulate: simulation ? () => setPanel("price") : undefined,
    example: simulation ? () => setDemo(prev => prev.length ? prev : exampleRequests(Date.now())) : undefined,
  };
  const dialog = panel === "inbox" && (ownerId || simulation) ?
    <RequestInbox {...common} management={management} closed={closed} onToggle={toggleFromInbox} demo={simulation ? demo : undefined}
      onReply={(id, reply) => setDemo(prev => prev.map(item => item.id === id ? { ...item, answered: true, reply } : item))}/> :
    (panel === "price" || panel === "call") && !ownerId ?
      <RequestForm {...common} questions={simulation && plan.has(45) ? work.questions : []} kind={panel} catalog={catalog} openInbox={showInbox}
        demo={simulation ? (text, phone) => {
          setDemo(prev => [{
            id: prev.length + 1, version: 1, kind: panel, date: Date.now(), person: "Sınaq müştərisi",
            text: text.slice(text.indexOf("\n") + 1), phone, answered: false, source: work.activeCampaign,
          }, ...prev]);
          change({ activeCampaign: undefined });
        } : undefined}/> : null;
  return <div className={styles.bar} data-request-actions="">
    {!ownerId && <>
      <button type="button" data-preview-toggle="" onClick={() => open("price")}><MessageCircleQuestion size={17}/>Qiymət soruş</button>
      <button type="button" data-preview-toggle="" onClick={() => open("call")}><PhoneIncoming size={17}/>Geri zəng sifarişi</button>
    </>}
    {(ownerId || simulation) && <button type="button" data-preview-toggle="" onClick={showInbox}>
      <Inbox size={17}/>{simulation ? "Sınaq · Müraciətlər" : "Müştəri müraciətləri"}
      {simulation && !!demo.length && <strong>{demo.length}</strong>}
    </button>}
    {(ownerId || simulation) && (
      <BusinessTools key={plan.staff} has={plan.has} data={() => ({ business, catalog, inquiries: demo })}>
        <CalendarDays size={17}/>Sınaq · Biznes alətləri
      </BusinessTools>
    )}
    {warning && <small role="alert">{warning}</small>}
    {dialog && createPortal(dialog, document.body)}
  </div>;
}
