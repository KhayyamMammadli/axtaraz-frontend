"use client";

import { lazy, Suspense, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { Listing } from "../listings/data";
import type { Entry } from "./business-requests";
import type { Ownership } from "./api";

const ReservationPanel = lazy(() => import("./reservation-panel"));

type Props = {
  children: ReactNode;
  has: (id: number) => boolean;
  data: () => { business: Ownership; catalog: Listing[]; inquiries: Entry[] };
};

// Load on first use, then keep the open session's orders and inventory between visits.
export function BusinessTools({ children, has, data }: Props) {
  const [state, setState] = useState<"open" | "closed">();
  if (!has(24)) return null;
  return (
    <>
      <button type="button" data-business-tools="" data-preview-toggle="" aria-haspopup="dialog"
        onClick={() => setState("open")}>
        {children}
      </button>
      {state && createPortal(
        <Suspense fallback={<small role="status">Alətlər açılır…</small>}>
          <ReservationPanel {...data()} has={has} visible={state === "open"} close={() => setState("closed")} />
        </Suspense>,
        document.body,
      )}
    </>
  );
}
