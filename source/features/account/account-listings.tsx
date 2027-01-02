import Link from "next/link";
import { useState } from "react";
import { ChevronDown, CircleAlert, Ellipsis, ImageIcon, Megaphone, Pencil, Plus, Rocket, Trash2, X } from "lucide-react";
import { ListingCard } from "@/features/listings/listing-card";
import type { Listing } from "@/features/listings/data";
import { useAccountDialog } from "./use-account-dialog";
import styles from "./account-listings.module.css";

export const statuses = [
  { id: "ACTIVE", label: "Aktiv", empty: "Aktiv elanınız yoxdur" },
  { id: "ENTRY", label: "İlkin yoxlanışda", empty: "İlkin yoxlanışda elan yoxdur" },
  { id: "FINISHED", label: "Vaxtı bitmiş", empty: "Vaxtı bitmiş elanınız yoxdur" },
  { id: "PENDING", label: "Yoxlanışda", empty: "Yoxlanışda elan yoxdur" },
  { id: "REWORK", label: "Dəyişiklik yoxlanılır", empty: "Yoxlanılan dəyişiklik yoxdur" },
  { id: "REEDIT", label: "Düzəliş tələb olunur", empty: "Düzəliş tələb edən elan yoxdur" },
  { id: "CANCELLED", label: "Ləğv edilib", empty: "Ləğv olunmuş elanınız yoxdur" },
];

type FilterProps = {
  status: number;
  counts: Record<string, number>;
  onSelect: (index: number) => void;
};

export function ListingFilters({ status, counts, onSelect }: FilterProps) {
  const correction = statuses.findIndex(({ id }) => id === "REEDIT");
  return <div className={styles.container}>
    <div className={styles.filters} role="group" aria-label="Elan statusu">
      <div className={styles.tabs}>
        {statuses.map(({ id, label }, index) =>
          <button type="button" key={id} aria-pressed={index === status} onClick={() => onSelect(index)}>
            {label} <span>{counts[id] ?? 0}</span>
          </button>)}
      </div>
      <div className={styles.compact}>
        <label className={styles.picker}>
          <select aria-label="Elan statusu" value={status} onChange={event => onSelect(Number(event.target.value))}>
            {statuses.map(({ id, label }, index) => <option value={index} key={id}>{label} ({counts[id] ?? 0})</option>)}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </label>
        {counts.REEDIT > 0 && status !== correction &&
          <button className={styles.correction} type="button" onClick={() => onSelect(correction)}
            aria-label={`Düzəliş tələb olunur (${counts.REEDIT})`}>
            <CircleAlert size={16} />Düzəliş ({counts.REEDIT})
          </button>}
      </div>
    </div>
  </div>;
}

type ListingProps = {
  items: Listing[];
  status: number;
  listView: boolean;
  owner: string;
  onEdit: (item: Listing) => void;
  onDelete: (item: Listing) => void;
  onPromote: (item: Listing) => void;
};

function MoreActions({ item, onClose, onDelete, onPromote }: {
  item: Listing;
  onClose: () => void;
  onDelete: () => void;
  onPromote?: () => void;
}) {
  const dialog = useAccountDialog();
  function close() {
    dialog.current?.close();
    onClose();
  }
  return <dialog className={styles.sheet} ref={dialog} aria-labelledby="listing-actions-title"
    onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div>
      <button className={styles.close} type="button" aria-label="Bağla" onClick={close}><X size={19} /></button>
      <h2 id="listing-actions-title">{item.title}</h2>
      <p>Elan №{item.id}</p>
      {onPromote && <button type="button" onClick={() => { close(); onPromote(); }}><Rocket size={19} />Reklam et</button>}
      <button type="button" className={styles.danger} onClick={() => { close(); onDelete(); }}><Trash2 size={19} />Elanı sil</button>
    </div>
  </dialog>;
}

export function AccountListings({ items, status, listView, owner, onEdit, onDelete, onPromote }: ListingProps) {
  const [selected, setSelected] = useState<Listing>();
  const current = statuses[status];
  const active = current.id === "ACTIVE";
  const editable = active || current.id === "REEDIT";
  if (!items.length) return <div className={styles.empty}>
    <Megaphone size={30} strokeWidth={1.6} />
    <h2 role="status">{current.empty}</h2>
    <Link href="/ad/create" prefetch={false}><Plus size={18} />Elan yerləşdir</Link>
  </div>;

  function actions(item: Listing) {
    return <div className={styles.actions}>
      {editable && <button type="button" title="Redaktə et" aria-label={`${item.title} — redaktə et`}
        onClick={() => onEdit(item)}><Pencil size={17} strokeWidth={1.7} /></button>}
      <button type="button" title="Əlavə əməliyyatlar" aria-haspopup="dialog" data-listing-options=""
        aria-label={`${item.title} — əlavə əməliyyatlar`}
        onClick={event => { event.currentTarget.focus({ preventScroll: true }); setSelected(item); }}>
        <Ellipsis size={20} />
      </button>
    </div>;
  }

  function moderation(item: Listing) {
    if (current.id !== "REEDIT" && current.id !== "CANCELLED") return null;
    return <div className={styles.reason}>{item.inactive?.reason ||
      <Link prefetch={false} href={`/ad/${item.slug}`}>Yoxlama təfərrüatları</Link>}
      {editable && <button type="button" onClick={() => onEdit(item)}>Düzəliş et</button>}
    </div>;
  }

  return <div className={styles.container}>
    {listView ? <ul className={styles.list} aria-label="Elanlarım">
      {items.map(item => <li key={item.id}>
        <Link href={`/ad/${item.slug}`} prefetch={false} className={styles.row}>
          {item.image ? <img src={item.image} alt="" loading="lazy" /> : <ImageIcon size={26} />}
          <span className={styles.title}>{item.title}</span>
          <strong>{item.price}</strong>
          <span className={styles.owner}>{item.business?.name || owner}</span>
          <span className={styles.age}>{item.age}</span>
        </Link>
        {actions(item)}
        {moderation(item)}
      </li>)}
    </ul> : <div className={`listing-grid ${styles.grid}`}>
      {items.map(item => <div key={item.id} className={styles.card}>
        <ListingCard listing={item} ownerActions={actions(item)} />
        {moderation(item)}
      </div>)}
    </div>}
    {selected && <MoreActions item={selected} onClose={() => setSelected(undefined)}
      onDelete={() => onDelete(selected)} onPromote={active ? () => onPromote(selected) : undefined} />}
  </div>;
}
