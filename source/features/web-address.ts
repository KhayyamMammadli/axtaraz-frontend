/** Parse public web addresses only. Callers decide whether to allow local paths or HTTP. */
export function webAddress(value: unknown, base?: string): URL | undefined {
  if (typeof value !== "string" || !value.trim() || /[\u0000-\u001f\u007f\\]/.test(value)) return;
  try {
    const url = new URL(value, base);
    if (url.username || url.password) return;
    if (url.protocol === "https:" || url.protocol === "http:") return url;
  } catch {
    return;
  }
}
