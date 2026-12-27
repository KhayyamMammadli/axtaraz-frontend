import type { ChangeEvent, Dispatch, SetStateAction } from "react";

type TextKey<T> = { [K in keyof T]-?: T[K] extends string ? K : never }[keyof T];
type TextControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

export function textFields<T extends object>(data: T, setData: Dispatch<SetStateAction<T>>) {
  return (key: TextKey<T>) => ({
    value: data[key],
    onChange(event: ChangeEvent<TextControl>) {
      const value = event.target.value;
      setData(current => ({ ...current, [key]: value }));
    },
  });
}
