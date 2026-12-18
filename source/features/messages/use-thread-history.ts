import { useCallback, useEffect, useLayoutEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from "react";
import { userSocketConnected } from "@/features/realtime/user-socket";
import { blockState, changedRecipient, listingUpdate, mergeHistory, socketReceipt, unreadTarget } from "./discussion";
import { readPage } from "./paged-results";
import { playMessageSound } from "./notification-sound";
import { useChatSocket, type ChatSocketEvent } from "./chat-socket";
import { MessageApiError, messagesApi, businessFields, mapConversation, mapMessage, safeImage, refreshUnread, type Conversation, type Message } from "./api";

type HistoryOptions = {
  customerId?: number;
  selectedId: number | null;
  selectedConversation: Conversation | null;
  activeRef: RefObject<number | null>;
  messageText: string;
  sendingLock: RefObject<boolean>;
  notify: (message: string, kind?: "error" | "success", retry?: boolean) => void;
  setConversations: Dispatch<SetStateAction<Conversation[]>>;
  setReload: Dispatch<SetStateAction<number>>;
};

export function useThreadHistory({ customerId, selectedId, selectedConversation, activeRef, messageText,
  sendingLock, notify, setConversations, setReload }: HistoryOptions) {
  const [gap, setGap] = useState<{ page: number; after: number }>();
  const [gapLoading,setGapLoading]=useState(false);
  const [messagePage,setMessagePage]=useState(1);
  const [messageLastPage,setMessageLastPage]=useState(1);
  const [chatLoading,setChatLoading]=useState(false);
  const [verifiedThread, setVerifiedThread] = useState<number>();
  const [threadFailed, setThreadFailed] = useState<number | null>(null);
  const [chatAttempt,setChatAttempt]=useState(0);
  const olderScroll=useRef<{ height: number; top: number } | null>(null);
  const [firstUnreadId,setFirstUnreadId]=useState<number>();
  const firstUnread = useRef<number | undefined>(undefined);
  const unreadPending = useRef(false);
  const olderLock = useRef(false);
  const [typingName, setTypingName] = useState<string | null>(null);
  const typingSentAt = useRef(0);
  const messagesContainer = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    activeRef.current = selectedId;
    setChatLoading(false);
    setVerifiedThread(undefined);
    olderLock.current=false;
    firstUnread.current=undefined;setFirstUnreadId(undefined);
    unreadPending.current=true;
    olderScroll.current=null;
    typingSentAt.current=0;
    setTypingName(null);
    setGap(undefined);setGapLoading(false);
    setMessagePage(1);
    setMessageLastPage(1);
  }, [selectedId, activeRef]);
  useEffect(()=>{
    if (!customerId || !selectedId) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    let latestId: number | undefined;
    let initialFailed = false;
    let running = false;
    let timer: ReturnType<typeof setTimeout>;

    async function sync(initial = false) {
      if (controller.signal.aborted || running || initialFailed) return;
      clearTimeout(timer);
      running = true;
      if (initial) { setChatLoading(true); setThreadFailed(null); }
      try {
        if (!initial && (document.hidden || sendingLock.current)) return;
        // A history request can mark the thread seen. Capture its unread cursor first.
        const head = initial ? await messagesApi(`/discussions/${selectedId}`, options) : null;
        if (controller.signal.aborted) return;
        if (initial && (!head?.data || typeof head.data !== "object" ||
          (head.data.id != null && Number(head.data.id) !== selectedId))) {
          throw new Error("Söhbət təsdiqlənmədi.");
        }
        const result = await messagesApi(`/discussions/${selectedId}/messages?page=1`, options);
        if (controller.signal.aborted) return;
        if (!Array.isArray(result.data?.data)) throw new Error("Mesaj cavabı düzgün deyil.");

        let messages: Message[] = result.data.data.map(mapMessage).reverse();
        const pages = Number(result.data.meta?.last_page ?? result.data.last_page) || 1;
        if (initial) {
          const target = unreadTarget(head?.data, pages) ?? unreadTarget(result.data.meta, pages) ?? unreadTarget(result.data, pages);
          setGap(undefined);
          setMessagePage(1);
          if (target && target.page > 1 && !messages.some(row => row.id === target.id)) {
            try {
              const older = await messagesApi(`/discussions/${selectedId}/messages?page=${target.page}`, options);
              if (controller.signal.aborted) return;
              const prior = readPage(older.data, mapMessage).rows;
              if (prior.some(row => row.id === target.id && !row.mine)) {
                const after = Math.max(...prior.map(row => row.id));
                messages = mergeHistory(prior, messages);
                setMessagePage(target.page);
                setGap(target.page > 2 ? { page: target.page - 1, after } : undefined);
              }
            } catch {
              if (controller.signal.aborted) return;
              notify("İlk oxunmamış mesaj yüklənmədi.", "error", true);
            }
          }
          const marker = (target && messages.find(item => item.id === target.id && !item.mine))
            ?? messages.find(item => item.unread && !item.mine);
          firstUnread.current = marker?.id;setFirstUnreadId(marker?.id);
          setVerifiedThread(selectedId!);
          unreadPending.current = true;
        }
        const lastId = latestId;
        const incoming = lastId !== undefined && messages.some(message => !message.mine && message.id > lastId);
        latestId = messages.reduce((id, message) => Number.isSafeInteger(message.id) ? Math.max(id, message.id) : id, lastId ?? 0);
        const detail = head?.data;
        const product = detail?.product || {};
        const opponent = detail?.opponent || {};
        setConversations(current => {
          const previous = current.find(item => item.id === selectedId) || mapConversation({ id: selectedId });
          const history = initial ? [] : previous.messages;
          const context = listingUpdate(previous, product);
          const header = detail ? {
            productId: Number(product.product_id ?? product.id) || previous.productId,
            title: product.title || previous.title,
            listingTitle: product.title || previous.listingTitle,
            ...context,
            inactive: context.inactive || changedRecipient(previous, product),
            listingImage: product.image ? safeImage(product.image) : previous.listingImage,
            listingHref: product.id_slug ? `/ad/${encodeURIComponent(product.id_slug)}` : previous.listingHref,
            image: safeImage(opponent.logo),
            person: [opponent.name, opponent.last_name].filter(Boolean).join(" ") || previous.person,
            lastSeen: detail.opponent_last_seen,
            ...blockState(detail),
            // A discussion written from a business page shows the business instead of the ad
            ...(detail.business ? { ...businessFields(detail.business), type: "business" as const } : {}),
          } : {};
          const updated = { ...previous, ...header, unread: false, recentIncoming: false, messages: mergeHistory(history, messages) };
          return current.some(item => item.id === selectedId)
            ? current.map(item => item.id === selectedId ? updated : item)
            : [...current, updated];
        });
        setMessageLastPage(pages);
        if (incoming) {
          playMessageSound();
          setReload(value => value + 1);
        }
        if (initial || incoming) refreshUnread();
      } catch (error) {
        const denied = error instanceof MessageApiError && [401, 403, 404].includes(error.status);
        if ((initial || denied) && !controller.signal.aborted) {
          if (denied) setConversations(current => current.filter(item => item.id !== selectedId));
          initialFailed = true;
          setThreadFailed(selectedId);
          setVerifiedThread(undefined);
          notify(error instanceof Error ? error.message : "Mesajlar yüklənmədi.", "error", true);
        }
      } finally {
        running = false;
        if (!controller.signal.aborted) {
          if (initial) setChatLoading(false);
          // With the user socket connected new messages arrive as events; the poll is only a slow fallback
          if (!initialFailed && !document.hidden) timer = setTimeout(() => void sync(), userSocketConnected() ? 10000 : 2000);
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
  }, [customerId, selectedId, chatAttempt, notify, sendingLock, setConversations, setReload]);

  // Chat websocket (message-server.axtar.az): "{first_name} yazır..." and instant new messages
  const typingTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const onSocketEvent = useCallback((event: ChatSocketEvent) => {
    if (event.action === "writing") {
      const name = typeof event.first_name === "string" && event.first_name.trim() ? event.first_name.trim() : "İstifadəçi";
      setTypingName(name);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTypingName(null), 1500);
    } else if (event.action === "read" || event.action === "seen") {
      const threadId = activeRef.current;
      if (threadId && Number(event.meta_id) === threadId) {
        setConversations(rows => rows.map(row => row.id === threadId
          ? { ...row, messages: socketReceipt(threadId, event, row.messages) } : row));
      }
      if (event.meta_id === undefined || Number(event.meta_id) === threadId) window.dispatchEvent(new Event("incoming-message"));
    } else if (event.action === "message") {
      clearTimeout(typingTimer.current);
      setTypingName(null);
      window.dispatchEvent(new Event("incoming-message"));
    }
  }, [activeRef, setConversations]);
  useEffect(() => () => clearTimeout(typingTimer.current), [selectedId]);
  const sendSocket = useChatSocket(customerId, verifiedThread === selectedId && !selectedConversation?.blocked
    ? selectedId : null, onSocketEvent);

  // Tells the other side while the customer types (legacy action WritingUser, at most every 500ms)
  useEffect(() => {
    if (!messageText.trim()) return;
    const now = Date.now();
    if (now - typingSentAt.current < 500) return;
    typingSentAt.current = now;
    sendSocket({ action: "WritingUser" });
  }, [messageText, sendSocket]);

  async function loadGap() {
    if (!gap || gapLoading || !selectedId) return;
    setGapLoading(true);
    try {
      const result = await messagesApi(`/discussions/${selectedId}/messages?page=${gap.page}`);
      if (activeRef.current !== selectedId) return;
      const rows = readPage(result.data, mapMessage).rows;
      setConversations(current => current.map(item => item.id === selectedId
        ? { ...item, messages: mergeHistory(item.messages, rows) } : item));
      setGap(gap.page > 2 ? { page: gap.page - 1, after: Math.max(gap.after, ...rows.map(row => row.id)) } : undefined);
    } catch (error) {
      if (activeRef.current === selectedId) notify(error instanceof Error ? error.message : "Mesajlar yüklənmədi.");
    } finally {
      if (activeRef.current === selectedId) setGapLoading(false);
    }
  }

  async function olderMessages() {
    if (!selectedId || chatLoading || olderLock.current || messagePage >= messageLastPage) return;
    olderLock.current = true;
    const id = selectedId;
    const next = messagePage + 1;
    setChatLoading(true);
    try {
      const result = await messagesApi(`/discussions/${id}/messages?page=${next}`);
      if (activeRef.current !== id) return;
      const added: Message[] = result.data.data.map(mapMessage).reverse();
      const container = messagesContainer.current;
      if (container) olderScroll.current = { height: container.scrollHeight, top: container.scrollTop };
      setConversations(current => current.map(item => item.id === id
        ? { ...item, messages: mergeHistory(added, item.messages) } : item));
      setMessagePage(next);
    } catch (error) {
      if (activeRef.current === id) notify(error instanceof Error ? error.message : "Mesajlar yüklənmədi.");
    } finally {
      if (activeRef.current === id) {
        olderLock.current = false;
        setChatLoading(false);
      }
    }
  }

  useLayoutEffect(() => {
    const container = messagesContainer.current;
    if (!container) return;
    const previous = olderScroll.current;
    if (previous) {
      olderScroll.current = null;
      container.scrollTop = previous.top + container.scrollHeight - previous.height;
      return;
    }
    if (unreadPending.current && selectedConversation?.messages.length && !chatLoading) {
      unreadPending.current=false;
      const marker = firstUnread.current && container.querySelector<HTMLElement>(`[data-message="${firstUnread.current}"]`);
      if (marker) { marker.scrollIntoView({block:"center"}); return; }
      container.scrollTop=container.scrollHeight;
      return;
    }
    if (!chatLoading && container.scrollHeight-container.clientHeight-container.scrollTop < 180)
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  }, [selectedId, messagePage, selectedConversation?.messages.length, typingName, chatLoading]);

  return {
    chatLoading, verifiedThread, setVerifiedThread, threadFailed, setThreadFailed, setChatAttempt,
    messagesContainer, unreadPending, olderMessages, messagePage, messageLastPage, firstUnreadId,
    gap, gapLoading, loadGap, typingName,
  };
}
