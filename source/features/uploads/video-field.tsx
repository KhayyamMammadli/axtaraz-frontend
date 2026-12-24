"use client";

import { useEffect, useRef, useState } from "react";
import { Film, Info, Trash2, UploadCloud, X } from "lucide-react";
import {
  checkVideoFile, deleteVideo, formatBytes, maxVideoSeconds, readVideoDuration, setVideoAutoplay,
  uploadVideo, videoAccept, VideoUploadError, type VideoInfo, type VideoPhase,
} from "./upload-video";
import { VideoCameraButton } from "./video-camera-button";
import styles from "./video-field.module.css";

/** What the form keeps about the video */
export type VideoValue = {
  /** The video which is ready (uploaded and converted) or null */
  video: VideoInfo | null;
  /** Allow the preview to play by itself in the lists */
  autoplay: boolean;
  /** The ad has a video which the owner wants taken off (edit only) */
  removed: boolean;
  /** An upload or the conversion is still running: the ad can not be sent yet */
  busy: boolean;
};

export const emptyVideoValue: VideoValue = { video: null, autoplay: false, removed: false, busy: false };

type Props = {
  value: VideoValue;
  onChange: (value: VideoValue) => void;
  disabled?: boolean;
  /** Edit form: the id of the ad; the autoplay checkbox of an unchanged video is saved at once (no admin check) */
  listingId?: number;
  /** The id of the video the ad already has; a new one replaces it after the admin approves the change */
  savedVideoId?: string;
  /** The ad is premium now (the autoplay works only then) */
  premium?: boolean;
};

export function VideoField({ value, onChange, disabled = false, listingId, savedVideoId, premium = false }: Props) {
  const [phase, setPhase] = useState<VideoPhase | null>(null);
  const [percent, setPercent] = useState(0);
  const [fileName, setFileName] = useState("");
  const [retryNote, setRetryNote] = useState("");
  const [restore, setRestore] = useState<VideoValue | null>(null);
  const [cancelledFile, setCancelledFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [savedNote, setSavedNote] = useState("");
  const controller = useRef<AbortController | null>(null);
  const startedId = useRef<string | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const inputRef = useRef<HTMLInputElement>(null);

  // The page is left in the middle of an upload: the unfinished upload stops and is removed
  useEffect(() => () => {
    controller.current?.abort();
    if (startedId.current) void deleteVideo(startedId.current);
  }, []);

  function update(patch: Partial<VideoValue>) { onChange({ ...valueRef.current, ...patch }); }

  async function pick(file?: File) {
    if (!file || disabled || controller.current) return;
    const previousName = fileName;
    setRetryNote("");
    setCancelledFile(null);
    setError(""); setSavedNote("");
    const problem = checkVideoFile(file);
    if (problem) { setError(problem); return; }

    const abort = new AbortController();
    controller.current = abort;
    startedId.current = null;
    setFileName(file.name); setPercent(0); setPhase("uploading");
    update({ busy: true });
    try {
      const seconds = await readVideoDuration(file);
      abort.signal.throwIfAborted();
      if (seconds !== null && seconds > maxVideoSeconds) throw new VideoUploadError("Video 1 dəqiqədən uzun ola bilməz.");
      const video = await uploadVideo(file, {
        signal: abort.signal, browserDuration: seconds,
        onRetry: (part, remaining) => setRetryNote(`${part}-ci hissə yenidən göndərilir. Qalan cəhd: ${remaining}`),
        onProgress: (next, current) => { setRetryNote(""); setPercent(next); setPhase(current); },
        onStarted: id => { startedId.current = id; },
      });
      // The earlier unsaved video of this form is not needed any more
      const previous = valueRef.current.video;
      if (previous && previous.id !== savedVideoId) void deleteVideo(previous.id);
      if (previous && previous.id === savedVideoId) setRestore({ ...valueRef.current, busy: false });
      startedId.current = null;
      update({ video: video, busy: false, removed: false });
    } catch (caught) {
      const aborted = caught instanceof DOMException && caught.name === "AbortError";
      if (startedId.current) { void deleteVideo(startedId.current); startedId.current = null; }
      setFileName(previousName);
      if (aborted) setCancelledFile(file);
      if (!aborted) setError(caught instanceof VideoUploadError || caught instanceof Error ? caught.message : "Video yüklənmədi.");
      update({ busy: false });
    } finally {
      setPhase(null); controller.current = null;
    }
  }

  function cancel() { controller.current?.abort(); }

  function remove() {
    const current = value.video;
    if (current?.id && current.id === savedVideoId) setRestore(value);
    if (current && current.id !== savedVideoId) void deleteVideo(current.id);
    // A video which is already in the ad is taken off when the change is saved
    update({ video: null, autoplay: false, removed: Boolean(savedVideoId), busy: false });
    setSavedNote(""); setError("");
  }

  async function toggleAutoplay(next: boolean) {
    setSavedNote(""); setError("");
    update({ autoplay: next });
    // The video of the ad did not change: only the checkbox is saved, at once and without the admin
    if (listingId && savedVideoId && value.video?.id === savedVideoId) {
      try {
        await setVideoAutoplay(listingId, next);
        setSavedNote("Seçim yadda saxlanıldı.");
      } catch (caught) {
        update({ autoplay: !next });
        setError(caught instanceof Error ? caught.message : "Seçim saxlanılmadı.");
      }
    }
  }

  const running = phase !== null;
  const video = value.video;

  return <>
    {!video && !running && <label className={styles.drop} onDragOver={event => event.preventDefault()} onDrop={event => { event.preventDefault(); void pick(event.dataTransfer.files[0]); }}>
      <UploadCloud size={31} />
      <strong>{value.removed ? "Yeni video əlavə edin" : "Video əlavə edin"}</strong>
      <span>Telefonla çəkilən MP4, MOV, WebM, 3GP · maksimum 1 dəqiqə · maksimum 100 MB<br />Video avtomatik kiçildilir və səssiz saxlanılır</span>
      <input ref={inputRef} type="file" accept={videoAccept} disabled={disabled} onChange={event => { void pick(event.target.files?.[0]); event.target.value = ""; }} />
    </label>}
    {!video && !running && <VideoCameraButton className={styles.record} disabled={disabled} onVideo={file => void pick(file)} />}

    {running && <div className={styles.card}>
      <div className={styles.player}><Film size={44} color="#6d788d" /></div>
      <div className={styles.meta}>
        <strong>{fileName}</strong>
        {phase === "uploading" ? <>
          <div className={styles.progress} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} aria-label="Video yüklənir"><i style={{ width: `${percent}%` }} /></div>
          <div className={styles.progressText}><span>Video yüklənir…</span><span>{percent}%</span></div>
        </> : <div className={styles.busy} role="status"><span className={styles.spin} />Video emal olunur (kiçildilir, səs silinir). Bu bir neçə dəqiqə çəkə bilər…</div>}
        {retryNote && <small role="status">{retryNote}</small>}
        <small>Yükləmə bitənə qədər bu səhifəni bağlamayın.</small>
        <div className={styles.actions}><button type="button" onClick={cancel}><X size={15} />Ləğv et</button></div>
      </div>
    </div>}

    {video && !running && <div className={styles.card}>
      <div className={styles.player}>{video.url ? <video src={video.url} poster={video.poster_url ?? undefined} controls muted playsInline preload="metadata" /> : <Film size={44} color="#6d788d" />}</div>
      <div className={styles.meta}>
        <strong>{fileName || "Video"} hazırdır</strong>
        <small>{video.duration ? `Müddət: ${Math.round(video.duration)} san` : ""}{video.size_full ? ` · ${formatBytes(video.size_full)} (siyahı üçün 10 san: ${video.size_preview ? formatBytes(video.size_preview) : "—"})` : ""}</small>
        <small>Video səssiz saxlanılır və elanın içində «Videoya bax» düyməsi ilə göstəriləcək.</small>
        <div className={styles.actions}>
          <button type="button" onClick={remove} disabled={disabled}><Trash2 size={15} />Videonu sil</button>
          <button type="button" onClick={() => inputRef.current?.click()} disabled={disabled}><UploadCloud size={15} />Başqa video seç</button>
          <VideoCameraButton disabled={disabled} onVideo={file => void pick(file)} />
          <input ref={inputRef} type="file" hidden accept={videoAccept} disabled={disabled} onChange={event => { void pick(event.target.files?.[0]); event.target.value = ""; }} />
        </div>
      </div>
    </div>}

    {!video && !running && value.removed && <p className={styles.hint} style={{ marginLeft: 0 }}><Info size={16} />Elandakı video dəyişikliklər yadda saxlanılanda silinəcək.</p>}
    {!running && cancelledFile && <div className={styles.actions}><button type="button" disabled={disabled} onClick={() => void pick(cancelledFile)}>{cancelledFile.name} · Yenidən yüklə</button></div>}
    {!running && restore && <div className={styles.actions}><button type="button" disabled={disabled} onClick={() => {
      if (video && video.id !== savedVideoId) void deleteVideo(video.id);
      onChange(restore); setRestore(null); setFileName(""); setError(""); setCancelledFile(null);
    }}>Elandakı əvvəlki videonu bərpa et</button></div>}
    {error && <p className={styles.error} role="alert">{error}</p>}

    {(video || savedVideoId) && !value.removed && <div className={styles.autoplay}>
      <p className={styles.hint}>Yalnız Premium elanlarda videonun ilk 10 saniyəsi səssiz oynadılır.</p>
      <label className={styles.check}>
        <input type="checkbox" checked={value.autoplay} disabled={disabled || running || !video} onChange={event => void toggleAutoplay(event.target.checked)} />
        <span>Avtomatik oynat<span className={styles.premiumNote}>Premium elan</span></span>
      </label>
      <p className={styles.hint}><Info size={16} style={{ flex: "none", marginTop: 2 }} /><span>
        <b>Bu nə üçündür?</b> Seçsəniz, <b>Premium</b> elanınızın videosunun ilk 10 saniyəsi axtarış, kateqoriya və digər siyahılarda <b>səssiz və təkrarlanan</b> şəkildə öz-özünə oynayacaq, elanınız daha çox diqqət çəkəcək.
        Seçim yalnız elan <b>Premium</b> olduqda işləyir{premium ? " (elanınız hazırda Premiumdur)" : ""}; siz Premiuma keçəndə avtomatik qüvvəyə minir.
        {listingId ? " Bu seçimin dəyişməsi admin təsdiqi tələb etmir, dərhal tətbiq olunur." : ""}
      </span></p>
      {savedNote && <p className={styles.saved}>✓ {savedNote}</p>}
    </div>}
  </>;
}
