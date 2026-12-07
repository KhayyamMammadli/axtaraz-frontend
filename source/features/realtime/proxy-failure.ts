type Fields = Record<string, unknown>;

const record = (value: unknown): Fields | null => value && typeof value === "object" && !Array.isArray(value) ? value as Fields : null;

/**
 * Body of a failed upstream answer for the browser (server proxies of my/messages, my/notifications, my/support):
 * the message, the validation errors and - so the composer can show its countdown / block reason - the flood
 * `penalty {kind, level, seconds, until}` of a 429 and the `restricted {reason, until}` of a 403.
 */
export function failureBody(payload: unknown, status: number, serviceMessage: string) {
  const root = record(payload) ?? {};
  const data = record(root.data);
  const penalty = record(root.penalty) ?? record(data?.penalty);
  const restricted = record(root.restricted) ?? record(data?.restricted);
  return {
    success: false,
    message: status >= 500 ? serviceMessage : typeof root.message === "string" && root.message ? root.message : "Sorğu tamamlanmadı.",
    errors: root.errors,
    ...(penalty ? { penalty: { kind: penalty.kind, level: penalty.level, seconds: penalty.seconds, until: penalty.until } } : {}),
    ...(restricted ? { restricted: { reason: restricted.reason, until: restricted.until } } : {}),
  };
}

/** Upstream statuses that are passed to the browser as they are; anything else becomes 502 */
export function failureStatus(upstream: Response) {
  return upstream.ok ? 422 : [400, 401, 403, 404, 409, 413, 422, 429].includes(upstream.status) ? upstream.status : 502;
}
