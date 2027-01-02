"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Maximize2, X } from "lucide-react";
import styles from "./public-preview.module.css";

// An empty about:blank frame uses quirks mode, where .a and .A collide in optimized CSS.
const PREVIEW_DOCUMENT = '<!doctype html><html lang="az"><head></head><body></body></html>';

// Give the public page a real viewport for its media queries. Draft data stays in React.
export function PreviewFrame({ children, close, className }: { children: ReactNode; className?: string; close?: () => void }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [target, setTarget] = useState<HTMLElement>();
  const attach = useCallback(() => {
    const doc = ref.current?.contentDocument;
    if (doc?.doctype && doc.body) setTarget(doc.body);
  }, []);
  // The frame may already be loaded when React hydrates.
  useEffect(attach, [attach]);
  useEffect(() => {
    if (!target) return;
    const doc = target.ownerDocument;
    doc.documentElement.className = document.documentElement.className;
    doc.body.className = document.body.className;
    const sync = () => {
      const stylesheets = document.head.querySelectorAll("style, link[rel=stylesheet]");
      doc.head.replaceChildren(...Array.from(stylesheets, node => node.cloneNode(true)));
    };
    sync();
    const observer = new MutationObserver(changes => {
      if (changes.some(({target, addedNodes, removedNodes}) =>
        target.parentElement?.tagName === "STYLE" || target.nodeName === "STYLE" ||
        [...addedNodes, ...removedNodes].some(n => ["STYLE", "LINK"].includes(n.nodeName)))) sync();
    });
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });
    // Only local, read-only controls work in the preview.
    const prevent = (event: Event) => {
      const element = event.target as HTMLElement;
      if (event.type === "click" && element.closest?.('nav[aria-label="Biznes bölmələri"] a, summary, button[data-preview-toggle], video')) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (close) close();
        else if (ref.current?.closest("dialog")) ref.current.closest("dialog")?.dispatchEvent(new Event("cancel"));
        else document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
      }
    };
    const blocked = ["click", "auxclick", "submit"];
    blocked.forEach(type => doc.addEventListener(type, prevent, true));
    doc.addEventListener("keydown", escape);
    return () => {
      observer.disconnect();
      blocked.forEach(type => doc.removeEventListener(type, prevent, true));
      doc.removeEventListener("keydown", escape);
    };
  }, [close, target]);
  return <>
    <iframe className={className ?? styles.frame} ref={ref} srcDoc={PREVIEW_DOCUMENT} onLoad={attach} title="Səhifənin önbaxışı" />
    {target && createPortal(children, target)}
  </>;
}

export function PublicPreview({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [wide, setWide] = useState(false);
  const close = useCallback(() => dialog.current?.close(), []);
  return <div className={styles.preview}>
    <div className={styles.tools}>
      <strong>Önbaxış</strong>
      <button type="button" onClick={() => { setWide(true); dialog.current?.showModal(); }}>
        <Maximize2 size={15}/> Geniş bax
      </button>
    </div>
    {!wide && <PreviewFrame>{children}</PreviewFrame>}
    <dialog ref={dialog} className={styles.dialog} onClose={() => setWide(false)}>
      <div className={styles.tools}><strong>Önbaxış</strong>
        <button type="button" onClick={close}><X size={17}/> Bağla</button>
      </div>
      {wide && <PreviewFrame close={close}>{children}</PreviewFrame>}
    </dialog>
  </div>;
}
