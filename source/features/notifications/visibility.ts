export function visibleUnreadIds(
  entries: readonly { id: number; visible: boolean; ratio: number }[],
  unseen: ReadonlySet<number>, pending: ReadonlySet<number>, hidden: boolean,
) {
  if (hidden) return [];
  return [...new Set(entries.filter(item => item.visible && item.ratio >= 0.1 &&
    unseen.has(item.id) && !pending.has(item.id)).map(item => item.id))];
}

/** A queued intersection event can arrive after the panel or the page was scrolled. */
type Bounds = Pick<DOMRect, "top" | "bottom" | "left" | "right">;
export function visibleInPanel(item: Bounds, panel: Bounds, width: number, height: number) {
  const left = Math.max(item.left, panel.left, 0);
  const right = Math.min(item.right, panel.right, width);
  const top = Math.max(item.top, panel.top, 0);
  const bottom = Math.min(item.bottom, panel.bottom, height);
  const area = (item.right - item.left) * (item.bottom - item.top);
  return area > 0 && right > left && bottom > top && (right - left) * (bottom - top) >= area * 0.1;
}
