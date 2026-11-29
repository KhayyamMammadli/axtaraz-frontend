"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import { clearFavoriteError, useFavorites } from "./favorites-store";
import styles from "./favorites.module.css";

export function FavoriteErrorToast() {
  const { error } = useFavorites();
  useEffect(() => {
    if (!error) return;
    const timer = window.setTimeout(clearFavoriteError, 8000);
    return () => window.clearTimeout(timer);
  }, [error]);

  return error && <div className={styles.errorToast}>
    <span role="alert">{error.message}</span>
    <button type="button" aria-label="Bildirişi bağla" onClick={clearFavoriteError}><X size={18}/></button>
  </div>;
}
