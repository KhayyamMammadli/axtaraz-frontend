import { webAddress } from "../web-address";
import { bakuTimestamp } from "./business-time";
import type { ExtraRow, Picture } from "./business-form";
import { businessPhoneNumber } from "./business-contact";

export function pictureKey(picture: Picture) {
  const file = picture.file;
  return file ? JSON.stringify([file.name, file.size, file.lastModified]) : picture.id;
}

export function externalLink(value: string, video = false) {
  const url = webAddress(value);
  if (!url || url.protocol !== "https:" || url.port) return;
  if (!video) return url.href;
  const host = url.hostname.replace(/^www\./, "");
  const code = host === "youtu.be" ? url.pathname.slice(1) :
    host === "youtube.com" ? (url.pathname === "/watch" ? url.searchParams.get("v") : url.pathname.match(/^\/shorts\/([\w-]+)$/)?.[1]) : "";
  if (code && /^[\w-]{11}$/.test(code)) return "https://www.youtube.com/watch?v=" + code;
  if (host === "vimeo.com" && /^\/\d+$/.test(url.pathname)) return "https://vimeo.com" + url.pathname;
}

export function sectionIssue(key: string, row: ExtraRow) {
  if (key === "branches" && row.phone && !businessPhoneNumber(row.phone)) return "Filialın telefon nömrəsini yoxlayın.";
  if (key === "partners" && row.link && !externalLink(row.link)) return "Tərəfdaşın linki https:// ilə başlamalıdır.";
  if (key === "partners" && row.consent === false) return "Tərəfdaşın adını göstərmək üçün razılığını təsdiqləyin.";
  if (key === "videos" && !externalLink(row.detail, true)) return "YouTube və ya Vimeo videosunun linkini yoxlayın.";
  if (key === "events" && (!Number.isFinite(bakuTimestamp(row.detail)) || (row.end && !(bakuTimestamp(row.end) > bakuTimestamp(row.detail)))))
    return "Tədbirin bitmə vaxtı başlanğıcdan sonra olmalıdır.";
}

export function eventGroups(rows: ExtraRow[], now: number) {
  const events = rows.filter(row => row.title.trim() && !sectionIssue("events", row))
    .sort((a,b) => a.detail.localeCompare(b.detail));
  const finished = (row: ExtraRow) => bakuTimestamp(row.end || row.detail) <= now;
  return [
    { title: "Qarşıdakı və davam edən tədbirlər", rows: events.filter(row => !finished(row)) },
    { title: "Keçmiş tədbirlər", rows: events.filter(finished).reverse() },
  ];
}
