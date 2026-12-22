"use client";

import { useEffect } from "react";
import { closeLoginModal, openLoginModal, type LoginModalView } from "./login-modal-store";

/** Rendered by a page that needs a signed in customer: opens the login modal over the (empty) page; a successful login refreshes the page. `/register` and `/forgot-password` open it on their own form */
export function LoginGate({ next, view }: { next?: string; view?: LoginModalView }) {
  useEffect(() => {
    openLoginModal({ view, next: next ?? (window.location.pathname.startsWith("/account/") ? window.location.pathname + window.location.search : undefined), home: true });
    return () => closeLoginModal();
  }, [next, view]);
  return <div style={{ minHeight: "60vh" }} aria-hidden="true"/>;
}
