import { useLayoutEffect, useState } from "react";
import { useSession } from "@/features/auth/session";
import { accountSignal } from "@/features/auth/account-scope";
import type { Ownership } from "./api";
import { cardSubdomain, ownedCardBusiness } from "./profile-card-data";

type Grant = { id: number; user: number; signal: AbortSignal; subdomain?: string; mobile?: string; failed: boolean };

async function ownedRecord(id: number, scope: AbortSignal) {
  const signal = AbortSignal.any([scope, AbortSignal.timeout(12000)]);
  signal.throwIfAborted();
  const response = await fetch("/api/my/ownerships/" + id, { cache: "no-store", signal });
  if (response.status >= 500) throw new Error("Biznesə giriş yoxlanılmadı.");
  const record = response.ok ? ownedCardBusiness(id, await response.json()) : undefined;
  signal.throwIfAborted();
  return record;
}

// Keep the minimum required to render the card. An empty domain is valid for a non-premium owner.
export async function checkCardAccess(id: number, scope: AbortSignal) {
  const record = await ownedRecord(id, scope);
  return record ? cardSubdomain(record) : undefined;
}

/** The access + the owner's own number (the public profile hides it: "Nömrəni göstər") */
async function checkOwnerAccess(id: number, scope: AbortSignal) {
  const record = await ownedRecord(id, scope) as (Parameters<typeof cardSubdomain>[0] & { mobile_number?: unknown }) | undefined;
  const mobile = typeof record?.mobile_number === "string" ? record.mobile_number.trim() : "";
  return { subdomain: record ? cardSubdomain(record) : undefined, mobile: mobile || undefined };
}

export function useCardAccess(business: Ownership, preview = false) {
  const { customer, loading, error } = useSession();
  const active = business.status === "active";
  // The browser-only owner demo belonged to the removed development profile: access comes from the account API
  void preview;
  const demo = false as boolean;
  const id = business.id;
  const user = customer?.id;
  const [grant, setGrant] = useState<Grant>();
  useLayoutEffect(() => {
    setGrant(undefined);
    if (!active || !user || !Number.isSafeInteger(id) || id <= 0 || error || loading) return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, accountSignal()]);
    void checkOwnerAccess(id, signal).then(({ subdomain, mobile }) => {
      if (!signal.aborted) setGrant({ id, user, signal, subdomain, mobile, failed: false });
    }).catch(() => {
      if (!signal.aborted) setGrant({ id, user, signal, failed: true });
    });
    return () => controller.abort();
  }, [id, user, loading, error, active]);
  const current = active && !loading && !error && user && grant?.user === user && grant.id === id && !grant.signal.aborted
    ? grant : undefined;
  const allowed = demo || current?.subdomain !== undefined;
  const subdomain = demo ? cardSubdomain(business) : current?.subdomain ?? "";
  return {
    demo, allowed, ownerId: allowed ? user : undefined,
    async confirm(expectedDomain?: string) {
      if (demo) return !expectedDomain || expectedDomain === subdomain;
      if (!current || !allowed || current.signal.aborted) return false;
      try {
        const fresh = await checkCardAccess(id, current.signal);
        if (current.signal.aborted) return false;
        setGrant({ ...current, subdomain: fresh, failed: false });
        return fresh !== undefined && (!expectedDomain || expectedDomain === fresh);
      } catch {
        if (!current.signal.aborted) setGrant({ ...current, subdomain: undefined, failed: true });
        return false;
      }
    },
    checking: active && id > 0 && (loading || Boolean(!error && user && !current)),
    failed: active && id > 0 && Boolean(error || current?.failed),
    subdomain,
    /** The owner's own business number (only for the owner) */
    mobile: allowed ? current?.mobile : undefined,
  };
}
