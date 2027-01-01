import { useEffect, useReducer } from "react";
import { inspectPhoto, photoWarnings, type PhotoCheck } from "./photo-check";

const checked = new WeakMap<File, PhotoCheck>();
const pending = new WeakMap<File, Promise<PhotoCheck>>();

export function usePhotoChecks(items: readonly { file?: File }[]) {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    let cancelled = false;
    // Decode one file at a time, even for a full 40-photo gallery.
    async function run() {
      for (const { file } of items) {
        if (!file || checked.has(file)) continue;
        const task = pending.get(file) ?? inspectPhoto(file);
        pending.set(file, task);
        const result = await task;
        pending.delete(file);
        if (cancelled) return;
        checked.set(file, result);
        refresh();
      }
    }
    void run();
    return () => { cancelled = true; };
  }, [items]);
  return photoWarnings(items.map(({ file }) => file && checked.get(file)));
}
