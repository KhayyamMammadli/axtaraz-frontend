"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Headset, RotateCcw, UserRound, X } from "lucide-react";
import { openLoginModal } from "@/features/auth/login-modal-store";
import { useSession } from "@/features/auth/session";
import { LoadingSpinner } from "@/components/loading-spinner";
import { clearSupportDraft, loadSupportTree, saveSupportDraft, type SupportNode } from "./support-tree";
import { supportTopics } from "./support-topics";
import styles from "./support.module.css";

/** Where "Operatora bağlan" leads: the new ticket form of the messages page (the picked options are its draft) */
const operatorUrl = "/messages?view=support&ticket=new";

/**
 * Support bot of the floating button. The customer picks the options of the tree one after another: every pick shows
 * its answer and its own options. "Operatora bağlan" is always the last option; a guest gets the login modal there and
 * comes to the new ticket form after signing in. Guests and signed customers walk the same tree.
 */
export function SupportBot({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { customer } = useSession();
  const [tree, setTree] = useState<SupportNode[]>([]);
  const [path, setPath] = useState<SupportNode[]>([]);
  const [loading, setLoading] = useState(true);
  const body = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    void loadSupportTree(controller.signal).catch(() => supportTopics).then(nodes => {
      if (controller.signal.aborted) return;
      setTree(nodes);
      setLoading(false);
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    document.addEventListener("keydown", key);
    card.current?.focus({ preventScroll: true });
    // A draft left by a dismissed login modal is not carried into a later ticket
    clearSupportDraft();
    return () => document.removeEventListener("keydown", key);
  }, [onClose]);

  useLayoutEffect(() => {
    const element = body.current;
    if (element) element.scrollTop = path.length ? element.scrollHeight : 0;
  }, [path.length, loading]);

  const current = path[path.length - 1];
  const options = current ? current.children : tree;

  function operator() {
    saveSupportDraft(path);
    onClose();
    if (customer) router.push(operatorUrl);
    else openLoginModal({ next: operatorUrl });
  }

  return (
    <div ref={card} className={styles.bot} role="dialog" aria-label="Dəstək" tabIndex={-1}>
      <header className={styles.botHeader}>
        {path.length > 0
          ? <button type="button" className={styles.botIcon} onClick={() => setPath(value => value.slice(0, -1))} aria-label="Geri"><ArrowLeft size={19}/></button>
          : <span className={styles.supportAvatar} aria-hidden="true"><Headset size={19}/></span>}
        <strong>Dəstək<small>Sizə necə kömək edə bilərik?</small></strong>
        {path.length > 0 && <button type="button" className={styles.botIcon} onClick={() => setPath([])} aria-label="Əvvələ qayıt" title="Əvvələ qayıt"><RotateCcw size={17}/></button>}
        <button type="button" className={styles.botIcon} onClick={onClose} aria-label="Bağla"><X size={19}/></button>
      </header>
      <div ref={body} className={styles.botBody}>
        <p className={styles.botBubble}>Salam! Mövzunu seçin və ya sualınızı operatora yazın.</p>
        {path.map((node, index) => (
          <div key={`${node.id}-${index}`} className={styles.botStep}>
            <p className={styles.botMine}>{node.title}</p>
            {node.answer
              ? <p className={styles.botBubble}>{node.answer}</p>
              : node.children.length > 0 && <p className={styles.botBubble}>Hansı sualınız var?</p>}
          </div>
        ))}
        {loading && <LoadingSpinner label="Seçimlər yüklənir"/>}
        {!loading && (
          <div className={styles.botOptions}>
            {options.map(node => (
              <button type="button" key={node.id} className={styles.botOption} onClick={() => setPath(value => [...value, node])}>{node.title}</button>
            ))}
            {/* Always the last option of every step */}
            <button type="button" className={styles.botOperator} onClick={operator}><UserRound size={16} aria-hidden="true"/>Operatora bağlan</button>
          </div>
        )}
      </div>
      {customer && <Link prefetch={false} href="/messages?view=support" className={styles.botTickets} onClick={onClose}>Müraciətlərim</Link>}
    </div>
  );
}
