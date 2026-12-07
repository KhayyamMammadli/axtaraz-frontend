"use client";

import { createCountStore } from "@/features/realtime/count-store";
import { supportApi } from "./api";

const store = createCountStore(async signal => {
  const result = await supportApi("/unread-count", { signal });
  return Number(result.data?.count ?? result.data?.unreadCount);
}, ["support-updated", "ws:support-message", "ws:support-ticket"]);

/** Unread staff answers in the support tickets of the signed-in customer */
export const useSupportUnread = store.useCount;
