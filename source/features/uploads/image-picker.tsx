"use client";

import { ImagePlus } from "lucide-react";
import { useId, useState, type Ref } from "react";
import { CameraButton } from "./camera-button";
import styles from "./image-picker.module.css";

type ImagePickerProps = {
  title: string;
  hint: string;
  multiple?: boolean;
  inputRef?: Ref<HTMLInputElement>;
  onSelect: (files: FileList) => void;
};

export function ImagePicker({ title, hint, multiple, inputRef, onSelect }: ImagePickerProps) {
  const [dragging, setDragging] = useState(false);
  const hintId = useId();
  function addPhoto(file: File) {
    const transfer = new DataTransfer();
    transfer.items.add(file);
    onSelect(transfer.files);
  }
  return (
    <div className={styles.picker} data-dragging={dragging || undefined}
      onDragOver={event => {
        event.preventDefault();
        if (event.dataTransfer.types.includes("Files")) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={event => {
        event.preventDefault();
        setDragging(false);
        if (event.dataTransfer.files.length) onSelect(event.dataTransfer.files);
      }}>
      <ImagePlus size={23} aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        <span id={hintId}>{hint}</span>
        <CameraButton className={styles.camera} onPhoto={addPhoto} />
      </div>
      <input type="file" data-files ref={inputRef} accept="image/jpeg,image/png" multiple={multiple}
        aria-label={title} aria-describedby={hintId}
        onChange={event => {
          const input = event.currentTarget;
          if (input.files?.length) onSelect(input.files);
          input.value = "";
        }} />
    </div>
  );
}
