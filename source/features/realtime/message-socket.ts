import { accountSignal } from "@/features/auth/account-scope";
import { messagesApi, MessageApiError } from "@/features/messages/api";

type Channel = { kind: "User"; id: 0 } | { kind: "ChatMeta"; id: number };
type SocketOptions = {
  userId: number;
  channel: Channel;
  onEvent: (event: { action: string; [key: string]: unknown }) => void;
  onStatus?: (connected: boolean) => void;
};

const localHost = (host: string) => host === "localhost" || host === "127.0.0.1" || host === "[::1]" || host.endsWith(".localhost");

/**
 * api.axtar.az answers WS_URL of its .env: production had `ws://message-server.axtar.az` and the local one
 * `ws://localhost:7024`, while this check accepted wss: only, so the socket was never opened. Now: message-server.axtar.az
 * always over wss: (an https page may not open ws:), and plain ws: only for a local socket on a local page.
 */
function trustedEndpoint(url: URL) {
  if (url.username || url.password || url.hash) return false;
  if (url.hostname === "message-server.axtar.az" && (url.protocol === "ws:" || url.protocol === "wss:")) {
    url.protocol = "wss:";
    return true;
  }
  if (url.protocol === "ws:" && localHost(url.hostname) && typeof window !== "undefined"
    && window.location.protocol === "http:" && localHost(window.location.hostname)) return true;
  if (url.protocol !== "wss:") return false;
  return (process.env.NEXT_PUBLIC_MESSAGE_SOCKET_ORIGINS ?? "").split(",").some(origin => {
    try { return new URL(origin.trim()).origin === url.origin; } catch { return false; }
  });
}

// The existing wire protocol requires query credentials. Never log the URL or a constructor error.
export function socketUrl(data: unknown, userId: number, channel: Channel) {
  if (!data || typeof data !== "object" || !Number.isSafeInteger(userId) || userId < 1) return;
  const input = data as Record<string, unknown>;
  if (typeof input.url !== "string" || typeof input.token !== "string" || !input.token.trim() ||
      (input.user_id !== userId && input.user_id !== String(userId))) return;
  if (channel.kind === "ChatMeta" && (!Number.isSafeInteger(channel.id) || channel.id < 1)) return;
  try {
    const url = new URL(input.url);
    if (!trustedEndpoint(url)) return;
    url.search = new URLSearchParams({
      userId: String(userId), token: input.token, channel: channel.kind, channelId: String(channel.id),
    }).toString();
    return url;
  } catch { return; }
}

export function connectMessageSocket({ userId, channel, onEvent, onStatus }: SocketOptions) {
  const account = accountSignal();
  const controller = new AbortController();
  const { signal } = controller;
  let current: WebSocket | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let ping: ReturnType<typeof setInterval> | undefined;
  let connecting = false;
  let attempts = 0;

  function send(data: Record<string, unknown>) {
    if (current?.readyState === WebSocket.OPEN) current.send(JSON.stringify(data));
  }

  function close() {
    if (signal.aborted) return;
    controller.abort();
    account.removeEventListener("abort", close);
    window.removeEventListener("online", online);
    clearTimeout(retry);
    clearInterval(ping);
    const socket = current;
    current = undefined;
    socket?.close();
    onStatus?.(false);
  }

  function schedule() {
    if (signal.aborted) return;
    clearTimeout(retry);
    const maxDelay = channel.kind === "User" ? 60000 : 30000;
    retry = setTimeout(connect, Math.min(maxDelay, 1000 * 2 ** attempts++));
  }

  async function connect() {
    if (signal.aborted || connecting || current) return;
    connecting = true;
    try {
      const result = await messagesApi("/ws", { signal });
      if (signal.aborted) return;
      const url = socketUrl(result.data, userId, channel);
      if (!url) return schedule();
      const socket = new WebSocket(url);
      current = socket;
      socket.onopen = () => {
        if (current !== socket) return;
        attempts = 0;
        onStatus?.(true);
        if (channel.kind === "User") ping = setInterval(() => send({ action: "ping" }), 30000);
      };
      socket.onmessage = event => {
        if (current !== socket || typeof event.data !== "string") return;
        try {
          const detail = JSON.parse(event.data);
          if (!detail || typeof detail.action !== "string") return;
          if (channel.kind === "ChatMeta" && detail.meta_id != null && Number(detail.meta_id) !== channel.id) return;
          onEvent(detail);
        } catch { /* Ignore plain-text greetings. */ }
      };
      socket.onclose = event => {
        if (current !== socket) return;
        current = undefined;
        clearInterval(ping);
        if ([1008, 4001, 4003, 4401, 4403].includes(event.code)) return close();
        onStatus?.(false);
        schedule();
      };
    } catch (error) {
      if (error instanceof MessageApiError && [401, 403].includes(error.status)) return close();
      schedule();
    } finally {
      connecting = false;
    }
  }

  function online() {
    if (current) return;
    attempts = 0;
    clearTimeout(retry);
    void connect();
  }

  account.addEventListener("abort", close, { once: true });
  window.addEventListener("online", online);
  void connect();
  return { send, close };
}
