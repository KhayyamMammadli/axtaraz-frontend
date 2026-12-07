/** Runs once when the Next.js server starts (before the first request) */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { forwardClientIp } = await import("@/features/forward-client-ip");
  forwardClientIp();
}
