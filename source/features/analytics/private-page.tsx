import type { ReactNode } from "react";

/**
 * Personal pages: Webvisor of Yandex Metrica records the text, pictures and fields inside `ym-hide-content` only as
 * blurred random characters. The wrapper makes no box of its own, so the layout of the page does not change.
 */
export function PrivatePage({ children }: { children: ReactNode }) {
  return <div className="ym-hide-content" style={{ display: "contents" }}>{children}</div>;
}
