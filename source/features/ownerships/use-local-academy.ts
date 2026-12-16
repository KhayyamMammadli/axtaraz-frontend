"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/features/auth/session";
import { businessPhoneNumber } from "./business-contact";

// Development preview only. Never grant remote ownership or authorize a write.
const fingerprint = process.env.NODE_ENV === "development" ? process.env.NEXT_PUBLIC_AVEO_PREVIEW_SHA256 : undefined;

export function useLocalAcademy(enabled = true) {
  const { customer, loading, error } = useSession();
  const number = enabled && fingerprint && !loading && !error && customer?.id && customer.id > 0
    ? businessPhoneNumber(customer.mobile_number) : undefined;
  const [checked, setChecked] = useState<{ phone: string; matched: boolean }>();
  useEffect(() => {
    if (!number || !globalThis.crypto?.subtle) return;
    let current = true;
    void crypto.subtle.digest("SHA-256", new TextEncoder().encode(number)).then(buffer => {
      const hex = Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2, "0")).join("");
      if (current) setChecked({ phone: number, matched: hex === fingerprint });
    }).catch(() => {
      if (current) setChecked({ phone: number, matched: false });
    });
    return () => { current = false; };
  }, [number]);
  return {
    configured: Boolean(fingerprint),
    matched: Boolean(number && checked?.phone === number && checked.matched),
    checking: Boolean(enabled && fingerprint && (loading || (number && globalThis.crypto?.subtle && checked?.phone !== number))),
  };
}
