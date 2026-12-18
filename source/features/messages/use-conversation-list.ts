import { useCallback, useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from "react";
import { userSocketConnected, useUserSocketEvent, type UserSocketDetail } from "@/features/realtime/user-socket";
import { messagesApi, mapConversation, type Conversation } from "./api";
import { changedRecipient, matchesRecipient } from "./discussion";
import { loadFilteredPages, readPage } from "./paged-results";
import type { ConversationFilter } from "./conversation-filters";

type InboxOptions = {
  customerId?: number;
  draftProductId: number | null;
  ownerId?: number;
  activeRef: RefObject<number | null>;
  sendingLock: RefObject<boolean>;
  page: number;
  setPage: Dispatch<SetStateAction<number>>;
  filters: ConversationFilter;
  notify: (message: string, kind?: "error" | "success", retry?: boolean) => void;
};

export function useConversationList({ customerId, draftProductId, ownerId, activeRef, sendingLock,
  page, setPage, filters, notify }: InboxOptions) {
  const { tab: activeTab, scope, search } = filters;
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [listIds, setListIds] = useState<Set<number>>(new Set());
  const [loading,setLoading]=useState(false);
  const [lastPage,setLastPage]=useState(1);
  const [inboxPages,setInboxPages]=useState(1);
  const [listTotal,setListTotal]=useState<number>();
  const [listComplete,setListComplete]=useState(false);
  const [pageRange,setPageRange]=useState("");
  const [reload,setReload]=useState(0);
  const loadedListQuery = useRef("");

  useEffect(() => {
    if (!customerId || !draftProductId || inboxPages <= 1) return;
    const controller = new AbortController();
    async function findDiscussion() {
      for (let pageNumber = 2; pageNumber <= inboxPages && !controller.signal.aborted; pageNumber++) {
        const result = await messagesApi(`/discussions?page=${pageNumber}`, { signal: controller.signal });
        if (controller.signal.aborted || !Array.isArray(result.data?.data)) return;
        const match = result.data.data.map(mapConversation).find((item: Conversation) =>
          matchesRecipient(item, customerId!, draftProductId!, ownerId));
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
  }, [customerId, draftProductId, inboxPages, ownerId]);

  const scoped = scope !== "all" && !!search.trim();
  const localFilter = activeTab !== "all" || scoped || filters.type !== "all" || filters.unread;
  const collect = localFilter || filters.sort === "oldest";
  const serverSearch = scoped ? "" : search.trim();
  useEffect(()=>{
    if(!customerId)return;
    const controller=new AbortController();
    // A server text search may omit a name-only match. Filter complete small inboxes locally.
    const params=new URLSearchParams({q:serverSearch,page:String(page)});
    if(filters.favorite)params.set("type","starred");
    const query = params.toString() + (collect ? "#" + filters.sort : "");
    const load = async (n: number) => {
      const next = new URLSearchParams(params);
      next.set("page", String(n));
      const payload = await messagesApi(`/discussions?${next}`, { signal: controller.signal });
      const result = readPage(Array.isArray(payload.data) ? payload : payload.data, mapConversation);
      if (draftProductId && !controller.signal.aborted && !serverSearch && !filters.favorite) setInboxPages(result.lastPage);
      return result;
    };
    if (loadedListQuery.current !== query) setLoading(true);
    const timer=setTimeout(()=>{
      void loadFilteredPages(load,page,collect,controller.signal,filters.sort === "oldest").then(result=>{
        if(controller.signal.aborted)return;
        loadedListQuery.current = query;
        const items = result.rows;
        setListTotal(result.total);
        setListComplete(result.complete);
        setPageRange(result.range);
        setListIds(new Set(items.map(item=>item.id)));
        setConversations(current=>{
          const selected=current.find(item=>item.id===activeRef.current);
          const next=items.map((item:Conversation)=>{
            const old=current.find(value=>value.id===item.id);
            if (old && item.id === activeRef.current) {
              const changed = item.listingPrice && item.listingPrice !== old.listingPrice;
              const mismatch = changedRecipient(old, { id: item.productId, ownership_id: item.ownershipId });
              return { ...item, ...old,
                listingPrice: item.listingPrice || old.listingPrice,
                previousPrice: changed ? item.previousPrice : item.previousPrice ?? old.previousPrice,
                priceChangedAt: changed ? item.priceChangedAt : item.priceChangedAt ?? old.priceChangedAt,
                inactive: mismatch || item.inactive || old.inactive, trashed: item.trashed || old.trashed, activityAt: item.activityAt, favorite: item.favorite, preview: item.preview, date: item.date,
                lastMessageId: item.lastMessageId, lastMessageMine: item.lastMessageMine, canDelete: item.canDelete,
                unread: item.unread && old.unread, recentIncoming: false };
            }
            const arrived = old?.lastMessageId !== undefined && item.lastMessageId !== undefined &&
              item.lastMessageId > old.lastMessageId && item.lastMessageMine === false;
            return { ...item, recentIncoming: arrived || Boolean(old?.recentIncoming), messages: old?.messages || [] };
          });
          return selected && !next.some((item:Conversation)=>item.id===selected.id) ? [...next,selected] : next;
        });
        setLastPage(result.lastPage);
        if (page > result.lastPage) setPage(result.lastPage);
      }).catch(error=>{if(!controller.signal.aborted)notify(error.message, "error", true);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    },300);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[customerId,serverSearch,page,filters.favorite,filters.sort,reload,notify,collect,draftProductId,activeRef,setPage]);

  useEffect(() => {
    if (!customerId) return;
    const reloadList = () => {
      if (!document.hidden && !sendingLock.current) setReload(value => value + 1);
    };
    // Every 12 s without the user socket, every 60 s with it (the socket events reload the list at once)
    let ticks = 0;
    const timer = setInterval(() => {
      if (userSocketConnected() && ++ticks % 5) return;
      reloadList();
    }, 12000);
    window.addEventListener("incoming-message", reloadList);
    window.addEventListener("focus", reloadList);
    document.addEventListener("visibilitychange", reloadList);
    return () => {
      clearInterval(timer);
      window.removeEventListener("incoming-message", reloadList);
      window.removeEventListener("focus", reloadList);
      document.removeEventListener("visibilitychange", reloadList);
    };
  }, [customerId, sendingLock]);

  // A moderator removed a message: the open chat shows the placeholder at once, the list reloads its preview
  useUserSocketEvent("message-deleted", useCallback((detail: UserSocketDetail) => {
    const metaId = Number(detail.meta_id), messageId = Number(detail.message_id);
    setConversations(current => current.map(item => item.id === metaId
      ? { ...item, messages: item.messages.map(message => message.id === messageId ? { ...message, text: "", content: undefined, deleted: true } : message) }
      : item));
    setReload(value => value + 1);
  }, []));

  return {
    conversations, setConversations, listIds, setListIds, loading, lastPage, listTotal, listComplete,
    pageRange, localFilter, collect, setReload,
  };
}
