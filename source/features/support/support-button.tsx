"use client";

import { useCallback, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Bot, X } from "lucide-react";
import { useSession } from "@/features/auth/session";
import { badgeCount } from "@/features/realtime/format";
import dynamic from "next/dynamic";
import { useSupportUnread } from "./use-support-unread";
import styles from "./support.module.css";

// The bot opens on a click and few visitors open it: its code is loaded then, not with every page
const SupportBot = dynamic(() => import("./support-bot").then(module => module.SupportBot));

/**
 * Floating support button (bottom right) of every visitor, guests too. It opens the support bot (the tree of the
 * panel "Support tree"); the messages page has its own support area, so it is not shown there. Editor pages hide
 * it in CSS together with the mobile bottom nav.
 */
export function SupportButton({ inline = false }: { inline?: boolean }) {
  const pathname = usePathname();
  const { customer, loading } = useSession();
  // Signed-in cabinet pages reserve space for the button in their toolbar.
  if (loading || pathname.startsWith("/messages") || (!inline && customer && pathname.startsWith("/account/"))) return null;
  return <SupportControl inline={inline} loggedIn={!!customer}/>;
}

function SupportControl({ inline, loggedIn }: { inline: boolean; loggedIn: boolean }) {
  const trigger = useRef<HTMLButtonElement>(null);
  const unread = useSupportUnread();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }, []);
  const badge = loggedIn && unread > 0 ? unread : 0;

  return (
    <>
      {open && <SupportBot onClose={close}/>}
      <button
        type="button"
        ref={trigger}
        className={inline ? styles.inlineSupport : styles.fab}
        aria-expanded={open}
        aria-label={open ? "Dəstəyi bağla" : badge > 0 ? `Dəstək: ${badge} oxunmamış cavab` : "Dəstək"}
        title="Dəstək"
        onClick={() => setOpen(value => !value)}
      >
        {!inline && <span className={styles.fabShine} aria-hidden="true"/>}
        {open ? <X aria-hidden="true"/> : <Bot aria-hidden="true"/>}
        {badge > 0 && !open && <span className={styles.fabDot} aria-hidden="true">{badgeCount(badge)}</span>}
      </button>
    </>
  );
}
