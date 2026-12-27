"use client";

import { useEffect, useRef } from "react";

/** Account and checkout dialogs must restore the previous scroll state on unmount. */
export function useAccountDialog() {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; };
  }, []);
  return dialog;
}
