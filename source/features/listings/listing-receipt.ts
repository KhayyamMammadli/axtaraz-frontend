const states = ["ACTIVE", "ENTRY", "PENDING", "REWORK", "REEDIT", "FINISHED", "CANCELLED"] as const;
type OwnerStatus = typeof states[number];

export function ownerStatus(raw: unknown): OwnerStatus | undefined {
  const status = typeof raw === "string" ? raw.trim().toUpperCase() : "";
  return states.find(value => value === status);
}

export function listingDestination(result: { status?: OwnerStatus; productId?: number }, reminderFailed: boolean) {
  const params = new URLSearchParams({ status: result.status ?? "PENDING", created: "1" });
  if (result.productId) params.set("listing", String(result.productId));
  if (reminderFailed) params.set("reminder", "failed");
  return "/account/listings?" + params.toString();
}
