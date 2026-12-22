"use client";

import { useId } from "react";
import styles from "./premium-crown.module.css";
import { useInViewMotion } from "./in-view-motion";

const crownShape = "M3.2 7.6 8 11.2l4-5.6 4 5.6 4.8-3.6L19 16H5Z";

export function PremiumCrown() {
  const id = useId();
  const gradientId = `${id}-gold`;
  const clipId = `${id}-clip`;
  const gold = `url(#${gradientId})`;
  const ref = useInViewMotion<HTMLSpanElement>();

  return (
    <span ref={ref} className={styles.crown} aria-hidden="true">
      <svg viewBox="0 0 24 20" focusable="false">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff0a8" />
            <stop offset=".45" stopColor="#ffc533" />
            <stop offset="1" stopColor="#ff9a1a" />
          </linearGradient>
          <clipPath id={clipId}>
            <path d={crownShape} />
            <rect x="5" y="17.2" width="14" height="2.2" rx="1.1" />
          </clipPath>
        </defs>
        <path d={crownShape} fill={gold} stroke={gold} strokeWidth="1" strokeLinejoin="round" />
        <rect x="5" y="17.2" width="14" height="2.2" rx="1.1" fill={gold} />
        <g clipPath={`url(#${clipId})`}>
          <polygon className={styles.shine} points="0,3 4,3 0,20 -4,20" fill="#fff" opacity=".85" />
        </g>
        <circle className={styles.dot} cx="2.6" cy="5.2" r="2.1" />
        <circle className={styles.dot} cx="12" cy="2.6" r="2.1" />
        <circle className={styles.dot} cx="21.4" cy="5.2" r="2.1" />
        {/* The lit dots fade in and out over the orange ones (opacity, not fill: a compositor animation) */}
        <circle className={styles.glow} cx="2.6" cy="5.2" r="2.1" />
        <circle className={`${styles.glow} ${styles.centerDot}`} cx="12" cy="2.6" r="2.1" />
        <circle className={`${styles.glow} ${styles.lastDot}`} cx="21.4" cy="5.2" r="2.1" />
      </svg>
    </span>
  );
}
