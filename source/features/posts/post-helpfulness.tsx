"use client";

import { ThumbsUp } from "lucide-react";
import { useEffect, useState } from "react";
import { useSession } from "@/features/auth/session";
import { feedbackKey, saveFeedback } from "./helpfulness";
import styles from "./post-detail.module.css";

export function PostHelpfulness({ postId }: { postId: number }) {
  const { customer, loading, error } = useSession();
  const key = feedbackKey(postId, customer?.id);
  if (!key || loading || error) return null;
  return <ReaderFeedback key={key} storageKey={key}/>;
}

function ReaderFeedback({ storageKey }: { storageKey: string }) {
  const [helpful, setHelpful] = useState<boolean>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    function sync(event?: StorageEvent) {
      if (event?.key && event.key !== storageKey) return;
      try {
        setHelpful(window.localStorage.getItem(storageKey) === "1");
        setFailed(false);
      } catch { setFailed(true); }
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [storageKey]);

  function toggle() {
    if (helpful === undefined) return;
    try {
      saveFeedback(window.localStorage, storageKey, !helpful);
      setHelpful(!helpful);
      setFailed(false);
    } catch { setFailed(true); }
  }

  return <div className={styles.feedback}>
    <div>
      <strong>Bu məqalə faydalı oldu?</strong>
      <p role={failed ? "alert" : undefined}>{failed ? "Seçimi bu brauzerdə saxlamaq mümkün olmadı." : "Seçim yalnız bu brauzerdə saxlanır."}</p>
    </div>
    <button type="button" onClick={toggle} disabled={helpful === undefined} aria-pressed={helpful ?? false}
      aria-label={helpful ? "Faydalı seçimini geri götür" : "Faydalı kimi qeyd et"}>
      <ThumbsUp size={20} aria-hidden="true" fill={helpful ? "currentColor" : "none"}/>
      {helpful ? "Faydalı oldu" : "Bəli"}
    </button>
  </div>;
}
