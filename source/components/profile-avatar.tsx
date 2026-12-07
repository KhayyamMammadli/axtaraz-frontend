"use client";

import { useState } from "react";
import { UserRound } from "lucide-react";
import { profileLogoSources } from "@/features/auth/types";

export function ProfileAvatar({ src, size, alt = "" }: { src?: string | null; size: number; alt?: string }) {
  const [failed, setFailed] = useState<{ src: string; count: number }>();
  const index = failed && failed.src === src ? failed.count : 0;
  const sources = src ? [...new Set([...profileLogoSources(src), "/api/auth/profile/image"])] : [];
  const image = sources[index];
  return image && src
    ? <img key={image} src={image} alt={alt} onError={() => setFailed({ src, count: index + 1 })}/>
    : <UserRound size={size} aria-hidden={!alt} aria-label={alt || undefined}/>;
}
