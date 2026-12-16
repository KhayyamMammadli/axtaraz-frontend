import type { Conversation } from "./api";
import { compareActivity } from "./discussion";
import { matchInThread } from "./thread-drafts";

export type ConversationFilter = {
  tab: "all" | "mine" | "interested";
  type: "all" | "ad" | "business";
  scope: "all" | "title" | "person";
  search: string;
  unread: boolean;
  favorite: boolean;
  sort: "oldest" | "newest";
};

export function filterConversations(rows: Conversation[], ids: ReadonlySet<number>, filter: ConversationFilter) {
  const visible = rows.filter(row => ids.has(row.id) &&
    (filter.tab === "all" || (filter.tab === "mine" ? row.isMine : row.interested)) &&
    (filter.type === "all" || row.type === filter.type) &&
    (filter.scope === "all" || !filter.search.trim() || matchInThread(row[filter.scope], filter.search) >= 0) &&
    (!filter.unread || row.unread) && (!filter.favorite || row.favorite));
  return {
    visible: visible.sort((a, b) => compareActivity(a, b, filter.sort === "oldest")),
    unread: visible.filter(row => row.unread).length,
    favorite: visible.filter(row => row.favorite).length,
  };
}
