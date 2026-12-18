"use client";

import { MessageFilterDrawer, defaultFilters } from "./message-filter-drawer";
import { businessDraft, draftConversation, messageRequest, type Recipient } from "./message-draft";
import { useThreadHistory } from "./use-thread-history";
import { useConversationList } from "./use-conversation-list";
import { ThreadMessages } from "./thread-messages";
import { blockState, matchesRecipient } from "./discussion";
import { filterConversations } from "./conversation-filters";
import { matchInThread, productDraftKey, readDraft, saveDraft } from "./thread-drafts";
import { SearchMark } from "@/components/search-mark";
import { openLoginModal } from "@/features/auth/login-modal-store";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, Star, ChevronDown, ChevronRight, Filter, Headset,
  MessageCircle, MoreVertical, X,
} from "lucide-react";
import styles from "./messages.module.css";
import { MessageComposer } from "./message-composer";
import { useUnreadCountSnapshot } from "./use-unread-count";
import { playMessageSound, unlockMessageSound } from "./notification-sound";
import type { MessageAttachment } from "./media";

import { useSession } from "@/features/auth/session";
import { MessageApiError, messagesApi, refreshUnread, type Conversation } from "./api";
import { NotificationSenders, NotificationThread } from "@/features/notifications/notifications";
import { useNotificationUnread } from "@/features/notifications/use-notification-unread";
import type { NotificationSender } from "@/features/notifications/api";
import { SupportPanel } from "@/features/support/support-panel";
import { useSupportUnread } from "@/features/support/use-support-unread";
import { badgeCount, formatWhen } from "@/features/realtime/format";
import { userSocketConnected } from "@/features/realtime/user-socket";

type Tab = "all" | "mine" | "interested";
/** Left list: chat discussions or the one-way system notifications */
type ListMode = "messages" | "notifications";
/** What replaces the chat in the right panel: the support area or the thread of a system sender */
type SidePanel = { kind: "support" } | { kind: "sender"; sender: NotificationSender } | null;

type MessagesProps = {
  initialProductId: number | null;
  initialBusinessId?: number | null;
  initialMetaId: number | null;
  recipient?: Recipient;
  initialView?: "support" | "notifications" | null;
  initialTicket?: number | "new" | null;
};

function highlight(value: string, query: string) {
  const start = matchInThread(value, query);
  if (start < 0) return value;
  const end = start + query.trim().length;
  return <>{value.slice(0,start)}<mark>{value.slice(start,end)}</mark>{value.slice(end)}</>;
}

export function MessagesPage(props: MessagesProps) {
  const {customer, loading, error} = useSession();
  useEffect(() => {
    if (!customer && !loading && !error) openLoginModal({next:`/messages${window.location.search}`,home:true});
  }, [customer, loading, error]);
  if (!customer) return error ? <p role="alert">{error}</p> : <LoadingSpinner label="Hesab yoxlanılır"/>;
  return <CustomerMessages key={customer.id} {...props}/>;
}

function CustomerMessages({initialProductId,initialBusinessId=null,initialMetaId,recipient,initialView=null,initialTicket=null}: MessagesProps) {
  const [listMode, setListMode] = useState<ListMode>(initialView === "notifications" ? "notifications" : "messages");
  const [sidePanel, setSidePanel] = useState<SidePanel>(initialView === "support" ? { kind: "support" } : null);
  const notificationUnread = useNotificationUnread();
  const supportUnread = useSupportUnread();
  const layoutRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const update=()=>{const element=layoutRef.current;if(!element)return;const bottom=document.querySelector(".mobile-bottom-nav");const reserve=bottom&&getComputedStyle(bottom).display!=="none"?bottom.getBoundingClientRect().height:0;element.style.setProperty("--messages-height",`${Math.max(240,window.innerHeight-element.getBoundingClientRect().top-reserve-12)}px`);};
    update();window.addEventListener("resize",update);
    const observer=new ResizeObserver(update);const header=document.querySelector(".site-header");if(header)observer.observe(header);
    return()=>{window.removeEventListener("resize",update);observer.disconnect();};
  },[]);
  const {customer}=useSession();
  const unreadCount = useUnreadCountSnapshot(customer?.id);
  const [toasts, setToasts] = useState<{ text: string; kind: "error" | "success"; retry: boolean }[]>([]);
  const notify = useCallback((text: string, kind: "error" | "success" = "error", retry = false) => {
    if (!text.trim()) return;
    setToasts(current => current.some(toast => toast.text === text && toast.kind === kind)
      ? current
      : [...current, { text, kind, retry }]);
  }, []);
  const toast = toasts[0];
  const dismissToast = useCallback(() => setToasts(current => current.slice(1)), []);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(dismissToast, toast.kind === "error" ? 8500 : 4500);
    return () => window.clearTimeout(timer);
  }, [toast, dismissToast]);
  const [sending,setSending]=useState(false);
  const [busy,setBusy]=useState(false);
  const [page,setPage]=useState(() => {
    const saved = window.history.state?.axtarChat;
    return saved?.owner===customer?.id && Number.isSafeInteger(saved?.page) && saved.page>0 ? Number(saved.page) : 1;
  });
  const [productId,setProductId]=useState(initialProductId);
  const [draftProductId,setDraftProductId]=useState(initialProductId);
  // "Mesaj yaz" of a business page: businessId while the new discussion is open, draftBusiness = its card
  const [businessId,setBusinessId]=useState<number|null>(null);
  const [draftBusiness,setDraftBusiness]=useState<Record<string, unknown>|null>(null);
  const sendingLock=useRef(false);
  const activeRef=useRef<number|null>(null);
  const [scope,setScope] = useState<"all"|"title"|"person">("all");
  const [fallback,setFallback]=useState(false);
  const listContainer = useRef<HTMLDivElement>(null);
  const previousRow = useRef<number | undefined>(undefined);
  const scrollPosition = useRef(0);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      clearTimeout(timer);
      if (userSocketConnected()) setFallback(false);
      else timer=setTimeout(()=>setFallback(true),4000);
    };
    check();
    window.addEventListener("user-socket-status",check);
    return () => { clearTimeout(timer);window.removeEventListener("user-socket-status",check); };
  }, []);
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(() => {
    const saved=window.history.state?.axtarChat;
    if(initialView || initialProductId || initialBusinessId || initialMetaId || saved?.owner!==customer?.id) return initialMetaId;
    return Number.isSafeInteger(saved?.selectedId) && saved.selectedId>0 ? Number(saved.selectedId) : null;
  });
  useEffect(()=>{
    if (customer) window.history.replaceState({...window.history.state,axtarChat:{owner:customer.id,page,selectedId}},"");
  },[customer,page,selectedId]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState(defaultFilters);
  const [menuOpen, setMenuOpen] = useState(false);
  const draftKey = customer && productId
    ? productDraftKey(customer.id, productId, recipient?.ownerId)
    : customer && businessId ? customer.id + ":business-" + businessId
    : customer && selectedId ? customer.id + ":thread-" + selectedId : "";
  const [messageText, setMessageText] = useState(() => readDraft(draftKey));
  useLayoutEffect(() => { setMessageText(readDraft(draftKey)); }, [draftKey]);
  const draft = useMemo(() => draftConversation(draftProductId, recipient) ?? businessDraft(draftBusiness), [draftProductId, draftBusiness, recipient]);
  const customerId = customer?.id;
  const { conversations, setConversations, listIds, setListIds, loading, lastPage, listTotal,
    listComplete, pageRange, localFilter, collect, setReload } = useConversationList({
      customerId, draftProductId, ownerId: recipient?.ownerId, activeRef, sendingLock, page, setPage,
      filters: { ...filters, tab: activeTab, scope, search }, notify,
    });
  const selectedConversation = productId || businessId ? draft : conversations.find(item => item.id === selectedId) ?? null;
  const history = useThreadHistory({
    customerId, selectedId, selectedConversation, activeRef, messageText, sendingLock, notify, setConversations, setReload,
  });
  const { chatLoading, verifiedThread, setVerifiedThread, threadFailed, setThreadFailed, setChatAttempt } = history;

  useEffect(() => {
    if (!customer || !draftProductId || sending) return;
    const existing = conversations.find(item => matchesRecipient(item, customer.id, draftProductId, recipient?.ownerId));
    if (!existing) return;
    if (productId === draftProductId) {
      if (messageText && !readDraft(customer.id+":thread-"+existing.id)) {
        saveDraft(customer.id+":thread-"+existing.id,messageText);
        saveDraft(draftKey,"");
      }
      setProductId(null);
      setSelectedId(existing.id);
    }
    setDraftProductId(null);
  }, [customer, conversations, draftProductId, productId, sending,messageText,draftKey,recipient?.ownerId]);

  // The discussion with the business of ?business_id: opened when it exists, otherwise a draft until the first message
  useEffect(() => {
    if (!customerId || !initialBusinessId) return;
    const controller = new AbortController();
    void messagesApi(`/business/${initialBusinessId}`, { signal: controller.signal }).then(result => {
      if (controller.signal.aborted) return;
      const data = result.data || {};
      const metaId = Number(data.meta_id);
      if (Number.isSafeInteger(metaId) && metaId > 0) {
        setSelectedId(metaId);
      } else if (data.own) {
        notify("Siz öz biznesinizə mesaj yaza bilməzsiniz.");
      } else if (data.business) {
        setDraftBusiness(data.business);
        setBusinessId(initialBusinessId);
      }
    }).catch(error => {
      if (!controller.signal.aborted) notify(error instanceof Error ? error.message : "Biznes tapılmadı.");
    });
    return () => controller.abort();
  }, [customerId, initialBusinessId, notify]);

  function openSidePanel(panel: NonNullable<SidePanel>) {
    setSidePanel(panel);
    setSelectedId(null);
    setProductId(null);
    setBusinessId(null);
    setMessageText("");
    setMenuOpen(false);
  }

  async function action(kind:"star"|"ignore"|"delete",id=selectedId){
    if(!id || id<1 || busy)return;
    if (kind === "ignore" && selectedConversation) {
      const actionLabel = selectedConversation.blockedByMe ? "blokdan çıxarmaq" : "bloklamaq";
      if (!window.confirm(`${selectedConversation.person} ilə «${selectedConversation.title}» üzrə yazışmanı ${actionLabel} istəyirsiniz? Digər elanlara təsiri məlum deyil.`)) return;
    }
    setBusy(true);
    try{
      const result=await messagesApi(kind==="ignore"?"/ignore":`/discussions/${id}${kind==="star"?"/star":""}`,{method:kind==="delete"?"DELETE":"POST",...(kind==="ignore"?{headers:{"Content-Type":"application/json"},body:JSON.stringify({metaId:id,reason:"spam"})}:{})});
      if(kind==="delete"){
        if (customer) saveDraft(customer.id + ":thread-" + id, "");
        setConversations(current=>current.filter(item=>item.id!==id));setSelectedId(current=>current===id?null:current);refreshUnread();
      }else if(kind==="star")setConversations(current=>current.map(item=>item.id===id?{...item,favorite:typeof result.data?.starred==="boolean"?result.data.starred:!item.favorite}:item));
      else {
        if (activeRef.current === id) setVerifiedThread(undefined);
        const detail = await messagesApi(`/discussions/${id}`);
        if (!detail.data || (detail.data.id != null && Number(detail.data.id) !== id))
          throw new Error("Blok vəziyyəti təsdiqlənmədi.");
        if (activeRef.current === id) setVerifiedThread(id);
        setConversations(current => current.map(item => item.id === id ? { ...item, ...blockState(detail.data) } : item));
      }
      if (typeof result.message === "string") notify(result.message, "success");
      setMenuOpen(false);setReload(value=>value+1);
    }catch(error){
      if (kind === "ignore" && activeRef.current === id) setThreadFailed(id);
      notify(error instanceof Error?error.message:"Sorğu tamamlanmadı.", "error", kind === "ignore");
    }finally{setBusy(false);}
  }

  const { visible: visibleConversations } = useMemo(() => filterConversations(conversations, listIds,
    { ...filters, tab: activeTab, scope, search }), [activeTab, conversations, filters, listIds, scope, search]);

  const countsOnPage = !listComplete;
  const scopeLabel = pageRange ? "Səhifə " + pageRange : "Bu səhifədə";
  const selectedCount = listComplete || localFilter ? visibleConversations.length : listTotal;
  const showUnreadSummary = unreadCount > 0 && !visibleConversations.some(item => item.unread || item.recentIncoming);
  const latestConversation = conversations.reduce<Conversation | undefined>((latest, item) =>
    listIds.has(item.id) && (!latest || (item.lastMessageId ?? 0) > (latest.lastMessageId ?? 0)) ? item : latest, undefined);

  function openConversation(item: Conversation) {
    previousRow.current=item.id;
    scrollPosition.current=listContainer.current?.scrollTop ?? 0;
    setSidePanel(null);
    setProductId(item.id < 0 ? draftProductId : null);
    setBusinessId(item.id < 0 && !draftProductId && draftBusiness ? Number(draftBusiness.id) || null : null);
    setSelectedId(item.id < 0 ? null : item.id);
    setMessageText("");
    setMenuOpen(false);
  }

  useLayoutEffect(() => {
    if (selectedId || productId || businessId || !previousRow.current || !listContainer.current) return;
    listContainer.current.scrollTop=scrollPosition.current;
    listContainer.current.querySelector<HTMLButtonElement>(`[data-row="${previousRow.current}"]`)?.focus({preventScroll:true});
  }, [selectedId,productId,businessId]);
  const threadPending = selectedId !== null && verifiedThread !== selectedId;
  const pinned = draft ?? (initialProductId && selectedConversation?.productId === initialProductId &&
    !visibleConversations.some(item => item.id === selectedConversation.id) ? selectedConversation : null);
  const sidebarConversations = pinned ? [pinned, ...visibleConversations] : visibleConversations;

  async function sendMessage(attachment?: MessageAttachment) {
    const text=messageText.trim();
    const recipient=productId ?? businessId ?? selectedId;
    if ((!text && !attachment) || sendingLock.current || threadPending || !recipient || selectedConversation?.inactive || selectedConversation?.blocked) return false;
    unlockMessageSound();
    const key=productId ? "product_id" : businessId ? "business_id" : "meta_id";
    const init = messageRequest(key, recipient, text, attachment);

    sendingLock.current=true;setSending(true);
    try {
      const result=await messagesApi("",init);
      saveDraft(draftKey,"");
      playMessageSound("sent");
      const metaId=Number(result.data?.metaId ?? result.data?.message?.meta_id ?? selectedId);
      if (typeof result.message === "string") notify(result.message, "success");
      setMessageText("");
      setProductId(null);
      if (productId) setDraftProductId(null);
      setBusinessId(null);
      if (businessId) setDraftBusiness(null);
      if (Number.isSafeInteger(metaId) && metaId > 0) {
        if ((productId || businessId) && draft) {
          setConversations(current => current.some(item => item.id === metaId) ? current : [
            ...current, { ...draft, id: metaId, preview: text || (attachment?.kind === "voice" ? "Səsli mesaj" : "Şəkil"), isMine: true },
          ]);
          setListIds(current => new Set([...current, metaId]));
        }
        if (metaId === selectedId) setChatAttempt(value=>value+1);
        else setSelectedId(metaId);
      }
      setReload(value=>value+1);refreshUnread();
      return true;
    }catch(error){
      if(error instanceof MessageApiError && error.status===401) openLoginModal({next:`/messages${window.location.search}`});
      notify(error instanceof Error?error.message:"Mesaj göndərilmədi.");return false;}finally{sendingLock.current=false;setSending(false);}
  }

  function deleteConversation() {
    if (!selectedConversation?.canDelete || threadPending) return;
    const { person, title } = selectedConversation;
    if (window.confirm(`«${title}» · ${person} ilə söhbəti siyahınızdan silmək istəyirsiniz? Qaralama da silinəcək. Bu əməliyyat qarşı tərəfin tarixçəsinə də təsir edə bilər.`)) void action("delete");
  }

  return (
    <section className={styles.messagesPage} aria-label="Mesajlar">
      {toast && (
        <div className={styles.toast} data-kind={toast.kind}>
          <span role={toast.kind === "error" ? "alert" : "status"}>{toast.text}</span>
          {toast.retry && <button type="button" onClick={() => {
            dismissToast();
            setReload(value => value + 1);
            setChatAttempt(value => value + 1);
          }}>Yenidən cəhd et</button>}
          <button type="button" aria-label="Bildirişi bağla" onClick={dismissToast}><X size={18}/></button>
        </div>
      )}
      <div ref={layoutRef} className={`${styles.layout} ${selectedId !== null || productId !== null || businessId !== null || sidePanel ? styles.hasActive : ""}`}>
        <aside className={styles.listPanel}>
          <div className={styles.listTitle}><h1 className={styles.pageTitle}>Mesajlar</h1>
            {listMode==="messages" && <button type="button" aria-label="Söhbətlərin sırasını dəyiş" onClick={()=>{setPage(1);setFilters(old=>({...old,sort:old.sort==="newest"?"oldest":"newest"}));}}>{filters.sort==="newest"?"Ən yeni ↓":"Ən köhnə ↑"}</button>}
          </div>
          <div className={styles.tabs} role="tablist" aria-label="Söhbət filtrləri">
            {([["all", "Hamısı"], ["mine", "Mənimkilər"], ["interested", "Maraqlandıqlarım"]] as const).map(([value, label]) => {
              // The tabs filter discussions: choosing one from the notifications list goes back to the messages
              const active = listMode === "messages" && activeTab === value;
              return <button key={value} className={active ? styles.activeTab : ""} onClick={() => { setPage(1); setActiveTab(value); setListMode("messages"); }} role="tab" aria-selected={active}>{label}</button>;
            })}
          </div>
          <div className={styles.modeSwitch} role="group" aria-label="Siyahı növü">
            <button type="button" className={listMode === "notifications" ? styles.activeMode : ""} aria-pressed={listMode === "notifications"} onClick={() => setListMode("notifications")}>
              Bildirişlər{notificationUnread > 0 && <span className={styles.modeBadge} aria-label={`${notificationUnread} oxunmamış bildiriş`}>{badgeCount(notificationUnread)}</span>}
            </button>
            <button type="button" className={listMode === "messages" ? styles.activeMode : ""} aria-pressed={listMode === "messages"} onClick={() => setListMode("messages")}>
              Mesajlar{unreadCount > 0 && <span className={styles.modeBadge} aria-label={`${unreadCount} oxunmamış mesaj`}>{badgeCount(unreadCount)}</span>}
            </button>
          </div>
          {/* Pinned above both lists: it does not scroll away */}
          <button type="button" className={`${styles.supportRow} ${sidePanel?.kind === "support" ? styles.supportRowActive : ""}`} disabled={sending} aria-current={sidePanel?.kind === "support" ? "true" : undefined} onClick={() => { if (sidePanel?.kind !== "support") openSidePanel({ kind: "support" }); }}>
            <span className={styles.supportIcon} aria-hidden="true"><Headset size={20}/></span>
            <span className={styles.supportText}><strong>Dəstək</strong><small>Sualınız var? Bizə yazın</small></span>
            {supportUnread > 0
              ? <span className={styles.modeBadge} aria-label={`${supportUnread} oxunmamış cavab`}>{badgeCount(supportUnread)}</span>
              : <ChevronRight size={18} aria-hidden="true"/>}
          </button>
          {listMode === "notifications" ? (
            <NotificationSenders
              selectedId={sidePanel?.kind === "sender" ? sidePanel.sender.id : null}
              onOpen={sender => { if (!sending) openSidePanel({ kind: "sender", sender }); }}
            />
          ) : <>
          <div className={styles.searchRow}>
            <label className={styles.searchBox}>
              <SearchMark size={22} />
              <input value={search} onChange={(event) => {setSearch(event.target.value);setPage(1);}} maxLength={200} placeholder="Söhbətlərdə axtar..." aria-label="Söhbətlərdə axtar" />
            </label>
            <button type="button" className={styles.filterButton} onClick={() => setFilterOpen(true)} aria-label="Söhbətləri filtrlə"><Filter size={26} /></button>
          </div>
          {search.trim() && <div className={styles.searchScope}>
            {(["all","title","person"] as const).map(key=><button type="button" key={key} aria-pressed={scope===key} onClick={()=>{setScope(key);setPage(1);}}>{{all:"Hamısı",title:"Elan",person:"Ad"}[key]}</button>)}
            {scope!=="all" && countsOnPage && <small>{scopeLabel}</small>}
          </div>}
          {showUnreadSummary && <div className={styles.unreadSummary} role="status">
            <span>{unreadCount} oxunmamış mesaj</span>
            {latestConversation && latestConversation.id !== selectedId &&
              <button type="button" disabled={sending} onClick={() => openConversation(latestConversation)}>Son söhbətə bax</button>}
          </div>}
          <div ref={listContainer} className={styles.conversationList}>{loading&&<LoadingSpinner label="Söhbətlər yüklənir"/>}
            {sidebarConversations.map((item) => (
              <div key={item.id} className={styles.threadRow}>
              <button
                type="button"
                data-row={item.id}
                disabled={sending}
                data-unread={Boolean(item.unread || (unreadCount > 0 && item.recentIncoming))}
                className={`${styles.conversation} ${selectedConversation?.id === item.id ? styles.selectedConversation : ""}`}
                onClick={() => {
                  if (selectedConversation?.id === item.id) return;
                  openConversation(item);
                }}
              >
                <img className={styles.conversationImage} src={item.id < 0 ? item.listingImage : item.image} alt="" />
                <span className={styles.conversationDetails}>
                  <span className={styles.conversationTop}><strong>{highlight(item.title,search)}</strong><time>{item.date}</time></span>
                  <span className={styles.conversationListing}>{item.inactive ? item.trashed ? "Elan silinib" : "Elan aktiv deyil" : item.type === "business" ? "Biznes" : "Elan"} · {highlight(item.person,search)}{!item.inactive && item.listingPrice && <> · {item.previousPrice && <del>{item.previousPrice}</del>} {item.listingPrice}</>}</span>
                  <span className={styles.conversationPreview}>{item.preview}</span>
                </span>
                {(item.unread || (unreadCount > 0 && item.recentIncoming)) &&
                  <span className={styles.unreadDot} role="img" aria-label={item.unread ? "Oxunmamış" : "Yeni mesaj"} />}
              </button>
              {item.id>0 && <button type="button" className={styles.rowStar} disabled={busy} onClick={()=>void action("star",item.id)} aria-pressed={item.favorite}
                aria-label={item.title+(item.favorite?" — ulduzu sil":" — ulduzla")}><Star size={17} fill={item.favorite?"currentColor":"none"}/></button>}
              </div>
            ))}
            {!loading && !sidebarConversations.length && <p className={styles.noConversations}>{countsOnPage ? scopeLabel + " · Söhbət tapılmadı" : "Söhbət tapılmadı"}</p>}
          </div>
          <div className={styles.conversationCount}>{countsOnPage && (collect || selectedCount == null)
            ? `${scopeLabel} · ${visibleConversations.length} söhbət`
            : `Cəmi · ${selectedCount} söhbət`}{lastPage>1&&<div><button disabled={page<=1||loading} onClick={()=>setPage(value=>value-1)}>Əvvəlki</button><span>{pageRange && "Qrup "}{page}/{lastPage}</span><button disabled={page>=lastPage||loading} onClick={()=>setPage(value=>value+1)}>Növbəti</button></div>}</div>
          </>}
        </aside>

        <section className={styles.chatPanel} aria-label={sidePanel?.kind === "support" ? "Dəstək" : sidePanel?.kind === "sender" ? `Bildirişlər: ${sidePanel.sender.name}` : selectedConversation ? `Söhbət: ${selectedConversation.title}` : "Söhbət pəncərəsi"}>
          {sidePanel?.kind === "support" ? (
            <SupportPanel initialTicket={initialTicket} onBack={() => setSidePanel(null)} notify={notify}/>
          ) : sidePanel?.kind === "sender" ? (
            <NotificationThread key={customerId + ":" + sidePanel.sender.id} sender={sidePanel.sender} onBack={() => setSidePanel(null)}/>
          ) : threadPending && !chatLoading && !busy && threadFailed === selectedId ? (
            <div className={styles.emptyState}>
              <p role="status">Söhbət təsdiqlənmədi.</p>
              <button type="button" className={styles.olderButton} onClick={() => setChatAttempt(value => value + 1)}>Yenidən yoxla</button>
              <button type="button" className={styles.olderButton} onClick={() => setSelectedId(null)}>Söhbətlərə qayıt</button>
            </div>
          ) : selectedConversation ? (
            <>
              <header className={styles.chatHeader}>
                <button type="button" className={styles.backButton} disabled={sending} onClick={() => { setSelectedId(null); setProductId(null); setBusinessId(null); }} aria-label="Söhbət siyahısına qayıt"><ArrowLeft size={21} /></button>
                <img src={selectedConversation.image} className={styles.personAvatar} alt="" />
                <strong>{selectedConversation.person}<small style={{display:"block"}}>{selectedConversation.lastSeen}</small></strong>
                {!productId && !businessId && <div className={styles.menuWrap}>
                  <button type="button" className={styles.moreButton} disabled={sending} aria-label="Söhbət seçimləri" aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}><MoreVertical size={24} /></button>
                  {menuOpen && <div className={styles.chatMenu}>{!selectedConversation.inactive && selectedConversation.listingTitle && <a href={selectedConversation.listingHref}>{selectedConversation.businessId ? "Biznesə bax" : "Elana bax"}</a>}<button type="button" disabled={busy} onClick={()=>void action("star")}>{selectedConversation.favorite?"Ulduzu sil":"Ulduzla"}</button><button type="button" disabled={busy||threadPending} onClick={()=>void action("ignore")}>{selectedConversation.blockedByMe?"Blokdan çıxar":"Blokla (spam)"}</button>{selectedConversation.canDelete&&<button type="button" disabled={busy||threadPending} onClick={deleteConversation}>Söhbəti sil</button>}</div>}
                </div>}
              </header>

              {fallback && <small role="status" className={styles.status}>Yenidən qoşuluruq. Mesajlar vaxtaşırı yoxlanılır.</small>}
              {selectedConversation.inactive ? <p className={styles.status}>{selectedConversation.trashed ? "Elan silinib." : "Elan aktiv deyil."} <a href={"/full-search?title="+encodeURIComponent(selectedConversation.title)}>Oxşar elanlar</a></p> : selectedConversation.listingTitle && (
                <a href={selectedConversation.listingHref} className={styles.listingCard}>
                  <img src={selectedConversation.listingImage} alt="" />
                  <span className={styles.listingInfo}>
                    {selectedConversation.previousPrice && <span><del>{selectedConversation.previousPrice}</del>{selectedConversation.priceChangedAt && <small> · {formatWhen(selectedConversation.priceChangedAt)}</small>}</span>} {selectedConversation.listingPrice && <strong>{selectedConversation.listingPrice}</strong>}
                    <b>{selectedConversation.productId ? `№${selectedConversation.productId} · ` : ""}{selectedConversation.listingTitle}</b>
                  </span>
                  <span className={styles.listingLink}>{selectedConversation.businessId ? "Biznesə bax" : "Elana bax"} <ChevronDown size={18} /></span>
                </a>
              )}

              <ThreadMessages key={selectedConversation.id} selectedConversation={selectedConversation} history={history}/>

              {selectedConversation.blocked&&<p role="status">Bu söhbətdə mesajlaşma bloklanıb.</p>}<MessageComposer key={initialProductId && selectedConversation.productId === initialProductId && (productId || selectedConversation.isMine) ? `product-${initialProductId}` : selectedConversation.id} value={messageText} onChange={text=>{saveDraft(draftKey,text);setMessageText(text);}} onSend={sendMessage} sending={sending} disabled={threadPending||busy||selectedConversation.blocked||selectedConversation.inactive}/>

            </>
          ) : (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}><MessageCircle size={73} fill="currentColor" /><MessageCircle size={73} fill="currentColor" /></div>
              <h2>Mesajlar</h2>
              <p>Söhbətə başlamaq üçün soldan bir yazışma seçin.</p>
            </div>
          )}
        </section>
      </div>

      {filterOpen && <MessageFilterDrawer rows={conversations} ids={listIds}
        filter={{ ...filters, tab: activeTab, scope, search }} scopeLabel={countsOnPage ? scopeLabel : undefined}
        onClose={() => setFilterOpen(false)} onApply={next => {
          setFilters(next);
          setPage(1);
          setFilterOpen(false);
        }}/>}
    </section>
  );
}
