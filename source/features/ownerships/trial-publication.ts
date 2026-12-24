import { loadTrial, saveTrial } from "./business-form-store";
import { restoreTrial, type Trial } from "./package-trial-data";
import type { PageRef } from "./trial-page";

const storage = (ref: PageRef) => "published:" + ref.id + ":" + ref.version;
export async function loadPublished(ref: PageRef) {
  const saved = restoreTrial(await loadTrial(storage(ref)));
  if (!saved) throw new Error("Saxlanmış profil açılmadı.");
  return saved.trial;
}

// Write the files first. A failed or stale membership update cannot replace a published page.
export async function publishSnapshot(
  trial: Trial,
  previous: PageRef | undefined,
  commit: (ref: PageRef) => string | undefined,
) {
  const ref = { id: previous?.id ?? crypto.randomUUID(), version: crypto.randomUUID(), slogan: trial.slogan.trim() };
  try {
    await saveTrial(storage(ref), { trial });
    const issue = commit(ref);
    const obsolete = issue ? ref : previous;
    if (obsolete) await saveTrial(storage(obsolete), null).catch(() => {});
    return issue;
  } catch {
    return "Biznes məlumatları saxlanılmadı. Brauzerdə boş yeri yoxlayın.";
  }
}
