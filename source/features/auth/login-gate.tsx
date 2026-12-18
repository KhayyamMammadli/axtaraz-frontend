"use client";

import { useEffect } from "react";
import { closeLoginModal, openLoginModal } from "./login-modal-store";

/** Rendered by a page that needs a signed in customer: opens the login modal over the (empty) page; a successful login refreshes the page */
export function LoginGate({ next }: { next?: string }) {
  useEffect(() => {
    openLoginModal({ next: next ?? (window.location.pathname.startsWith("/account/") ? window.location.pathname + window.location.search : undefined), home: true });
    return () => closeLoginModal();
  }, [next]);
  return <div style={{ minHeight: "60vh" }} aria-hidden="true"/>;
}
