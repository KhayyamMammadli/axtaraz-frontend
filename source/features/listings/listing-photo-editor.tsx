import { ImagePicker } from "@/features/uploads/image-picker";
import { PhotoGrid } from "@/features/uploads/photo-editor";
import { MAX_LISTING_PHOTOS, type useListingPhotos } from "./use-listing-photos";
import styles from "./listing-photo-editor.module.css";

type Gallery = Pick<ReturnType<typeof useListingPhotos>, "photos" | "inputRef" | "addPhotos" | "removePhoto" | "rotation" | "replacePhotos" | "submitting">;

export function ListingPhotoEditor({ gallery }: { gallery: Gallery }) {
  const { photos, inputRef, addPhotos, removePhoto, rotation, replacePhotos, submitting } = gallery;
  return (
    <section className={styles.gallery} aria-label="Şəkillər">
      <div className={styles.heading}>
        <span>Şəkillər <em>*</em></span>
        <span role="status">{photos.length} / {MAX_LISTING_PHOTOS}</span>
      </div>
      <PhotoGrid items={photos} change={replacePhotos} remove={removePhoto} rotation={rotation} disabled={submitting} cover/>
      {rotation.error && <p role="alert">{rotation.error}</p>}
      {photos.length < MAX_LISTING_PHOTOS && (
        <ImagePicker title="Şəkil əlavə et" hint="JPG və ya PNG · hər biri 5 MB-dək"
          multiple inputRef={inputRef} onSelect={addPhotos} />
      )}
    </section>
  );
}
