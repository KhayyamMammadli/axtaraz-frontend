import { toMillis } from "@/features/realtime/penalty";
import type { SupportTicket } from "./api";

export type TicketFilters = {
  status: string;
  unread: boolean;
  order: string;
  page: number;
};

export const initialTicketFilters: TicketFilters = { status: "all", unread: false, order: "default", page: 1 };

export function filterTickets(rows: SupportTicket[], filters: TicketFilters) {
  const matches = rows.filter(row => (filters.status === "all" || row.status === filters.status)
    && (!filters.unread || row.unread > 0));
  if (filters.order === "default") return matches;
  // Unknown reply dates go last in either direction. Activity is not a reply.
  return matches.sort((a, b) => {
    const left = toMillis(a.lastReplyAt);
    const right = toMillis(b.lastReplyAt);
    if (left == null || right == null) return left === right ? a.id - b.id : left == null ? 1 : -1;
    return (left - right || a.id - b.id) * (filters.order === "oldest" ? 1 : -1);
  });
}
