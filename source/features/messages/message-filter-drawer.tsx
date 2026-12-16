import { useMemo, useState } from "react";
import { Heart, X } from "lucide-react";
import { filterConversations, type ConversationFilter } from "./conversation-filters";
import type { Conversation } from "./api";
import styles from "./messages.module.css";

type FilterDraft = Pick<ConversationFilter, "type" | "unread" | "favorite" | "sort">;
export const defaultFilters: FilterDraft = { type: "all", unread: false, favorite: false, sort: "newest" };

type Props = {
  rows: Conversation[];
  ids: Set<number>;
  filter: ConversationFilter;
  scopeLabel?: string;
  onClose: () => void;
  onApply: (draft: FilterDraft) => void;
};

export function MessageFilterDrawer({ rows, ids, filter, scopeLabel, onClose, onApply }: Props) {
  const [draftFilters, setDraftFilters] = useState<FilterDraft>(() => ({
    type: filter.type, unread: filter.unread, favorite: filter.favorite, sort: filter.sort,
  }));
  const { tab, scope, search } = filter;
  const draftCounts = useMemo(() => filterConversations(rows, ids,
    { ...draftFilters, tab, scope, search, unread: false, favorite: false }),
    [rows, ids, draftFilters, tab, scope, search]);

  return (
    <div className={styles.filterBackdrop} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <aside className={styles.filterDrawer} role="dialog" aria-modal="true" aria-label="Mesaj filtri">
        <header className={styles.filterHeader}>
          <h2>Filtr</h2>
          <div><button type="button" className={styles.resetButton} onClick={() => setDraftFilters(defaultFilters)}>Sıfırla</button><button type="button" className={styles.closeFilter} onClick={() => onClose()} aria-label="Filtri bağla"><X size={22} /></button></div>
        </header>

        <section className={styles.filterGroup}>
          <h3>Növ</h3>
          <div className={styles.choiceGrid}>
            {([["all","Hamısı"],["ad","Elanlar"],["business","Bizneslər"]] as const).map(([value,label]) => (
              <label key={value} className={draftFilters.type === value ? styles.choiceSelected : ""}>
                <input type="radio" name="message-type" checked={draftFilters.type === value} onChange={() => setDraftFilters((current) => ({ ...current, type: value }))} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </section>

        <section className={styles.filterGroup}>
          <h3>Status{scopeLabel ? " · " + scopeLabel : ""}</h3>
          <div className={styles.choiceGrid}>
            <label className={draftFilters.unread ? styles.choiceSelected : ""}>
              <input type="checkbox" checked={draftFilters.unread} onChange={(event) => setDraftFilters((current) => ({ ...current, unread: event.target.checked }))} />
              <span>Oxunmamış ({draftCounts.unread})</span>
            </label>
            <label className={draftFilters.favorite ? styles.choiceSelected : ""}>
              <input type="checkbox" checked={draftFilters.favorite} onChange={(event) => setDraftFilters((current) => ({ ...current, favorite: event.target.checked }))} />
              <Heart size={17} />
              <span>Ulduzlu ({draftCounts.favorite})</span>
            </label>
          </div>
        </section>

        <section className={styles.filterGroup}>
          <h3>Sıralama</h3>
          <div className={styles.choiceGrid}>
            {([["newest","Ən yeni"],["oldest","Ən köhnə"]] as const).map(([value,label]) => (
              <label key={value} className={draftFilters.sort === value ? styles.choiceSelected : ""}>
                <input type="radio" name="message-sort" checked={draftFilters.sort === value} onChange={() => setDraftFilters((current) => ({ ...current, sort: value }))} />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </section>

        <button type="button" className={styles.showResults} onClick={() => onApply(draftFilters)}>Nəticələri göstər</button>
      </aside>
    </div>
  );
}
