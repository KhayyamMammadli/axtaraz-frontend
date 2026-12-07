"use client";

import { useSyncExternalStore, type MouseEvent } from "react";

/** State of the app-wide login modal. `next` is where to go after signing in, `home` sends a dismissed (closed without login) gated page back to the home page */
type LoginModalState = { open: boolean; next: string | null; home: boolean };
const closed: LoginModalState = { open: false, next: null, home: false };
let state = closed;
const listeners = new Set<() => void>();

function set(value: LoginModalState) { state = value; listeners.forEach(listener => listener()); }

export function openLoginModal(options: { next?: string | null; home?: boolean } = {}) {
  if (state.open) return;
  set({ open: true, next: options.next ?? null, home: options.home ?? false });
}

export function closeLoginModal() { if (state.open) set(closed); }

export function useLoginModal() {
  return useSyncExternalStore(
    listener => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    () => state,
    () => closed,
  );
}

/** onClick for a `<Link href="/login">`: opens the modal instead of navigating (modified clicks keep opening the page) */
export function loginLinkClick(event: MouseEvent<HTMLElement>, options?: { next?: string | null }) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openLoginModal(options);
}
