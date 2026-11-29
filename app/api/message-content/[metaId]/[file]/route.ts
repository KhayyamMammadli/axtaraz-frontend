import { cookies } from "next/headers";
import { AXTAR_API_BASE_URL } from "@/features/axtar-api";
import { sessionCookie } from "@/features/auth/server-session";
import { isMessageContentFile } from "@/features/messages/media";

const privateHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Content-Security-Policy": "sandbox; default-src 'none'",
};

export async function GET(request: Request, { params }: { params: Promise<{ metaId: string; file: string }> }) {
  const { metaId, file } = await params;
  if (!/^[1-9]\d*$/.test(metaId) || !isMessageContentFile(file)) {
    return new Response(null, { status: 404, headers: privateHeaders });
  }

  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return new Response(null, { status: 401, headers: privateHeaders });

  const range = request.headers.get("range");
  try {
    const upstream = await fetch(new URL(`message-content/${metaId}/${encodeURIComponent(file)}`, AXTAR_API_BASE_URL), {
      headers: { Authorization: `Bearer ${token}`, ...(range ? { Range: range } : {}) },
      cache: "no-store",
      redirect: "error",
      signal: request.signal,
    });
    const headers = new Headers(privateHeaders);
    for (const header of ["Accept-Ranges", "Content-Range"]) {
      const value = upstream.headers.get(header);
      if (value) headers.set(header, value);
    }

    if (!upstream.ok) {
      await upstream.body?.cancel();
      const status = [401, 403, 404, 416, 429].includes(upstream.status) ? upstream.status : 502;
      return new Response(null, { status, headers });
    }

    const type = upstream.headers.get("content-type") ?? "application/octet-stream";
    const mime = type.split(";")[0].trim().toLowerCase();
    const inline = mime.startsWith("audio/") || (mime.startsWith("image/") && mime !== "image/svg+xml") || mime === "video/mp4";
    headers.set("Content-Type", inline ? type : "application/octet-stream");
    headers.set("Content-Disposition", `${inline ? "inline" : "attachment"}; filename="${file}"`);
    const length = upstream.headers.get("content-length");
    if (length && !upstream.headers.has("content-encoding")) headers.set("Content-Length", length);
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return new Response(null, { status: 502, headers: privateHeaders });
  }
}
