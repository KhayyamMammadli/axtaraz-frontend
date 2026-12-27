import { accountJson } from "@/features/auth/account-scope";
import { startTrace } from "@/features/uploads/use-upload-trace";
import { uploadImage } from "@/features/uploads/upload-image";
import type { Ownership } from "./api";
import { profileBody, rowsBody, sectionTitle, type Change, type FormState, type Picture } from "./business-form";
import { loadOwnerPage, saveSection, type OwnerPage, type SectionKey } from "./page-api";
import { pictureKey } from "./section-options";

/** Uploads new files to one trace, each file once; a saved picture keeps its path */
function uploader(progress: (text: string) => void) {
  const names = new Map<string, string>();
  let trace: string | undefined;
  return {
    trace: () => trace,
    async name(picture: Picture) {
      if (!picture.file) return picture.id;
      const key = pictureKey(picture);
      const known = names.get(key);
      if (known) return known;
      trace ??= await startTrace();
      progress("Şəkil yüklənir: " + picture.name);
      const name = await uploadImage(trace, picture.file).catch(error => {
        throw new Error(picture.name + ": " + (error instanceof Error ? error.message : "Şəkil yüklənmədi."));
      });
      names.set(key, name);
      return name;
    },
  };
}

/** Sends the whole list of a section; it is shown after the admin approves it */
export async function submitSection(id: number, key: SectionKey, form: FormState, progress: (text: string) => void) {
  const upload = uploader(progress);
  const pictures = new Map([...form.pictures.gallery, ...form.photos].map(item => [pictureKey(item), item]));
  const rows = [];
  for (const row of rowsBody(key, form)) {
    const picture = typeof row.image === "string" ? pictures.get(row.image) : undefined;
    rows.push({ ...row, image: picture ? await upload.name(picture) : undefined });
  }
  progress(sectionTitle(key) + " göndərilir…");
  try {
    return await saveSection(id, key, rows, upload.trace());
  } catch (error) {
    throw new Error(sectionTitle(key) + ": " + (error instanceof Error ? error.message : "saxlanmadı."));
  }
}

export type OwnerRecord = Ownership & { subdomain?: string | null };

/** The owner's own record: unlike the public profile it has the hidden numbers and the file paths, in any status */
export async function loadRecord(id: number, signal?: AbortSignal): Promise<{ source: OwnerRecord; page: OwnerPage }> {
  const [{ response, payload }, page] = await Promise.all([
    accountJson("/api/my/ownerships/" + id + "?view=edit", { signal: signal ?? AbortSignal.timeout(12000) }),
    loadOwnerPage(id, signal),
  ]);
  if (!response.ok || payload?.success !== true || payload.data?.id !== id || typeof payload.data.title !== "string") {
    throw new Error(payload?.message || "Biznes məlumatları yüklənmədi.");
  }
  return { source: payload.data, page };
}

export async function submitProfile(id: number, changes: Change[], form: FormState, socials: boolean, updatedAt: string | null | undefined, progress: (text: string) => void) {
  const fresh = await loadRecord(id);
  if (updatedAt && fresh.source.updated_at !== updatedAt) {
    throw new Error("Məlumatlar başqa yerdə dəyişib. Səhifəni yeniləyib düzəlişləri yenidən yoxlayın.");
  }
  const changed = new Set(changes.map(item => item.field));
  const upload = uploader(progress);
  const images: Record<string, unknown> = {};
  if (changed.has("logo") && form.pictures.logo[0]) images.main_image = await upload.name(form.pictures.logo[0]);
  if (changed.has("cover")) images.cover_image = form.pictures.cover[0] ? await upload.name(form.pictures.cover[0]) : null;
  if (changed.has("gallery")) {
    const gallery: string[] = [];
    for (const picture of form.pictures.gallery) gallery.push(await upload.name(picture));
    images.images = gallery;
  }
  const { response, payload } = await accountJson("/api/my/ownerships/" + id, {
    method: "PUT", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(60000),
    body: JSON.stringify({
      ...profileBody(form, socials), ...images, ...(upload.trace() ? { trace_id: upload.trace() } : {}),
      ...(changed.has("subdomain") ? { subdomain: form.data.subdomain.trim().toLowerCase() } : {}),
    }),
  });
  if (!response.ok || payload?.success !== true) throw new Error(payload?.message || "Göndərilmə təsdiqlənmədi. Biznesin statusunu yoxlayın.");
}
