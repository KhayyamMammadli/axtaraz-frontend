/** One silent preview across all grids. Prefer the most visible card; preserve DOM order on ties. */
const visible = new Map<HTMLVideoElement, number>();
let current: HTMLVideoElement | undefined;

function updatePreview() {
  let next: HTMLVideoElement | undefined;
  if (!document.hidden) {
    for (const [video, ratio] of visible) {
      if (ratio >= 0.6 && (!next || ratio > (visible.get(next) ?? 0))) next = video;
    }
  }
  if (next === current) return;
  current?.pause();
  current = next;
  if (next) void next.play().catch(() => undefined);
}

export function observePreview(element: HTMLVideoElement) {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData || !window.IntersectionObserver) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const observer = new IntersectionObserver(([entry]) => {
    if (!visible.has(element)) return;
    visible.set(element, entry.intersectionRatio);
    updatePreview();
  }, { threshold: [0, 0.6, 0.8, 1] });
  function sync() {
    observer.disconnect();
    if (reduced.matches) visible.delete(element);
    else {
      visible.set(element, 0);
      observer.observe(element);
    }
    updatePreview();
  }
  sync();
  reduced.addEventListener("change", sync);
  document.addEventListener("visibilitychange", updatePreview);
  return () => {
    observer.disconnect();
    reduced.removeEventListener("change", sync);
    visible.delete(element);
    updatePreview();
    if (!visible.size) document.removeEventListener("visibilitychange", updatePreview);
  };
}
