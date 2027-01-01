"use client";

import { useEffect, useRef } from "react";
import type { ListingVideo } from "./data";
import { observePreview } from "./listing-preview-playback";
import "./listing-video.css";

export function AutoplayPreview({ video }: { video: ListingVideo }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (element) return observePreview(element);
  }, [video.previewUrl]);
  return <video ref={ref} className="listing-video-preview" src={video.previewUrl} poster={video.posterUrl} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} />;
}
