"use client";

import { useEffect, useRef, useState } from "react";
import { Info, Volume2, VolumeX, X } from "lucide-react";
import {
  checkVideoFile, deleteVideo, readVideoDuration,
  type VideoInfo,
} from "./upload-video";
import { videoLimitError, type VideoLimit } from "./video-duration";
import styles from "./video-field.module.css";

/** What the form keeps about the video */
export type VideoValue = {
  position?: number;
  /** Local poster only. Never submit as a listing photo or send the object URL. */
  frame?: { url: string; time: number; file?: File };
  /** Keep the source for local recovery after conversion but before publication. */
  draftSource?: Omit<NonNullable<VideoValue["pending"]>, "url">;
  /** The video which is ready (uploaded and converted) or null */
  video: VideoInfo | null;
  /** The local file may be saved in the browser draft. Its URL is temporary. */
  pending?: {
    file: File;
    url: string;
    duration: number | null;
    hasAudio?: boolean;
    original?: File;
    soundError?: boolean;
  };
  /** The ad has a video which the owner wants taken off (edit only) */
  removed: boolean;
  /** An upload or the conversion is still running: the ad can not be sent yet */
  busy: boolean;
};

export const emptyVideoValue: VideoValue = { video: null, removed: false, busy: false };

export type VideoFieldProps = {
  maxSeconds: VideoLimit;
  value: VideoValue;
  onChange: (value: VideoValue) => void;
  disabled?: boolean;
  /** The id of the video the ad already has; a new one replaces it after the admin approves the change */
  savedVideoId?: string;
};

export function useVideoField({ maxSeconds, value, onChange, disabled = false, savedVideoId }: VideoFieldProps) {
  const [phase, setPhase] = useState<"checking" | "muting" | null>(null);
  const [restore, setRestore] = useState<VideoValue | null>(null);
  const [pickError, setPickError] = useState<{ message: string } | null>(null);
  const clearError = () => setPickError(null);
  const reportError = (message: string) => setPickError({ message });
  const controller = useRef<AbortController | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  useEffect(() => () => controller.current?.abort(), []);

  function update(patch: Partial<VideoValue>) { onChange({ ...valueRef.current, ...patch }); }

  // Wait for the seller's final sound choice before sending any media, also when signed in.
  async function pick(file?: File) {
    if (!file || disabled || controller.current) return;
    clearError();
    const problem = checkVideoFile(file);
    if (problem) { reportError(problem); return; }
    const abort = new AbortController();
    controller.current = abort;
    setPhase("checking");
    update({ busy: true });
    try {
      const [duration, hasAudio] = await Promise.all([
        readVideoDuration(file),
        import("./video-sound").then(media => media.hasAudio(file)).catch(() => undefined),
      ]);
      abort.signal.throwIfAborted();
      if (duration != null && duration > maxSeconds) throw new Error(videoLimitError(maxSeconds));
      const previous = valueRef.current.video;
      if (previous && previous.id !== savedVideoId) void deleteVideo(previous.id);
      if (previous && previous.id === savedVideoId) setRestore({ ...valueRef.current, frame: undefined, busy: false });
      update({ video: null, frame: undefined, draftSource: undefined, pending: { file, url: URL.createObjectURL(file), duration, hasAudio }, busy: false, removed: false });
    } catch (caught) {
      if (!abort.signal.aborted) reportError(caught instanceof Error ? caught.message : "Video açılmadı.");
      update({ busy: false });
    } finally {
      setPhase(null); controller.current = null;
    }
  }

  async function toggleSound() {
    const pending = value.pending;
    if (!pending || disabled || controller.current) return;
    clearError();
    if (pending.original || pending.soundError) {
      const file = pending.original ?? pending.file;
      update({ pending: { file, url: URL.createObjectURL(file), duration: pending.duration, hasAudio: pending.hasAudio } });
      return;
    }
    const abort = new AbortController();
    controller.current = abort;
    setPhase("muting");
    update({ busy: true, pending: { ...pending, soundError: true } });
    try {
      const { withoutAudio } = await import("./video-sound");
      const file = await withoutAudio(pending.file, abort.signal);
      abort.signal.throwIfAborted();
      if (checkVideoFile(file)) throw new Error();
      update({ busy: false, pending: { ...pending, original: pending.file, file, url: URL.createObjectURL(file) } });
    } catch {
      // Never silently submit the original sound after a failed or cancelled removal.
      update({ busy: false, pending: { ...pending, soundError: true } });
    } finally {
      setPhase(null); controller.current = null;
    }
  }

  function remove() {
    const current = value.video;
    if (current?.id && current.id === savedVideoId) setRestore({ ...value, frame: undefined });
    if (current && current.id !== savedVideoId) void deleteVideo(current.id);
    // A video which is already in the ad is taken off when the change is saved
    update({ video: null, frame: undefined, draftSource: undefined, pending: undefined, position: undefined, removed: Boolean(savedVideoId), busy: false });
    clearError();
  }

  const running = phase !== null;
  const video = value.video ?? (value.pending && {
    url: value.pending.url, duration: value.pending.duration, size_full: value.pending.file.size,
    poster_url: undefined, size_preview: undefined,
  });

  const feedback = <>
    {running && <div className={styles.busy} role="status">
      <span className={styles.spin}/>{phase === "checking" ? "Video yoxlanılır…" : "Səs silinir…"}
      <button type="button" onClick={() => controller.current?.abort()}><X size={15}/>Ləğv et</button>
    </div>}
    {!running && value.pending?.soundError && <p className={styles.error} role="alert">
      Səs silinmədi. Başqa video seçin və ya səsi saxlayın.
      <button type="button" className={styles.confirm} disabled={disabled} onClick={toggleSound}>Səsi saxla</button>
    </p>}
    {!video && !running && value.removed && <p className={styles.hint} style={{ marginLeft: 0 }}><Info size={16} />Elandakı video dəyişikliklər yadda saxlanılanda silinəcək.</p>}
    {!running && restore && <div className={styles.actions}><button type="button" disabled={disabled} onClick={() => {
      if (value.video && value.video.id !== savedVideoId) void deleteVideo(value.video.id);
      onChange(restore); setRestore(null); clearError();
    }}>Elandakı əvvəlki videonu bərpa et</button></div>}
  </>;
  const muted = !!value.pending?.original;
  const sound = value.pending && (value.pending.hasAudio === false
    ? <span className={styles.noSound} role="img" aria-label="Videoda səs yoxdur" title="Videoda səs yoxdur"><VolumeX size={16}/></span>
    : <button type="button" role="switch" aria-label="Videonun səsi" aria-checked={!muted}
          className={styles.audio} disabled={disabled || running} onClick={toggleSound}
          title={muted ? "Səsi bərpa et" : value.pending.soundError ? "Səsi saxla" : "Səsi sil"}>
          {muted ? <VolumeX aria-hidden="true"/> : <Volume2 aria-hidden="true"/>}
        </button>);
  return { pick, remove, video, sound, feedback, running, pickError, clearError, reportError };
}
