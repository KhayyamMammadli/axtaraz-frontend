export type FollowedSeller = { id: number; name: string; href: string };

export function readSellers(value: string | null): FollowedSeller[] {
  if (!value) return [];
  try {
    const entries = JSON.parse(value);
    if (!Array.isArray(entries)) return [];
    return entries.filter(item =>
      Number.isSafeInteger(item?.id) && item.id > 0 &&
      typeof item.name === "string" && item.name.trim().length > 0 &&
      typeof item.href === "string" && item.href.startsWith(`/seller/${item.id}?ad=`) &&
      !/[\s#\\]/.test(item.href)
    );
  } catch {
    return [];
  }
}

export function toggleSeller(current: FollowedSeller[], { id, name, href }: FollowedSeller) {
  return current.some(seller => seller.id === id)
    ? current.filter(seller => seller.id !== id)
    : [{ id, name, href }, ...current];
}
