import { useLayoutEffect, useRef, type RefObject } from "react";

const HOLD_MS = 350;
const SLOP = 9;

type Point = { x: number; y: number };
type Press = {
  tile: HTMLElement;
  start: Point;
  point: Point;
  scroll: number;
  maxScroll: number;
  active: boolean;
  target?: HTMLElement;
};

// Native drag works with a mouse. On touch screens, leave scrolling to the
// browser until the seller holds a picture still for a short time.
export function useMediaTouch(track: RefObject<HTMLDivElement | null>, enabled: boolean,
  move: (from: number, to: number) => void) {
  const commit = useRef(move);
  useLayoutEffect(() => { commit.current = move; }, [move]);

  useLayoutEffect(() => {
    const grid = track.current;
    if (!grid || !enabled) return;
    let press: Press | undefined;
    let timer = 0;
    let frame = 0;

    function cancel() {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      if (!press) return;
      press.tile.removeAttribute("data-held");
      press.tile.style.removeProperty("translate");
      press.target?.removeAttribute("data-target");
      press = undefined;
    }

    function draw() {
      if (!press?.active || !grid) return;
      const { tile, start, point: { x, y } } = press;
      if (tile.parentElement !== grid) { cancel(); return; }
      const bounds = grid.getBoundingClientRect();
      const inside = x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
      const offset = y - start.y + grid.scrollTop - press.scroll;
      tile.style.translate = `${x - start.x}px ${offset}px`;
      const hit = inside ? document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-slot]") : null;
      const target = hit && hit.parentElement === grid && hit !== tile ? hit : undefined;
      if (target !== press.target) {
        press.target?.removeAttribute("data-target");
        target?.setAttribute("data-target", "");
        press.target = target;
      }
      if (!inside || !grid.hasAttribute("data-overview")) return;
      const dy = y < Math.max(0, bounds.top) + 36 ? -6 : y > Math.min(innerHeight, bounds.bottom) - 36 ? 6 : 0;
      if (dy) {
        const old = grid.scrollTop;
        grid.scrollTop = Math.min(press.maxScroll, old + dy);
        if (old !== grid.scrollTop) frame = requestAnimationFrame(draw);
      }
    }

    function start(event: TouchEvent) {
      cancel();
      if (event.touches.length !== 1 || !(event.target instanceof Element) || !grid) return;
      const handle = event.target.closest("button[data-handle]:enabled");
      const tile = handle?.closest<HTMLElement>("[data-slot]");
      if (!tile) return;
      const touch = event.touches[0];
      const point = { x: touch.clientX, y: touch.clientY };
      press = { tile, start: point, point, active: false, scroll: grid.scrollTop, maxScroll: grid.scrollHeight - grid.clientHeight };
      timer = window.setTimeout(() => {
        if (!press) return;
        press.active = true;
        tile.setAttribute("data-held", "");
      }, HOLD_MS);
    }

    function drag(event: TouchEvent) {
      if (!press) return;
      if (event.touches.length !== 1 || !event.cancelable) return cancel();
      const { clientX: x, clientY: y } = event.touches[0];
      if (!press.active) {
        if (Math.hypot(x - press.start.x, y - press.start.y) > SLOP) cancel();
        return;
      }
      event.preventDefault();
      press.point = { x, y };
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    }

    function finish(event: TouchEvent) {
      if (!press?.active) return cancel();
      // Do not open the viewer or a control under the finger on release.
      event.preventDefault();
      cancelAnimationFrame(frame);
      const end = event.changedTouches[0];
      if (end) press.point = { x: end.clientX, y: end.clientY };
      draw();
      if (!press) return;
      const { tile, target } = press;
      cancel();
      if (target) commit.current(Number(tile.dataset.slot), Number(target.dataset.slot));
    }

    function preventNative(event: Event) {
      if (press) event.preventDefault();
    }

    grid.addEventListener("touchstart", start, { passive: true });
    grid.addEventListener("touchmove", drag, { passive: false });
    grid.addEventListener("touchend", finish, { passive: false });
    grid.addEventListener("touchcancel", cancel);
    grid.addEventListener("contextmenu", preventNative);
    grid.addEventListener("dragstart", preventNative);
    window.addEventListener("blur", cancel);
    return () => {
      cancel();
      grid.removeEventListener("touchstart", start);
      grid.removeEventListener("touchmove", drag);
      grid.removeEventListener("touchend", finish);
      grid.removeEventListener("touchcancel", cancel);
      grid.removeEventListener("contextmenu", preventNative);
      grid.removeEventListener("dragstart", preventNative);
      window.removeEventListener("blur", cancel);
    };
  }, [track, enabled]);
}
