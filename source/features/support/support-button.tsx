"use client";

import { useCallback, useState } from "react";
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
export function SupportButton() {
  const pathname = usePathname();
  const { customer, loading } = useSession();
  const unread = useSupportUnread();
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  if (loading || pathname.startsWith("/messages")) return null;
  const badge = customer && unread > 0 ? unread : 0;

  return (
    <>
      {open && <SupportBot onClose={close}/>}
      <button
        type="button"
        className={styles.fab}
        aria-expanded={open}
        aria-label={open ? "Dəstəyi bağla" : badge > 0 ? `Dəstək: ${badge} oxunmamış cavab` : "Dəstək"}
        title="Dəstək"
        onClick={() => setOpen(value => !value)}
      >
        <span className={styles.fabShine} aria-hidden="true"/>
        {open ? <X aria-hidden="true"/> : <Bot aria-hidden="true"/>}
        {badge > 0 && !open && <span className={styles.fabDot} aria-hidden="true">{badgeCount(badge)}</span>}
      </button>
    </>
  );
}
