"use client";

import { Images } from "lucide-react";
import { useId, useRef, useState, type ReactNode, type Ref } from "react";
import { CameraButton } from "./camera-button";
import styles from "./image-picker.module.css";

type ImagePickerProps = {
  title?: string;
  accept?: string;
  hint: string;
  libraryLabel?: ReactNode;
  multiple?: boolean;
  pickerRef?: Ref<HTMLButtonElement>;
  onSelect: (files: FileList) => void;
};

export function ImagePicker({ title, accept = "image/jpeg,image/png", hint, libraryLabel = "Cihazdan seç", multiple, pickerRef, onSelect }: ImagePickerProps) {
  const hintId = useId();
  const library = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function addPhoto(file: File) {
    const transfer = new DataTransfer();
    transfer.items.add(file);
    onSelect(transfer.files);
  }

  return <div className={styles.sources} data-dragging={dragging || undefined}
    onDragOver={event => {
      event.preventDefault();
      if (event.dataTransfer.types.includes("Files")) setDragging(true);
    }}
    onDragLeave={event => {
      if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setDragging(false);
    }}
    onDrop={event => {
      event.preventDefault();
      setDragging(false);
      if (event.dataTransfer.files.length) onSelect(event.dataTransfer.files);
    }}>
    {title && <strong>{title}</strong>}
    <input hidden type="file" ref={library} accept={accept} multiple={multiple}
      onChange={event => {
        const input = event.currentTarget;
        if (input.files?.length) onSelect(input.files);
        input.value = "";
      }}/>
    <div className={styles.actions}>
      <button ref={pickerRef} type="button" aria-describedby={hintId}
        onClick={() => library.current?.click()}><Images aria-hidden="true" size={20}/>{libraryLabel}</button>
      <CameraButton onPhoto={addPhoto}/>
    </div>
    <small id={hintId}><span>Şəkli bura sürükləyə bilərsiniz · </span>{hint}</small>
  </div>;
}
