"use client";

import { useId } from "react";
import styles from "./vip-gem.module.css";
import { useInViewMotion } from "./in-view-motion";

const gemShape = "M6 3h12l4.5 6L12 21.5 1.5 9Z";

/**
 * The gold VIP gem (it was a glyph of the Font Awesome icon font, loaded from cdnjs only for a few icons).
 * The light band sweeping over it moves with transform, so the animation runs on the compositor.
 */
export function VipGem() {
  const id = useId();
  const clipId = `${id}-gem`;
  const ref = useInViewMotion<SVGSVGElement>();

  return (
    <svg ref={ref} className={styles.gem} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={clipId}>
          <path d={gemShape} />
        </clipPath>
      </defs>
      <path d={gemShape} fill="#ffbc29" />
      <path d="M1.5 9h21M9.5 3 7.5 9 12 21.5 16.5 9l-2-6" fill="none" stroke="#fff1bd" strokeWidth="1.1" strokeLinejoin="round" />
      <g clipPath={`url(#${clipId})`}>
        <g transform="skewX(-18)">
          <rect className={styles.shine} x="-6" y="0" width="5" height="24" fill="#fff6cf" opacity=".9" />
        </g>
      </g>
    </svg>
  );
}
