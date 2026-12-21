"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, Pencil, Plus } from "lucide-react";
import { editConflict, saveEditedSearch, type SearchTarget, type EditAction } from "./subscription-edit";
import { useSubscriptions } from "./use-tracking";
import { frequencies, type Subscription } from "./tracking";
import type { ListingSubscription } from "./subscription";
import styles from "./plus.module.css";

const returnToList = "/favorites#subscriptions";

type EditButtonProps = Pick<ReturnType<typeof useSubscriptions>, "update"> & { row: Subscription; compact?: boolean };

export function EditFiltersButton({ row, compact = false, update }: EditButtonProps) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  function start() {
    const id = row.id ?? crypto.randomUUID();
    let found = false;
    const ok = update(list => {
      const source = list.find(item => item.href === row.href && item.id === row.id);
      if (!source) return list;
      found = true;
      return source.id ? list : list.map(item => item === source ? { ...item, id } : item);
    });
    if (ok && found) router.push(row.href + "&editSearch=" + encodeURIComponent(id));
    else setFailed(true);
  }
  return <>
    <button type="button" onClick={start} title="Filtrləri redaktə et"
      aria-label={compact ? row.label + " üçün filtrləri redaktə et" : undefined} className={styles.editFilters}>
      <Pencil size={16}/>{!compact && "Filtrləri redaktə et"}
    </button>
    {failed && <small role="alert">Redaktə açılmadı. Siyahını yeniləyin.</small>}
  </>;
}

type Props = { id: string; target?: SearchTarget; search?: ListingSubscription; pending: boolean };

export function SubscriptionEditor({ id, target, search, pending }: Props) {
  const { rows, ready, update, error } = useSubscriptions();
  const [finished, setFinished] = useState<EditAction>();
  const [warning, setWarning] = useState("");
  const source = rows.find(row => row.id === id);
  const changed = source && target && source.href !== target.href;
  const conflict = source && target && changed && editConflict(rows, source, target);
  function save(action: EditAction) {
    if (!source || !target || !search || !changed || conflict || pending) return;
    let changedRows = false;
    const ok = update(list => {
      const next = saveEditedSearch(list, source, target, action, search.hits.map(hit => hit.id), Date.now());
      changedRows = next !== list;
      return next;
    });
    if (ok && changedRows) setFinished(action);
    else setWarning("Siyahı dəyişib. Abunəlikləri yenidən yoxlayın.");
  }
  if (finished) return <div className={styles.editNotice} role="status">
    <Check size={18}/><span>{finished === "update" ? "Abunəlik yeniləndi." : "Yeni abunəlik yaradıldı. Əvvəlki saxlanıldı."}</span>
    <Link prefetch={false} href={returnToList}>Seçilmişlərə bax</Link>
  </div>;
  if (!ready && !error) return null;
  return <section className={styles.editor} aria-label="Abunəlik filtrləri">
    <header><strong>Filtrləri redaktə et</strong><Link prefetch={false} href={returnToList}>Ləğv et</Link></header>
    {!source ? <p role="alert">Abunəlik tapılmadı və ya müddəti bitib.</p> : <>
      <div className={styles.compare}>
        <div><small>{changed ? "Əvvəlki seçim" : "Mövcud seçim"}</small>{source.label}</div>
        {changed && <div><small>Yeni seçim</small>{target.label}</div>}
      </div>
      {changed ? <>
        <p>{frequencies[source.frequency]} · {source.expiresAt ? new Date(source.expiresAt).toLocaleDateString("az-AZ") + " tarixinədək" : "Dayandırana qədər"}</p>
        {conflict ? <p role="alert">{conflict}</p> : <div className={styles.editActions}>
          <button type="button" disabled={pending} onClick={() => save("update")}><Check size={17}/>Abunəliyi yenilə</button>
          <button type="button" disabled={pending} onClick={() => save("create")}><Plus size={17}/>Yeni abunəlik yarat</button>
        </div>}
        {!conflict && <p>Yeni abunəlik yaratsanız, əvvəlki də qalacaq.{source.paused && " Yeniləsəniz, fasilə davam edəcək."}</p>}
      </> : <p>{target ? "Aşağıdakı filtrləri dəyişin və nəticələri göstərin." : "Saxlamaq üçün uyğun filtr və ya axtarış sözü seçin."}</p>}
    </>}
    {(error || warning) && <p role="alert">{error || warning}</p>}
  </section>;
}
