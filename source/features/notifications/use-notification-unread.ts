"use client";

import { createCountStore } from "@/features/realtime/count-store";
import { notificationsApi } from "./api";

const store = createCountStore(async signal => {
  const result = await notificationsApi("/unread-count", { signal });
  return Number(result.data?.count ?? result.data?.unreadCount);
}, ["notifications-updated", "ws:system-notification"]);

/** Unseen system notifications of the signed-in customer */
export const useNotificationUnread = store.useCount;
