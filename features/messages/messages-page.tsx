"use client";

import { LoadingSpinner } from "@/components/loading-spinner";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft, Check, CheckCheck, ChevronDown, Filter, Heart,
  MessageCircle, MoreVertical, Search, X,
} from "lucide-react";
import styles from "./messages.module.css";
import { MessageComposer } from "./message-composer";
import { AudioPreview } from "./audio-preview";
import { useUnreadCountSnapshot } from "./use-unread-count";
import { playMessageSound, unlockMessageSound } from "./notification-sound";
import type { MessageAttachment } from "./media";

import { useRouter } from "next/navigation";
import { useSession } from "@/features/auth/session";
import { messagesApi, mapConversation, mapMessage, safeImage, defaultAvatar, refreshUnread, latestReplyId, visibleMessageReceipt, type Conversation, type Message } from "./api";

type Tab = "all" | "mine" | "interested";
type FilterDraft = { type: "all" | "ad" | "business"; unread: boolean; favorite: boolean; sort: "newest" | "oldest" };
const defaultFilters: FilterDraft = { type: "all", unread: false, favorite: false, sort: "newest" };
const receiptLabels = { sent: "Göndərildi", delivered: "Çatdırıldı", read: "Oxundu" } as const;

type Recipient = { title: string; price: string; image: string; slug: string; name?: string; avatar?: string; business: boolean };

export function MessagesPage({ initialProductId, initialMetaId, recipient }: {
  initialProductId: number | null;
  initialMetaId: number | null;
  recipient?: Recipient;
}) {
  const layoutRef=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const update=()=>{const element=layoutRef.current;if(!element)return;const bottom=document.querySelector(".mobile-bottom-nav");const reserve=bottom&&getComputedStyle(bottom).display!=="none"?bottom.getBoundingClientRect().height:0;element.style.setProperty("--messages-height",`${Math.max(240,window.innerHeight-element.getBoundingClientRect().top-reserve-12)}px`);};
    update();window.addEventListener("resize",update);
    const observer=new ResizeObserver(update);const header=document.querySelector(".site-header");if(header)observer.observe(header);
    return()=>{window.removeEventListener("resize",update);observer.disconnect();};
  },[]);
  const router=useRouter();
  const {customer,loading:sessionLoading}=useSession();
  const unreadCount = useUnreadCountSnapshot(customer?.id);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [listIds, setListIds] = useState<Set<number>>(new Set());
  const [loading,setLoading]=useState(false);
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
  const [page,setPage]=useState(1);
  const [lastPage,setLastPage]=useState(1);
  const [messagePage,setMessagePage]=useState(1);
  const [messageLastPage,setMessageLastPage]=useState(1);
  const [chatLoading,setChatLoading]=useState(false);
  const [reload,setReload]=useState(0);
  const [chatAttempt,setChatAttempt]=useState(0);
  const [productId,setProductId]=useState(initialProductId);
  const [draftProductId,setDraftProductId]=useState(initialProductId);
  const sendingLock=useRef(false);
  const activeRef=useRef<number|null>(null);
  const olderScroll=useRef<{ height: number; top: number } | null>(null);
  const loadedListQuery = useRef("");
  useEffect(()=>{
    if(!sessionLoading&&!customer)router.replace(`/login?${new URLSearchParams({next: `/messages${window.location.search}`})}`);
  },[customer,sessionLoading,router]);
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState(initialMetaId);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filters, setFilters] = useState(defaultFilters);
  const [draftFilters, setDraftFilters] = useState(defaultFilters);
  const [menuOpen, setMenuOpen] = useState(false);
  const [messageText, setMessageText] = useState("");
  const messagesContainer = useRef<HTMLDivElement>(null);
  const draft = useMemo<Conversation | null>(() => {
    if (!draftProductId) return null;
    return {
      ...mapConversation({ id: -draftProductId }),
      productId: draftProductId,
      title: recipient?.title || "Elan",
      person: recipient?.name || "Elan sahibi",
      image: safeImage(recipient?.avatar),
      listingTitle: recipient?.title || "",
      listingPrice: recipient?.price || "",
      listingImage: safeImage(recipient?.image),
      listingHref: recipient ? `/product/${encodeURIComponent(recipient.slug)}` : "/full-search",
      type: recipient?.business ? "business" : "ad",
      preview: "Yeni söhbət",
    };
  }, [draftProductId, recipient]);

  useEffect(() => {
    if (!customer || !draftProductId || sending) return;
    const existing = conversations.find(item =>
      item.productId === draftProductId &&
      (item.creatorId === undefined ? item.isMine : item.creatorId === customer.id));
    if (!existing) return;
    if (productId === draftProductId) {
      setProductId(null);
      setSelectedId(existing.id);
    }
    setDraftProductId(null);
  }, [customer, conversations, draftProductId, productId, sending]);

  const customerId = customer?.id;
  useEffect(() => {
    if (!customerId || !draftProductId || lastPage <= 1) return;
    const controller = new AbortController();
    async function findDiscussion() {
      for (let pageNumber = 2; pageNumber <= lastPage && !controller.signal.aborted; pageNumber++) {
        const result = await messagesApi(`/discussions?page=${pageNumber}`, { signal: controller.signal });
        if (controller.signal.aborted || !Array.isArray(result.data?.data)) return;
        const match = result.data.data.map(mapConversation).find((item: Conversation) =>
          item.productId === draftProductId &&
          (item.creatorId === undefined ? item.isMine : item.creatorId === customerId));
        if (match) {
          setConversations(current => current.some(item => item.id === match.id) ? current : [...current, match]);
          return;
        }
      }
    }
    void findDiscussion().catch(() => {
      // The product-based send endpoint remains available if the lookup fails.
    });
    return () => controller.abort();
  }, [customerId, draftProductId, lastPage]);

  useEffect(()=>{
    if(!customer)return;
    const controller=new AbortController();
    const params=new URLSearchParams({q:search,page:String(page)});
    if(filters.favorite)params.set("type","starred");
    const query = params.toString();
    if (loadedListQuery.current !== query) setLoading(true);
    const timer=setTimeout(()=>{
      void messagesApi(`/discussions?${query}`,{signal:controller.signal}).then(payload=>{
        if(controller.signal.aborted)return;
        if(!Array.isArray(payload.data?.data))throw new Error("Söhbət cavabı düzgün deyil.");
        loadedListQuery.current = query;
        const items: Conversation[]=payload.data.data.map(mapConversation);
        setListIds(new Set(items.map(item=>item.id)));
        setConversations(current=>{
          const selected=current.find(item=>item.id===activeRef.current);
          const next=items.map((item:Conversation)=>{
            const old=current.find(value=>value.id===item.id);
            if (old && item.id === activeRef.current) {
              return { ...item, ...old, favorite: item.favorite, preview: item.preview, date: item.date,
                lastMessageId: item.lastMessageId, lastMessageMine: item.lastMessageMine, canDelete: item.canDelete,
                unread: item.unread && old.unread, recentIncoming: false };
            }
            const arrived = old?.lastMessageId !== undefined && item.lastMessageId !== undefined &&
              item.lastMessageId > old.lastMessageId && item.lastMessageMine === false;
            return { ...item, recentIncoming: arrived || Boolean(old?.recentIncoming), messages: old?.messages || [] };
          });
          return selected && !next.some((item:Conversation)=>item.id===selected.id) ? [...next,selected] : next;
        });
        setLastPage(payload.data.meta?.last_page||1);
      }).catch(error=>{if(!controller.signal.aborted)notify(error.message, "error", true);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    },300);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[customer,search,page,filters.favorite,reload,notify]);
  useEffect(()=>{
    activeRef.current=selectedId;
    olderScroll.current=null;
    setMessagePage(1);
    setMessageLastPage(1);
  },[selectedId]);
  useEffect(()=>{
    if (!customer || !selectedId) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let latestId: number | undefined;
    let running = false;
    let timer: ReturnType<typeof setTimeout>;

    async function sync(initial = false) {
      if (controller.signal.aborted || running) return;
      clearTimeout(timer);
      running = true;
      if (initial) setChatLoading(true);
      try {
        if (!initial && (document.hidden || sendingLock.current)) return;
        const [head, result] = await Promise.all([
          initial ? messagesApi(`/discussions/${selectedId}`, options) : null,
          messagesApi(`/discussions/${selectedId}/messages?page=1`, options),
        ]);
        if (controller.signal.aborted) return;
        if (!Array.isArray(result.data?.data)) throw new Error("Mesaj cavabı düzgün deyil.");

        const messages: Message[] = result.data.data.map(mapMessage).reverse();
        const lastId = latestId;
        const incoming = lastId !== undefined && messages.some(message => !message.mine && message.id > lastId);
        latestId = messages.reduce((id, message) => Number.isSafeInteger(message.id) ? Math.max(id, message.id) : id, lastId ?? 0);
        const detail = head?.data;
        const product = detail?.product || {};
        const opponent = detail?.opponent || {};
        setConversations(current => {
          const previous = current.find(item => item.id === selectedId) || mapConversation({ id: selectedId });
          const firstId = messages[0]?.id;
          const history = firstId === undefined ? [] : previous.messages.filter(item => item.id < firstId);
          const header = detail ? {
            title: product.title || previous.title,
            listingTitle: product.title || "",
            listingPrice: product.price != null ? `${product.price} ₼` : "",
            listingImage: safeImage(product.image),
            listingHref: product.id_slug ? `/product/${encodeURIComponent(product.id_slug)}` : previous.listingHref,
            image: safeImage(opponent.logo),
            person: [opponent.name, opponent.last_name].filter(Boolean).join(" ") || previous.person,
            lastSeen: detail.opponent_last_seen,
            blocked: detail.blocked_by_me || detail.blocked_by_opponent,
            blockedByMe: detail.blocked_by_me,
            trashed: product.trashed,
          } : {};
          const updated = { ...previous, ...header, unread: false, recentIncoming: false, messages: [...history, ...messages] };
          return current.some(item => item.id === selectedId)
            ? current.map(item => item.id === selectedId ? updated : item)
            : [...current, updated];
        });
        setMessageLastPage(result.data.meta?.last_page || 1);
        if (incoming) {
          playMessageSound();
          setReload(value => value + 1);
        }
        if (initial || incoming) refreshUnread();
      } catch (error) {
        if (initial && !controller.signal.aborted) {
          notify(error instanceof Error ? error.message : "Mesajlar yüklənmədi.", "error", true);
        }
      } finally {
        running = false;
        if (!controller.signal.aborted) {
          if (initial) setChatLoading(false);
          timer = setTimeout(() => void sync(), 3000);
        }
      }
    }

    const wake = () => { if (!document.hidden) void sync(); };
    void sync(true);
    window.addEventListener("focus", wake);
    window.addEventListener("incoming-message", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      controller.abort();
      clearTimeout(timer);
      window.removeEventListener("focus", wake);
      window.removeEventListener("incoming-message", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [customer, selectedId, chatAttempt, notify]);

  useEffect(() => {
    if (!customer) return;
    const reloadList = () => {
      if (!document.hidden && !sendingLock.current) setReload(value => value + 1);
    };
    const timer = setInterval(reloadList, 12000);
    window.addEventListener("incoming-message", reloadList);
    window.addEventListener("focus", reloadList);
    document.addEventListener("visibilitychange", reloadList);
    return () => {
      clearInterval(timer);
      window.removeEventListener("incoming-message", reloadList);
      window.removeEventListener("focus", reloadList);
      document.removeEventListener("visibilitychange", reloadList);
    };
  }, [customer]);
  async function olderMessages(){
    if(!selectedId||chatLoading||messagePage>=messageLastPage)return;
    const id=selectedId,next=messagePage+1;setChatLoading(true);
    try{const result=await messagesApi(`/discussions/${id}/messages?page=${next}`);if(activeRef.current!==id)return;
      const added:Message[]=result.data.data.map(mapMessage).reverse();
      const container=messagesContainer.current;
      if(container) olderScroll.current={height:container.scrollHeight,top:container.scrollTop};
      setConversations(current=>current.map(item=>item.id===id?{...item,messages:[...added.filter(message=>!item.messages.some(existing=>existing.id===message.id)),...item.messages]}:item));setMessagePage(next);
    }catch(error){if(activeRef.current===id)notify(error instanceof Error?error.message:"Mesajlar yüklənmədi.");}finally{if(activeRef.current===id)setChatLoading(false);}
  }
  async function action(kind:"star"|"ignore"|"delete"){
    if(!selectedId||busy)return;
    const id=selectedId;setBusy(true);
    try{
      const result=await messagesApi(kind==="ignore"?"/ignore":`/discussions/${id}${kind==="star"?"/star":""}`,{method:kind==="delete"?"DELETE":"POST",...(kind==="ignore"?{headers:{"Content-Type":"application/json"},body:JSON.stringify({metaId:id,reason:"spam"})}:{})});
      if(kind==="delete"){
        setConversations(current=>current.filter(item=>item.id!==id));setSelectedId(current=>current===id?null:current);refreshUnread();
      }else if(kind==="star")setConversations(current=>current.map(item=>item.id===id?{...item,favorite:typeof result.data?.starred==="boolean"?result.data.starred:!item.favorite}:item));
      else {const detail=await messagesApi(`/discussions/${id}`);setConversations(current=>current.map(item=>item.id===id?{...item,blocked:detail.data.blocked_by_me||detail.data.blocked_by_opponent,blockedByMe:detail.data.blocked_by_me}:item));}
      if (typeof result.message === "string") notify(result.message, "success");
      setMenuOpen(false);setReload(value=>value+1);
    }catch(error){notify(error instanceof Error?error.message:"Sorğu tamamlanmadı.");}finally{setBusy(false);}
  }

  const visibleConversations = useMemo(() => {
    return conversations
      .filter((item) => {
        if (!listIds.has(item.id)) return false;
        const tabMatches =
          activeTab === "all" ||
          (activeTab === "mine" && item.isMine) ||
          (activeTab === "interested" && item.interested);
        const typeMatches = filters.type === "all" || item.type === filters.type;
        const statusMatches = (!filters.unread || item.unread || (unreadCount > 0 && item.recentIncoming)) && (!filters.favorite || item.favorite);
        return tabMatches && typeMatches && statusMatches;
      })
      .sort((a, b) => {
        const unreadFirst = Number(Boolean(b.unread || (unreadCount && b.recentIncoming))) -
          Number(Boolean(a.unread || (unreadCount && a.recentIncoming)));
        const activityOrder = (b.lastMessageId ?? 0) - (a.lastMessageId ?? 0) || b.id - a.id;
        return unreadFirst || (filters.sort === "newest" ? activityOrder : -activityOrder);
      });
  }, [activeTab, conversations, filters, listIds, unreadCount]);

  const showUnreadSummary = unreadCount > 0 && !visibleConversations.some(item => item.unread || item.recentIncoming);
  const latestConversation = conversations.reduce<Conversation | undefined>((latest, item) =>
    listIds.has(item.id) && (!latest || (item.lastMessageId ?? 0) > (latest.lastMessageId ?? 0)) ? item : latest, undefined);

  function openConversation(item: Conversation) {
    setProductId(item.id < 0 ? draftProductId : null);
    setSelectedId(item.id < 0 ? null : item.id);
    setMessageText("");
    setMenuOpen(false);
  }

  const selectedConversation = productId ? draft : conversations.find((item) => item.id === selectedId) ?? null;
  const pinned = draft ?? (initialProductId && selectedConversation?.productId === initialProductId &&
    !visibleConversations.some(item => item.id === selectedConversation.id) ? selectedConversation : null);
  const sidebarConversations = pinned ? [pinned, ...visibleConversations] : visibleConversations;
  const replyId = selectedConversation ? latestReplyId(selectedConversation.messages) : 0;

  useLayoutEffect(() => {
    const container = messagesContainer.current;
    if (!container) return;
    const previous = olderScroll.current;
    if (previous) {
      olderScroll.current = null;
      container.scrollTop = previous.top + container.scrollHeight - previous.height;
      return;
    }
    container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [selectedId, messagePage, selectedConversation?.messages.length]);

  function openFilter() {
    setDraftFilters(filters);
    setFilterOpen(true);
  }

  function applyFilter() {
    setFilters(draftFilters);setPage(1);
    setFilterOpen(false);
  }

  async function sendMessage(attachment?: MessageAttachment) {
    const text=messageText.trim();
    const recipient=productId ?? selectedId;
    if ((!text && !attachment) || sendingLock.current || !recipient) return false;
    unlockMessageSound();
    const key=productId ? "product_id" : "meta_id";
    let init: RequestInit;
    if (attachment) {
      const body = new FormData();
      body.set(key, String(recipient));
      body.set(attachment.kind, attachment.file);
      if (text) body.set("text", text);
      init = { method: "POST", body };
    } else {
      init = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [key]: recipient, text }) };
    }

    sendingLock.current=true;setSending(true);
    try {
      const result=await messagesApi("",init);
      playMessageSound("sent");
      const metaId=Number(result.data?.metaId ?? result.data?.message?.meta_id ?? selectedId);
      if (typeof result.message === "string") notify(result.message, "success");
      setMessageText("");
      setProductId(null);
      if (productId) setDraftProductId(null);
      if (Number.isSafeInteger(metaId) && metaId > 0) {
        if (productId && draft) {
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
    }catch(error){notify(error instanceof Error?error.message:"Mesaj göndərilmədi.");return false;}finally{sendingLock.current=false;setSending(false);}
  }

  function deleteConversation() {
    if(window.confirm("Söhbəti silməyə əminsiniz?"))void action("delete");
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
      <div ref={layoutRef} className={`${styles.layout} ${selectedId !== null || productId !== null ? styles.hasActive : ""}`}>
        <aside className={styles.listPanel}>
          <h1 className={styles.pageTitle}>Mesajlar</h1>
          <div className={styles.tabs} role="tablist" aria-label="Söhbət filtrləri">
            <button className={activeTab === "all" ? styles.activeTab : ""} onClick={() => setActiveTab("all")} role="tab" aria-selected={activeTab === "all"}>Hamısı</button>
            <button className={activeTab === "mine" ? styles.activeTab : ""} onClick={() => setActiveTab("mine")} role="tab" aria-selected={activeTab === "mine"}>Mənimkilər</button>
            <button className={activeTab === "interested" ? styles.activeTab : ""} onClick={() => setActiveTab("interested")} role="tab" aria-selected={activeTab === "interested"}>Maraqlandıqlarım</button>
          </div>
          <div className={styles.searchRow}>
            <label className={styles.searchBox}>
              <Search size={22} aria-hidden="true" />
              <input value={search} onChange={(event) => {setSearch(event.target.value);setPage(1);}} placeholder="Söhbətlərdə axtar..." aria-label="Söhbətlərdə axtar" />
            </label>
            <button type="button" className={styles.filterButton} onClick={openFilter} aria-label="Söhbətləri filtrlə"><Filter size={26} /></button>
          </div>
          {showUnreadSummary && <div className={styles.unreadSummary} role="status">
            <span>{unreadCount} oxunmamış mesaj</span>
            {latestConversation && latestConversation.id !== selectedId &&
              <button type="button" disabled={sending} onClick={() => openConversation(latestConversation)}>Son söhbətə bax</button>}
          </div>}
          <div className={styles.conversationList}>{loading&&<LoadingSpinner label="Söhbətlər yüklənir"/>}
            {sidebarConversations.map((item) => (
              <button
                type="button"
                key={item.id}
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
                  <span className={styles.conversationTop}><strong>{item.title}</strong><time>{item.date}</time></span>
                  <span className={styles.conversationListing}>{item.type === "business" ? "Biznes" : "Elan"} · {item.person}</span>
                  <span className={styles.conversationPreview}>{item.preview}</span>
                </span>
                {(item.unread || (unreadCount > 0 && item.recentIncoming)) &&
                  <span className={styles.unreadDot} role="img" aria-label={item.unread ? "Oxunmamış" : "Yeni mesaj"} />}
              </button>
            ))}
            {!loading && !sidebarConversations.length && <p className={styles.noConversations}>Söhbət tapılmadı</p>}
          </div>
          <div className={styles.conversationCount}>Söhbətlərin sayı: {visibleConversations.length}{lastPage>1&&<div><button disabled={page<=1||loading} onClick={()=>setPage(value=>value-1)}>Əvvəlki</button><span>{page}/{lastPage}</span><button disabled={page>=lastPage||loading} onClick={()=>setPage(value=>value+1)}>Növbəti</button></div>}</div>
        </aside>

        <section className={styles.chatPanel} aria-label={selectedConversation ? `Söhbət: ${selectedConversation.title}` : "Söhbət pəncərəsi"}>
          {selectedConversation ? (
            <>
              <header className={styles.chatHeader}>
                <button type="button" className={styles.backButton} disabled={sending} onClick={() => { setSelectedId(null); setProductId(null); }} aria-label="Söhbət siyahısına qayıt"><ArrowLeft size={21} /></button>
                <img src={selectedConversation.image} className={styles.personAvatar} alt="" />
                <strong>{selectedConversation.person}<small style={{display:"block"}}>{selectedConversation.lastSeen}</small></strong>
                {!productId && <div className={styles.menuWrap}>
                  <button type="button" className={styles.moreButton} disabled={sending} aria-label="Söhbət seçimləri" aria-expanded={menuOpen} onClick={() => setMenuOpen((value) => !value)}><MoreVertical size={24} /></button>
                  {menuOpen && <div className={styles.chatMenu}><a href={selectedConversation.listingHref}>Elana bax</a><button type="button" disabled={busy} onClick={()=>void action("star")}>{selectedConversation.favorite?"Ulduzu sil":"Ulduzla"}</button><button type="button" disabled={busy} onClick={()=>void action("ignore")}>{selectedConversation.blockedByMe?"Blokdan çıxar":"Blokla (spam)"}</button>{selectedConversation.canDelete&&<button type="button" disabled={busy} onClick={deleteConversation}>Söhbəti sil</button>}</div>}
                </div>}
              </header>

              {selectedConversation.listingTitle && (
                <a href={selectedConversation.listingHref} className={styles.listingCard}>
                  <img src={selectedConversation.listingImage} alt="" />
                  <span className={styles.listingInfo}>
                    {selectedConversation.listingPrice && <strong>{selectedConversation.listingPrice}</strong>}
                    <b>{selectedConversation.listingTitle}</b>
                  </span>
                  <span className={styles.listingLink}>Elana bax <ChevronDown size={18} /></span>
                </a>
              )}

              <div className={styles.chatMessages} ref={messagesContainer}>{chatLoading&&<LoadingSpinner label="Mesajlar yüklənir"/>}{messagePage<messageLastPage&&<button type="button" disabled={chatLoading} onClick={()=>void olderMessages()}>Əvvəlki mesajları göstər</button>}
                {selectedConversation.messages.map((item, index) => {
                  const receipt = visibleMessageReceipt(item, replyId);
                  return (
                  <div key={item.id} className={styles.messageGroup}>
                    {index === 0 && <time className={styles.dayLabel}>{item.time}</time>}
                    <div className={item.mine ? styles.outgoingRow : styles.incomingRow}>
                      {!item.mine && <img src={defaultAvatar} alt="" className={styles.messageAvatar} />}
                      <div className={item.mine ? styles.outgoingBubble : styles.incomingBubble}>
                        {item.content?.kind === "voice" && <AudioPreview src={item.content.src} duration={item.content.duration}/>}
                        {item.content?.kind === "image" && (
                          <a className={styles.messageImage} href={item.content.src} target="_blank" rel="noopener noreferrer" aria-label="Şəkli yeni pəncərədə aç">
                            <img src={item.content.src} alt="Mesaj şəkli" loading="lazy"/>
                          </a>
                        )}
                        {item.text && <span>{item.text}</span>}
                        <small>
                          {item.time}
                          {item.mine && (
                            <span className={styles.receipt} data-status={receipt} role="img" aria-label={receiptLabels[receipt]} title={receiptLabels[receipt]}>
                              {receipt === "sent" ? <Check size={15} aria-hidden="true"/> : <CheckCheck size={15} aria-hidden="true"/>}
                            </span>
                          )}
                        </small>
                      </div>
                    </div>
                  </div>
                  );
                })}
              </div>

              {selectedConversation.blocked&&<p role="status">Bu söhbətdə mesajlaşma bloklanıb.</p>}<MessageComposer key={initialProductId && selectedConversation.productId === initialProductId && (productId || selectedConversation.isMine) ? `product-${initialProductId}` : selectedConversation.id} value={messageText} onChange={setMessageText} onSend={sendMessage} sending={sending} disabled={(!productId && chatLoading)||busy||selectedConversation.blocked||selectedConversation.trashed}/>

            </>
          ) : (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}><MessageCircle size={73} fill="currentColor" /><MessageCircle size={73} fill="currentColor" /></div>
              <h2>Mesajlar</h2>
              <p>Söhbətə başlamaq üçün soldan bir<br className={styles.desktopBreak} /> yazışma seçin.</p>
            </div>
          )}
        </section>
      </div>

      {filterOpen && (
        <div className={styles.filterBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) setFilterOpen(false); }}>
          <aside className={styles.filterDrawer} role="dialog" aria-modal="true" aria-label="Mesaj filtri">
            <header className={styles.filterHeader}>
              <h2>Filtr</h2>
              <div><button type="button" className={styles.resetButton} onClick={() => setDraftFilters(defaultFilters)}>Sıfırla</button><button type="button" className={styles.closeFilter} onClick={() => setFilterOpen(false)} aria-label="Filtri bağla"><X size={22} /></button></div>
            </header>

            <section className={styles.filterGroup}>
              <h3>Növ</h3>
              <div className={styles.choiceGrid}>
                {([["all","Hamısı"],["ad","Elanlar"],["business","Bizneslər"]] as const).map(([value,label]) => (
                  <label key={value} className={draftFilters.type === value ? styles.choiceSelected : ""}>
                    <input type="radio" name="message-type" checked={draftFilters.type === value} onChange={() => setDraftFilters((current) => ({ ...current, type: value }))} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </section>

            <section className={styles.filterGroup}>
              <h3>Status</h3>
              <div className={styles.choiceGrid}>
                <label className={draftFilters.unread ? styles.choiceSelected : ""}>
                  <input type="checkbox" checked={draftFilters.unread} onChange={(event) => setDraftFilters((current) => ({ ...current, unread: event.target.checked }))} />
                  <span>Oxunmamış</span>
                </label>
                <label className={draftFilters.favorite ? styles.choiceSelected : ""}>
                  <input type="checkbox" checked={draftFilters.favorite} onChange={(event) => setDraftFilters((current) => ({ ...current, favorite: event.target.checked }))} />
                  <Heart size={17} />
                  <span>Seçilmişlər</span>
                </label>
              </div>
            </section>

            <section className={styles.filterGroup}>
              <h3>Sıralama</h3>
              <div className={styles.choiceGrid}>
                {([["newest","Ən yeni"],["oldest","Ən köhnə"]] as const).map(([value,label]) => (
                  <label key={value} className={draftFilters.sort === value ? styles.choiceSelected : ""}>
                    <input type="radio" name="message-sort" checked={draftFilters.sort === value} onChange={() => setDraftFilters((current) => ({ ...current, sort: value }))} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </section>

            <button type="button" className={styles.showResults} onClick={applyFilter}>Nəticələri göstər</button>
          </aside>
        </div>
      )}
    </section>
  );
}
