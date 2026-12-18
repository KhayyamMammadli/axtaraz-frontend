const networks = {
  instagram: { label: "Instagram", base: "https://www.instagram.com/" },
  tiktok: { label: "TikTok", base: "https://www.tiktok.com/@" },
  linkedin: { label: "LinkedIn", base: "https://www.linkedin.com/company/" },
  facebook: { label: "Facebook", base: "https://www.facebook.com/" },
  x: { label: "X", base: "https://x.com/" },
  youtube: { label: "YouTube", base: "https://www.youtube.com/@" },
} as const;

type Network = keyof typeof networks;

export function socialLink(key: Network, raw?: string | null) {
  if (typeof raw !== "string") return;
  const value = raw.trim();
  if (!value || /[\s\\]/.test(value)) return;
  const { base } = networks[key];
  const domain = new URL(base).hostname.replace(/^www\./, "");
  const hosts = key === "x" ? [domain, "twitter.com"] : [domain];
  const handle = value.replace(/^@/, "");
  const short = /^[a-zA-Z0-9_][a-zA-Z0-9._-]*$/.test(handle)
    && !hosts.some(host => handle.toLowerCase() === host || handle.toLowerCase().endsWith("." + host));
  try {
    const url = new URL(short ? base + handle : /^https?:\/\//i.test(value) ? value : "https://" + value);
    const hostname = url.hostname.replace(/^(?:www|m|mobile)\./, "");
    const regionalLinkedin = key === "linkedin" && /^[a-z]{2}\.linkedin\.com$/.test(hostname);
    if (url.username || url.password || url.port || (!hosts.includes(hostname) && !regionalLinkedin)) return;
    const path = decodeURIComponent(url.pathname);
    if (!path.slice(1) || /[\s\\?#]/.test(path) ||
      /^\/(?:share|sharer|redirect|login|intent|l\.php|watch|shorts|reel|reels|stories|accounts)(?:[./]|$)/i.test(path)) return;
    if (key === "tiktok" && !/^\/@[a-zA-Z0-9_][a-zA-Z0-9._]{0,23}\/?$/.test(path)) return;
    if (key === "instagram" && !/^\/[a-zA-Z0-9._]{1,30}\/?$/.test(path)) return;
    if (key === "x" && !/^\/[a-zA-Z0-9_]{1,15}\/?$/.test(path)) return;
    if (key === "linkedin" && !/^\/(?:in|school|company|showcase)\/[^/]+\/?$/.test(path)) return;
    if (key === "youtube" && !/^\/(?:@|channel\/|c\/|user\/)[^/]+\/?$/.test(path)) return;
    // Keep only the numeric Facebook profile identifier, never tracking or return parameters.
    if (key === "facebook" && path.toLowerCase() === "/profile.php") {
      const ids = url.searchParams.getAll("id");
      if (ids.length !== 1 || !/^\d+$/.test(ids[0])) return;
      url.search = "id=" + ids[0];
    } else {
      url.search = "";
    }
    url.hash = "";
    url.protocol = "https:";
    return url.href;
  } catch {
    return;
  }
}

export function businessSocialLinks(values?: Record<string, string | null> | null) {
  return (Object.keys(networks) as Network[]).flatMap(key => {
    const href = socialLink(key, values?.[key]);
    return href ? [{ label: networks[key].label, href }] : [];
  });
}
