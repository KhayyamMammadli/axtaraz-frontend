"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot } from "lucide-react";
import { useSession } from "@/features/auth/session";
import { badgeCount } from "@/features/realtime/format";
import { useSupportUnread } from "./use-support-unread";
import styles from "./support.module.css";

/**
 * Floating support button (bottom right) of signed-in customers. It opens the support area of the messages page,
 * so it is not shown there; editor pages hide it in CSS together with the mobile bottom nav.
 */
export function SupportButton() {
  const pathname = usePathname();
  const { customer, loading } = useSession();
  const unread = useSupportUnread();
  if (loading || !customer || pathname.startsWith("/messages")) return null;

  const productId = pathname.match(/^\/ad\/[^/]+-([1-9]\d*)$/)?.[1];
  return (
    <Link
      href={productId ? `/messages?view=support&ticket=new&product_id=${productId}` : "/messages?view=support"}
      className={styles.fab}
      aria-label={unread > 0 ? `Dəstək: ${unread} oxunmamış cavab` : "Dəstək"}
      title="Dəstək"
    >
      <span className={styles.fabShine} aria-hidden="true"/>
      <Bot aria-hidden="true"/>
      {unread > 0 && <span className={styles.fabDot} aria-hidden="true">{badgeCount(unread)}</span>}
    </Link>
  );
}
