import { cookies } from "next/headers";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { sessionCookie } from "@/features/auth/server-session";
import { isMessageContentFile } from "@/features/messages/media";

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "sandbox; default-src 'none'",
};

/**
 * Image of a support message, read from the api's private storage with the customer's token
 * (api: GET support-content/{ticket}/{file}, only for the customer of the ticket).
 */
export async function GET(request: Request, { params }: { params: Promise<{ ticketId: string; file: string }> }) {
  const { ticketId, file } = await params;
  if (!/^[1-9]\d*$/.test(ticketId) || !isMessageContentFile(file)) {
    return new Response(null, { status: 404, headers: privateHeaders });
  }

  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return new Response(null, { status: 401, headers: privateHeaders });

  try {
    const upstream = await fetch(new URL(`support-content/${ticketId}/${encodeURIComponent(file)}`, AXTAR_API_BASE_URL), {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      redirect: "error",
      signal: request.signal,
    });
    const headers = new Headers(privateHeaders);

    if (!upstream.ok) {
      await upstream.body?.cancel();
      const status = [401, 403, 404, 429].includes(upstream.status) ? upstream.status : 502;
      return new Response(null, { status, headers });
    }

    const type = upstream.headers.get("content-type") ?? "application/octet-stream";
    const mime = type.split(";")[0].trim().toLowerCase();
    const inline = mime.startsWith("image/") && mime !== "image/svg+xml";
    headers.set("Content-Type", inline ? type : "application/octet-stream");
    headers.set("Content-Disposition", `${inline ? "inline" : "attachment"}; filename="${file}"`);
    const length = upstream.headers.get("content-length");
    if (length && !upstream.headers.has("content-encoding")) headers.set("Content-Length", length);
    return new Response(upstream.body, { status: 200, headers });
  } catch {
    return new Response(null, { status: 502, headers: privateHeaders });
  }
}
