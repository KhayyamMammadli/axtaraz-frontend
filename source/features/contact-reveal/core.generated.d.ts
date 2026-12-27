// Types of core.generated.js, which scripts/build-contact-core.mjs writes from core.src.js (obfuscated, not committed)
export type ContactPhone = { number: string; display: string; label: string };
/** What "göstər" opens: an ad has only phones; a business also its social accounts and WhatsApp */
export type RevealedContacts = { phones: ContactPhone[]; socials: Record<string, string>; whatsapp: string | null };
export type RevealAnswer =
  | ({ status: "ok" } & RevealedContacts)
  | { status: "captcha"; siteKey: string; message?: string }
  | { status: "missing" | "error"; message?: string };
export type ContactSend = (action: "session" | "reveal" | "event", body: object) => Promise<{ status: number; body: any }>;
export function createContactCore(send: ContactSend): {
  reveal(type: "product" | "ownership", id: number, captcha?: string): Promise<RevealAnswer>;
  count(event: "view" | "call", id: number): Promise<boolean>;
};
