import { useEffect, useRef, useState } from "react";
import { CircleAlert, Images, Play, Plus, Trash2, X } from "lucide-react";
import { CameraButton } from "@/features/uploads/camera-button";
import { VideoFramePicker } from "@/features/uploads/video-frame-picker";
import { VideoCameraButton } from "@/features/uploads/video-camera-button";
import { checkVideoFile, isVideoCandidate, videoAccept } from "@/features/uploads/video-contract";
import { deleteVideo } from "@/features/uploads/upload-video";
import { useVideoField, type VideoFieldProps } from "@/features/uploads/video-field";
import { videoIndex } from "@/features/uploads/media-order";
import { ListingPhotoGrid, PositionControls } from "@/features/uploads/photo-editor";
import { listingMediaCount, MAX_LISTING_PHOTOS } from "./listing-media";
import type { useListingPhotos } from "./use-listing-photos";
import styles from "./listing-photo-editor.module.css";

type VideoAction = { kind: "record"; start: () => void } | { kind: "replace"; file: File } | { kind: "remove" };

function VideoConfirmation({ action, cancel, confirm }: { action: VideoAction; cancel: () => void; confirm: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const record = action.kind === "record";
  const remove = action.kind === "remove";
  return <dialog className={styles.confirm} ref={dialog} aria-labelledby="video-confirm-title"
    onCancel={cancel} onClick={e => { if (e.target === dialog.current) cancel(); }}>
    <div>
      <h3 id="video-confirm-title">{record ? "Yeni video çəkilsin?" : remove ? "Video silinsin?" : "Video dəyişdirilsin?"}</h3>
      <p>{record ? "Elana bir video əlavə etmək olar. İndiki video yalnız yeni çəkilişi təsdiqləsəniz dəyişəcək."
        : remove ? "Video elandan çıxarılacaq." : "Seçdiyiniz video indiki videonu əvəz edəcək."}</p>
      <div>
        <button type="button" onClick={cancel}>Ləğv et</button>
        <button type="button" onClick={() => { dialog.current?.close(); confirm(); }}>
          {record ? "Kameranı aç" : remove ? "Videonu sil" : "Əvəz et"}
        </button>
      </div>
    </div>
  </dialog>;
}

type Gallery = ReturnType<typeof useListingPhotos>;

export function ListingMediaEditor({ gallery, generatedCover, ...props }: VideoFieldProps & {
  gallery: Gallery; generatedCover: boolean;
}) {
  const { photos, pickerRef, addPhotos, removePhoto, rotation, replacePhotos, submitting } = gallery;
  const { maxSeconds, value, onChange } = props;
  const { video, pick, remove, feedback, sound, running, pickError, clearError, reportError } = useVideoField(props);
  const notice = useRef<HTMLDivElement>(null);
  const retry = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLInputElement>(null);
  const player = useRef<HTMLDialogElement>(null);
  const [dragging, setDragging] = useState(false);
  const [warning, setWarning] = useState("");
  const [action, setAction] = useState<VideoAction>();
  const locked = submitting || running || !!rotation.busy;
  const canAddPhotos = !generatedCover && photos.length < MAX_LISTING_PHOTOS;
  const frame = generatedCover ? undefined : value.frame;
  const poster = frame?.url || video?.poster_url || (!generatedCover && value.position === 0 ? photos[0]?.url : undefined);
  const label = generatedCover ? "Video" : "Şəkillər və video";

  useEffect(() => {
    const element = notice.current;
    if (!pickError || !element) return;
    // Leave space for both the sticky heading and the bottom action bar.
    const frame = requestAnimationFrame(() => {
      const { top, bottom } = element.getBoundingClientRect();
      const viewport = window.visualViewport;
      const start = viewport?.offsetTop ?? 0;
      if (top < start + 85 || bottom > start + (viewport?.height ?? window.innerHeight) - 110) {
        element.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [pickError]);

  // The API takes a poster timestamp only when starting an upload.
  // A rejected listing may already have a converted clip. Reuse the source if the frame changes.
  function chooseFrame(image: File | undefined, time: number) {
    if (locked) return;
    const frame = image ? { url: URL.createObjectURL(image), time, file: image } : undefined;
    if (value.video && value.draftSource && value.video.id !== props.savedVideoId) {
      const pending = { ...value.draftSource, url: URL.createObjectURL(value.draftSource.file) };
      void deleteVideo(value.video.id);
      onChange({ ...value, frame, video: null, draftSource: undefined, pending });
    } else {
      onChange({ ...value, frame });
    }
    setWarning("");
    player.current?.close();
  }

  function chooseVideo(file: File) {
    setWarning("");
    // Reject an invalid replacement before prompting to discard a working clip.
    if (video) {
      const problem = checkVideoFile(file);
      if (problem) return reportError(problem);
    }
    clearError();
    if (video) setAction({kind: "replace", file});
    else void pick(file);
  }

  function select(files: FileList | null) {
    if (!files?.length || locked) return;
    setWarning("");
    const pictures: File[] = [], clips: File[] = [];
    for (const file of Array.from(files)) {
      if (isVideoCandidate(file)) clips.push(file);
      else pictures.push(file);
    }
    if (pictures.length && !generatedCover) addPhotos(pictures);
    if (clips.length === 1) chooseVideo(clips[0]);
    if (clips.length > 1) reportError("Elana yalnız bir video əlavə edə bilərsiniz. Bir video seçin.");
    else if (pictures.length && generatedCover) setWarning("Nömrənin şəkli avtomatik hazırlanır. Yalnız video seçin.");
  }

  const count = listingMediaCount(generatedCover ? 0 : photos.length, !!video);
  const empty = !video && (generatedCover || photos.length === 0);
  const seconds = Math.round(video?.duration || 0);
  const add = <button type="button" className={styles.add} ref={pickerRef}
    aria-label={canAddPhotos && !empty ? "Şəkil və ya video əlavə et" : undefined}
    disabled={locked} onClick={() => library.current?.click()}>
    {empty ? <Images size={24} aria-hidden="true"/> : <Plus size={22} aria-hidden="true"/>}
    {!canAddPhotos ? (video ? "Videonu dəyiş" : "Video seç") : empty ? "Şəkil və ya video seç" : "Şəkil və ya video"}
  </button>;
  const cameras = <>
    {canAddPhotos && <CameraButton disabled={locked} onPhoto={photo => addPhotos([photo])}/>}
    <VideoCameraButton disabled={locked} maxSeconds={maxSeconds} onVideo={chooseVideo}
      beforeOpen={video ? start => setAction({kind:"record", start}) : undefined}/>
  </>;
  return <section className={styles.gallery} aria-label={label} data-listing-media="" data-dragging={dragging || undefined}
    onDragOver={event => { event.preventDefault(); if (event.dataTransfer.types.includes("Files")) setDragging(true); }}
    onDragLeave={event => { if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setDragging(false); }}
    onDrop={event => { event.preventDefault(); setDragging(false); select(event.dataTransfer.files); }}>
    <div className={styles.heading}>
      <h3>{label}</h3>
      {count && <small role="status">{count}</small>}
    </div>
    {pickError && <div className={styles.videoNotice} ref={notice}>
      <CircleAlert size={19} aria-hidden="true"/>
      <div>
        <div role="alert">
          <strong>{video ? "Video dəyişdirilmədi" : "Video əlavə olunmadı"}</strong>
          {pickError.message}
        </div>
        <button type="button" disabled={locked} onClick={() => retry.current?.click()}>Başqa video seç</button>
      </div>
      <button type="button" aria-label="Video xəbərdarlığını bağla" onClick={clearError}><X size={17}/></button>
    </div>}
    <input type="file" hidden ref={library} multiple={canAddPhotos} disabled={locked}
      accept={(canAddPhotos ? "image/jpeg,image/png," : "") + videoAccept}
      onChange={event => { select(event.currentTarget.files); event.currentTarget.value = ""; }}/>
    <input type="file" hidden ref={retry} accept={videoAccept} disabled={locked}
      onChange={event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) chooseVideo(file);
      }}/>
    {empty && <div className={styles.sources}>{add}{cameras}</div>}
    <ListingPhotoGrid add={add} cameras={<div className={styles.cameras}>{cameras}</div>} items={generatedCover ? [] : photos} change={replacePhotos} remove={removePhoto}
      rotation={rotation} disabled={locked} video={video ? {
        position: value.position, sound, remove: () => setAction({kind:"remove"}),
        change: position => onChange({ ...value, position }),
        open: () => {
          const dialog = player.current;
          if (!dialog) return;
          dialog.showModal();
          void dialog.querySelector("video")?.play().catch(() => undefined);
        },
        picture: <>
          {poster
            ? <img src={poster} alt="" draggable={false}/>
            : video.url && <video src={video.url} poster={video.poster_url || undefined} muted playsInline preload="metadata" aria-hidden="true"/>}
          <Play size={40} fill="currentColor" aria-hidden="true"/>
          {seconds > 0 && <time>{Math.floor(seconds/60)}:{String(seconds % 60).padStart(2,"0")}</time>}
        </>,
      } : undefined}/>
    {video && <>
      <dialog className={styles.dialog} ref={player} aria-label="Videonun önbaxışı"
        onClick={event => { if (event.target === player.current) player.current?.close(); }}
        onClose={event => event.currentTarget.querySelector("video")?.pause()}>
        <button type="button" aria-label="Bağla" onClick={() => player.current?.close()}><X size={21}/></button>
        {video.url ? <VideoFramePicker key={video.url} src={video.url} poster={poster} frameTime={frame?.time}
          onSelect={!generatedCover && !locked && (value.pending || value.draftSource) ? chooseFrame : undefined}/> : <p>Video hazırlanır.</p>}
        <div className={styles.videoTools}>
          {!generatedCover && <PositionControls index={videoIndex(photos.length, value.position)} count={photos.length+1}
            disabled={locked} move={position => onChange({ ...value, position })}/>}
          <button type="button" disabled={locked} onClick={() => {
            player.current?.close();
            setAction({kind:"remove"});
          }}><Trash2 size={17}/>Videonu sil</button>
        </div>
      </dialog>
      {frame && <p role="status">Bu kadr videonun üz qabığıdır. Şəkil sayına daxil deyil.</p>}
      {!photos.length && !generatedCover && <p>Ən azı bir şəkil də əlavə edin.</p>}
    </>}
    {feedback}
    {rotation.error && <p role="alert">{rotation.error}</p>}
    {!generatedCover && gallery.photoOverflow && <p role="alert">İlk {MAX_LISTING_PHOTOS} şəkil saxlanıldı. Qalanları əlavə edilmədi.</p>}
    {warning && <p role="alert">{warning}</p>}
    {action && <VideoConfirmation action={action} cancel={() => setAction(undefined)} confirm={() => {
      setAction(undefined);
      if (locked) return;
      if (action.kind === "record") action.start();
      else if (action.kind === "replace") void pick(action.file);
      else { setWarning(""); remove(); }
    }}/>}
  </section>;
}
