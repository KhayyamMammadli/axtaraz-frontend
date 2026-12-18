type ContactEvent = "phone_reveal" | "call_click";

// Counts are per tab. A tel: click is not proof that the call was connected.
export function recordListingContact(id: string, action: ContactEvent) {
  if (!/^[1-9]\d*$/.test(id)) return;
  const key = `axtar.listing.${id}.${action}`;
  try {
    const value = Number(sessionStorage.getItem(key));
    sessionStorage.setItem(key, String(Number.isSafeInteger(value) && value >= 0 ? value + 1 : 1));
  } catch { /* Calling must work even when storage is blocked. */ }
  window.dispatchEvent(new CustomEvent("axtar:listing-contact", { detail: { id, action } }));
}
