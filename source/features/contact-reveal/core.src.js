/*
 * "Nömrəni göstər": the crypto client. THIS FILE IS NOT IMPORTED: scripts/build-contact-core.mjs puts the salt into it,
 * obfuscates it and writes core.generated.js (run by `npm run dev` / `npm run build`). Protocol: api.axtar.az
 * Modules/ContactReveal/Services/ContactSessions.php.
 *
 *  session: k = base64(K xor sha256(salt | sid))     -> K
 *  click:   sig = base64(hmac_sha256(K, "sid.type.id.ts.nonce"))
 *  answer:  AES-256-GCM(K, iv, aad = sid) of { phones, next } -> numbers; K = next (every key works once)
 *
 * The key is never kept as it is: in memory it is xor-ed with a random pad that changes on every store.
 */
const SALT = "__CONTACT_REVEAL_SALT__";
const enc = new TextEncoder();
const dec = new TextDecoder();

function fromB64(text) {
  const raw = atob(text);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

function toB64(bytes) {
  let raw = "";
  for (let i = 0; i < bytes.length; i++) raw += String.fromCharCode(bytes[i]);
  return btoa(raw);
}

function xor(a, b) {
  const out = new Uint8Array(a.length);
  for (let i = 0; i < a.length; i++) out[i] = a[i] ^ b[i % b.length];
  return out;
}

function nonce() {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return toB64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function createContactCore(send) {
  let sid = "";
  let vault = null;
  let opening = null;

  function keep(key) {
    const pad = crypto.getRandomValues(new Uint8Array(key.length));
    vault = { pad, data: xor(key, pad) };
  }

  function key() {
    return vault ? xor(vault.data, vault.pad) : null;
  }

  async function open() {
    const answer = await send("session", {});
    const data = answer.body && answer.body.data;
    if (answer.status !== 200 || !data || typeof data.sid !== "string" || typeof data.k !== "string") throw new Error("session");
    const mask = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(SALT + "|" + data.sid)));
    sid = data.sid;
    keep(xor(fromB64(data.k), mask));
  }

  function ensure(fresh) {
    if (!fresh && vault && sid) return Promise.resolve();
    if (!opening) opening = open().finally(() => { opening = null; });
    return opening;
  }

  async function sign(type, id) {
    const ts = Date.now();
    const once = nonce();
    const hmac = await crypto.subtle.importKey("raw", key(), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sig = new Uint8Array(await crypto.subtle.sign("HMAC", hmac, enc.encode(sid + "." + type + "." + id + "." + ts + "." + once)));
    return { sid, type, id, ts, nonce: once, sig: toB64(sig) };
  }

  async function unseal(sealed, current, sessionId) {
    const aes = await crypto.subtle.importKey("raw", current, { name: "AES-GCM" }, false, ["decrypt"]);
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: fromB64(sealed.iv), additionalData: enc.encode(sessionId), tagLength: 128 },
      aes, fromB64(sealed.data),
    );
    return JSON.parse(dec.decode(plain));
  }

  /** -> { status: "ok", phones, socials, whatsapp } | { status: "captcha", siteKey, message } | { status: "missing" | "error", message } */
  async function reveal(type, id, captcha) {
    for (let attempt = 0; attempt < 2; attempt++) {
      await ensure(attempt > 0);
      const current = key();
      const sessionId = sid;
      const body = await sign(type, id);
      if (captcha) body.captcha = captcha;
      const answer = await send("reveal", body);
      const data = answer.body || {};
      if (answer.status === 401 && data.code === "session") { vault = null; continue; }
      if (answer.status === 428) return { status: "captcha", siteKey: data.site_key, message: data.message };
      if (answer.status === 404) return { status: "missing", message: data.message };
      if (answer.status !== 200 || !data.sealed) return { status: "error", message: data.message };
      const payload = await unseal(data.sealed, current, sessionId);
      keep(fromB64(payload.next));
      return { status: "ok", phones: payload.phones || [], socials: payload.socials || {}, whatsapp: payload.whatsapp || null };
    }
    return { status: "error" };
  }

  /** The phone of an ad was opened ("view") or called ("call"), signed like a click; the key stays. -> sent */
  async function count(event, id) {
    for (let attempt = 0; attempt < 2; attempt++) {
      await ensure(attempt > 0);
      const answer = await send("event", await sign(event, id));
      if (answer.status !== 401) return answer.status === 200;
      vault = null;
    }
    return false;
  }

  return { reveal, count };
}
