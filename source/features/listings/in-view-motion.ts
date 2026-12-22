"use client";

import { useEffect, useRef } from "react";

/**
 * Looping icon animations (premium crown, VIP gem) run only while the icon is on the screen. A feed has dozens of
 * premium cards; SVG child animations are painted on the main thread, so 25 always-running crowns kept it busy for
 * seconds (PageSpeed "Minimize main-thread work"). One shared observer sets `data-motion` on the visible icons.
 */
let observer: IntersectionObserver | undefined;

function shared() {
  observer ??= new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) entry.target.setAttribute("data-motion", "");
      else entry.target.removeAttribute("data-motion");
    }
  }, { rootMargin: "64px 0px" });
  return observer;
}

export function useInViewMotion<T extends Element>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (!window.IntersectionObserver) {
      element.setAttribute("data-motion", "");
      return;
    }
    const io = shared();
    io.observe(element);
    return () => io.unobserve(element);
  }, []);
  return ref;
}
