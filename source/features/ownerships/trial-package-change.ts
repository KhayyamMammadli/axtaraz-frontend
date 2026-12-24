import { packageQuotes, periods } from "./package-match";
import { currentMembership, membershipSummary, termEnd, type TrialMembership } from "./trial-membership";

type Selection = { slug: string; days: number; timing: "now" | "next" };

export function previewChange(row: TrialMembership, selection: Selection, now: number) {
  const active = currentMembership(row, now);
  const before = membershipSummary(active, now);
  if (now < active.term.start || !before.currentDays || !periods.includes(selection.days)) return;
  const target = packageQuotes(selection.days).find(p => p.slug === selection.slug);
  if (!target || target.slug === active.slug) return;
  if (selection.timing === "now") {
    if (target.tier <= before.plan.tier || selection.days !== active.term.days) return;
    const updated: TrialMembership = {
      ...active, slug: target.slug,
      upgrades: [...(active.upgrades ?? []), { from: active.slug, at: now }],
      // Preserve the original choice if a renewal was already paid for.
      next: active.next && { ...active.next, slug: active.next.slug ?? active.slug },
    };
    const after = membershipSummary(updated, now);
    return { before, after, updated, amount: after.paidCoins - before.paidCoins, selection };
  }
  if (selection.timing !== "next" || active.next) return;
  const next = { start: before.end, days: target.days, slug: target.slug };
  const updated = { ...active, next };
  const after = membershipSummary(updated, next.start);
  return { before, after, updated, amount: target.price * 100, selection };
}

type Change = NonNullable<ReturnType<typeof previewChange>>;

// Recompute from storage when confirming. Never write the snapshot used to render the dialog.
export function confirmChange(rows: TrialMembership[], expected: Change, now: number) {
  const row = rows.find(item => item.name === expected.updated.name);
  if (!row) return;
  const current = currentMembership(row, now);
  const { before, selection } = expected;
  if (current.slug !== before.plan.slug || termEnd(current.term) !== before.end ||
      current.term.days !== before.plan.days || current.next?.slug !== before.next?.slug ||
      current.next?.days !== before.next?.days) return;
  const fresh = previewChange(current, selection, now);
  if (!fresh || fresh.amount !== expected.amount || fresh.before.currentDays !== before.currentDays ||
      fresh.before.remaining !== before.remaining || fresh.before.balance !== before.balance ||
      fresh.after.remaining !== expected.after.remaining || fresh.after.balance !== expected.after.balance) return;
  return rows.map(item => item === row ? fresh.updated : item);
}
