/** One silent preview across all grids. Prefer the most visible card; preserve DOM order on ties. */
const visible = new Map<HTMLVideoElement, number>();
let current: HTMLVideoElement | undefined;
let pending: ReturnType<typeof setTimeout> | undefined;
const previewSeconds = 4;

function updatePreview() {
  let next: HTMLVideoElement | undefined;
  if (!document.hidden) {
    for (const [video, ratio] of visible) {
      if (ratio >= 0.6 && (!next || ratio > (visible.get(next) ?? 0))) next = video;
    }
  }
  if (next === current) return;
  clearTimeout(pending);
  current?.pause();
  current = next;
  // Do not start downloads while scrolling past a card, or replay a finished clip.
  const candidate = next;
  if (candidate && !candidate.ended && candidate.currentTime < previewSeconds) {
    pending = setTimeout(() => {
      if (current === candidate) void candidate.play().catch(() => undefined);
    }, 450);
  }
}

export function observePreview(element: HTMLVideoElement) {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData || !window.IntersectionObserver) return;
  function hide() { element.removeAttribute("data-playing"); }
  function show() {
    if (element !== current) { element.pause(); return; }
    element.setAttribute("data-playing", "");
  }
  function limit() {
    if (element.currentTime >= previewSeconds) element.pause();
  }
  element.addEventListener("playing", show);
  element.addEventListener("pause", hide);
  element.addEventListener("error", hide);
  element.addEventListener("timeupdate", limit);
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
    element.removeEventListener("playing", show);
    element.removeEventListener("pause", hide);
    element.removeEventListener("error", hide);
    element.removeEventListener("timeupdate", limit);
    hide();
    if (!visible.size) document.removeEventListener("visibilitychange", updatePreview);
  };
}
