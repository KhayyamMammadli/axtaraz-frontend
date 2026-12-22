"use client";

import { useSyncExternalStore, type MouseEvent } from "react";

export type LoginModalView = "login" | "register";
/** State of the app-wide login modal. `view` is the form it shows, `next` is where to go after signing in, `home` sends a dismissed (closed without login) gated page back to the home page */
type LoginModalState = { open: boolean; view: LoginModalView; next: string | null; home: boolean };
const closed: LoginModalState = { open: false, view: "login", next: null, home: false };
let state = closed;
const listeners = new Set<() => void>();

function set(value: LoginModalState) { state = value; listeners.forEach(listener => listener()); }

export function openLoginModal(options: { view?: LoginModalView; next?: string | null; home?: boolean } = {}) {
  if (state.open) return;
  set({ open: true, view: options.view ?? "login", next: options.next ?? null, home: options.home ?? false });
}

export function closeLoginModal() { if (state.open) set(closed); }

/** Swaps the form inside the open modal, keeping where to go after signing in */
export function showLoginModalView(view: LoginModalView) { if (state.open) set({ ...state, view }); }

export function useLoginModal() {
  return useSyncExternalStore(
    listener => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    () => state,
    () => closed,
  );
}

function plainClick(event: MouseEvent<HTMLElement>) {
  return !(event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
}

/** onClick for the links between the two forms: swaps the open modal, or opens it over the page the form is on */
export function loginViewClick(event: MouseEvent<HTMLElement>, view: LoginModalView, next?: string | null) {
  if (!plainClick(event)) return;
  event.preventDefault();
  if (state.open) showLoginModalView(view);
  else openLoginModal({ view, next });
}

/** onClick for a `<Link href="/login">`: opens the modal instead of navigating (modified clicks keep opening the page) */
export function loginLinkClick(event: MouseEvent<HTMLElement>, options?: { next?: string | null }) {
  if (!plainClick(event)) return;
  event.preventDefault();
  openLoginModal(options);
}
