/**
 * The ip of the visitor of this Next.js server, as the backends (api.axtar.az, search.axtar.az) must see it.
 *
 * X-Real-IP first (nginx in front of the site sets it to $remote_addr), then the last entry of X-Forwarded-For:
 * the last one is added by the nearest proxy (nginx `$proxy_add_x_forwarded_for`, or Next itself with the socket
 * address), the first ones can be typed by anybody. "::ffff:1.2.3.4" (IPv4 on an IPv6 socket) becomes "1.2.3.4".
 */
export function clientIp(headers: Headers): string | undefined {
  const real = headers.get("x-real-ip")?.trim();
  const forwarded = headers.get("x-forwarded-for")?.split(",").map((item) => item.trim()).filter(Boolean).pop();
  const ip = (real || forwarded || "").replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/, "");
  return /^[0-9a-fA-F:.]{2,45}$/.test(ip) ? ip : undefined;
}
