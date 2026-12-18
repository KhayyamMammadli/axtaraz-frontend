"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "@/features/auth/session";
import { CollectionPicker } from "./collections";
import { X } from "lucide-react";
import { clearFavoriteError, dismissFavoriteChange, undoFavorite, useFavorites } from "./favorites-store";
import styles from "./favorites.module.css";

export function FavoriteErrorToast() {
  const { customer,loading }=useSession();
  const { error, recent } = useFavorites();
  const [paused,setPaused]=useState(false);
  const dismiss=error?clearFavoriteError:dismissFavoriteChange;
  useEffect(() => {
    if ((!error && !recent) || paused) return;
    const timer = window.setTimeout(dismiss, 6500);
    return () => window.clearTimeout(timer);
  }, [error,recent,paused,dismiss]);

  if (!error && !recent) return null;
  return <div className={styles.errorToast} data-error={!!error} onFocus={()=>setPaused(true)} onBlur={()=>setPaused(false)}>
    {error ? <span role="alert">{error.message}</span> : recent && <>
      <span role="status">{recent.added ? recent.kind === "ownerships" ? "Biznes saxlanıldı. Bildiriş abunəsi açılmadı." : "Saxlanıldı" : "Favoritlərdən çıxarıldı"}</span>
      {recent.added && recent.kind==="posts" && <Link href="/favorites?kind=posts" onClick={dismiss}>Sonra oxu</Link>}
      {!loading && recent.added && <CollectionPicker owner={customer?.id} done={()=>{setPaused(false);dismiss();}}/>}
      <button type="button" onClick={()=>{setPaused(false);void undoFavorite(recent);}}>Geri al</button>
    </>}
    <button type="button" aria-label="Bildirişi bağla" onClick={()=>{setPaused(false);dismiss();}}><X size={18}/></button>
  </div>;
}
