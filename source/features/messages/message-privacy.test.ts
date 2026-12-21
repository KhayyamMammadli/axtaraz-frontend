import test from "node:test";
import assert from "node:assert/strict";
import { endAccountScope } from "../auth/account-scope";
import { connectMessageSocket, socketUrl } from "../realtime/message-socket";
import { draftConversation, messageRequest } from "./message-draft";

const user = { kind: "User", id: 0 } as const;
const chat = { kind: "ChatMeta", id: 9 } as const;
const data = { url: "wss://message-server.axtar.az:8443/chat?old=1", user_id: 5, token: "local fixture" };

test("socket credentials are limited to the signed-in account, channel and trusted WSS destinations", t => {
  const previous = process.env.NEXT_PUBLIC_MESSAGE_SOCKET_ORIGINS;
  process.env.NEXT_PUBLIC_MESSAGE_SOCKET_ORIGINS = "wss://socket.example.test:9000";
  t.after(() => {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_MESSAGE_SOCKET_ORIGINS;
    else process.env.NEXT_PUBLIC_MESSAGE_SOCKET_ORIGINS = previous;
  });
  const url = socketUrl(data, 5, chat)!;
  assert.equal(url.pathname, "/chat");
  assert.equal(url.port, "8443");
  assert.deepEqual(Object.fromEntries(url.searchParams), {
    userId: "5", channel: "ChatMeta", channelId: "9", token: data.token,
  });
  assert.equal(socketUrl({ ...data, url: "wss://socket.example.test:9000/path" }, 5, user)?.searchParams.get("channel"), "User");
  // The production api answers ws://message-server.axtar.az: always opened over wss
  assert.equal(socketUrl({ ...data, url: "ws://message-server.axtar.az" }, 5, user)?.protocol, "wss:");
  for (const bad of [
    "wss://message-server.axtar.az.example.test", "ws://localhost:7024", "wss://user@message-server.axtar.az",
    "wss://socket.example.test:9001", "https://message-server.axtar.az", "wss://message-server.axtar.az/#fragment",
  ]) assert.equal(socketUrl({ ...data, url: bad }, 5, user), undefined);
  assert.equal(socketUrl(data, 6, user), undefined);
  assert.equal(socketUrl({ ...data, token: "" }, 5, user), undefined);
  assert.equal(socketUrl(data, 5, { kind: "ChatMeta", id: -1 }), undefined);
});

test("a closed or replaced account cannot receive queued socket events or finish a pending handshake", async t => {
  const sockets: FakeSocket[] = [];
  class FakeSocket {
    closed = false;
    onmessage?: (event: { data: string }) => void;
    constructor() { sockets.push(this); }
    close() { this.closed = true; }
    receive(id: number) { this.onmessage?.({ data: JSON.stringify({ action: "writing", meta_id: id }) }); }
  }
  const original = globalThis.WebSocket;
  const windowDescriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
  Object.defineProperty(globalThis, "window", { value: new EventTarget(), configurable: true });
  globalThis.WebSocket = FakeSocket as unknown as typeof WebSocket;
  t.after(() => {
    endAccountScope();
    globalThis.WebSocket = original;
    if (windowDescriptor) Object.defineProperty(globalThis, "window", windowDescriptor);
    else Reflect.deleteProperty(globalThis, "window");
  });
  t.mock.method(globalThis, "fetch", async () => Response.json({ data }));
  let deliveries = 0;
  const options = { userId: 5, channel: chat, onEvent: () => { deliveries++; } };
  connectMessageSocket(options);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(sockets.length, 1);
  sockets[0].receive(8);
  sockets[0].receive(9);
  assert.equal(deliveries, 1);
  connectMessageSocket(options);
  endAccountScope();
  sockets[0].receive(9);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(deliveries, 1);
  assert.equal(sockets.length, 1);
  assert.equal(sockets[0].closed, true);
});

test("draft conversion preserves product, business, attachment and existing thread contracts", () => {
  assert.equal(draftConversation(null), null);
  const draft = draftConversation(13, {
    business: true, ownerId: 8, price: "10 ₼", title: "Sınaq", image: "", slug: "a/b",
  })!;
  assert.deepEqual([draft.id, draft.productId, draft.ownershipId, draft.listingHref, draft.type],
    [-13, 13, 8, "/ad/a%2Fb", "business"]);
  assert.deepEqual(JSON.parse(String(messageRequest("meta_id", 5, "Hello").body)), { meta_id: 5, text: "Hello" });
  const file = new File(["x"], "a.png");
  const single = messageRequest("product_id", 13, "", { kind: "image", file }).body as FormData;
  assert.equal(single.get("product_id"), "13");
  assert.equal(single.has("meta_id"), false);
  assert.equal(single.has("text"), false);
  assert.equal(single.has("image"), true);
  const multi = messageRequest("meta_id", 5, "Photo", { kind: "image", file, files: [file, file] }).body as FormData;
  assert.equal(multi.getAll("images[]").length, 2);
  assert.equal(multi.get("text"), "Photo");
  assert.equal(multi.has("image"), false);
  const voice = messageRequest("meta_id", 5, "", { kind: "voice", file }).body as FormData;
  assert.equal(voice.has("voice"), true);
});
