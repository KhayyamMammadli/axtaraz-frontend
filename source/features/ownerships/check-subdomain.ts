export async function checkBusinessSubdomain(subdomain: string, signal?: AbortSignal) {
  const response = await fetch("/api/ownerships/check-subdomain", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ subdomain }),
    signal,
  });
  const payload = await response.json();
  if (!response.ok || typeof payload.available !== "boolean") {
    throw new Error(payload.message || "Subdomen yoxlanmadı. Yenidən cəhd edin.");
  }
  return payload as { available: boolean; message: string };
}
