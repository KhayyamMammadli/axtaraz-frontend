import { X } from "lucide-react";
import { ImagePicker } from "@/features/uploads/image-picker";
import { ReorderButtons } from "@/features/uploads/use-drag-reorder";
import { MAX_LISTING_PHOTOS, type useListingPhotos } from "./use-listing-photos";
import styles from "./listing-photo-editor.module.css";

type Gallery = Pick<ReturnType<typeof useListingPhotos>, "photos" | "inputRef" | "addPhotos" | "removePhoto" | "photoOrder">;

export function ListingPhotoEditor({ gallery }: { gallery: Gallery }) {
  const { photos, inputRef, addPhotos, removePhoto, photoOrder } = gallery;
  return (
    <section className={styles.gallery} aria-label="Şəkillər">
      <div className={styles.heading}>
        <span>Şəkillər <em>*</em></span>
        <span role="status">{photos.length} / {MAX_LISTING_PHOTOS}</span>
      </div>
      {photos.length > 0 && (
        <div className={styles.grid}>
          {photos.map((photo, index) => (
            <div key={photo.id} {...photoOrder.bind(index, styles.tile)}>
              <button type="button" aria-label={index === 0 ? "Ön şəkil" : "Ön şəkil et"}
                className={styles.picture} onClick={() => photoOrder.move(index, 0)}>
                <img src={photo.url} alt={photo.name} />
                {index === 0 && <span>Ön şəkil</span>}
              </button>
              <button type="button" className={styles.remove} aria-label="Şəkli sil" onClick={() => removePhoto(photo)}>
                <X size={16} />
              </button>
              <ReorderButtons reorder={photoOrder} index={index} />
            </div>
          ))}
        </div>
      )}
      {photos.length < MAX_LISTING_PHOTOS && (
        <ImagePicker title="Şəkil əlavə et" hint="JPG və ya PNG · hər biri 5 MB-dək"
          multiple inputRef={inputRef} onSelect={addPhotos} />
      )}
      {photos.length > 1 && <p>Ön şəkli dəyişmək üçün istədiyiniz şəklə toxunun.</p>}
    </section>
  );
}
