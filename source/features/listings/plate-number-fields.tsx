"use client";

import { useId, useRef } from "react";
import { X } from "lucide-react";
import { parsePastedPlate, plateParts, type PlateNumber } from "./registration-plates";
import styles from "./plate-number-fields.module.css";

export function PlateNumberFields({ plate, onChange, onClear, search = false, hintId }: {
  plate: PlateNumber;
  onChange: (plate: PlateNumber) => void;
  onClear?: (plate: PlateNumber) => void;
  search?: boolean;
  hintId?: string;
}) {
  const id = useId();
  const inputs = useRef<Partial<Record<keyof PlateNumber, HTMLInputElement | null>>>({});

  return (
    <div className={styles.numberFields}>
      {plateParts.map(part => {
        const { key, label, placeholder, validation, length } = part;
        const inputId = `${id}-${key}`;
        const rejected = search ? part.searchRejected : part.rejected;
        return (
          <div key={key} className={styles.numberField}>
            <label htmlFor={inputId}>{label}</label>
            <div className={styles.numberControl}>
              <input
                id={inputId}
                ref={input => { inputs.current[key] = input; }}
                required={!search}
                pattern={search ? undefined : validation}
                inputMode={key === "region" || (!search && key === "serial") ? "numeric" : "text"}
                autoCapitalize={key === "series" ? "characters" : "none"}
                spellCheck={false}
                maxLength={length}
                placeholder={search ? placeholder : undefined}
                aria-describedby={hintId}
                value={plate[key]}
                onChange={event => {
                  const value = event.target.value.toUpperCase();
                  if (value.length <= length && value === value.replace(rejected, "")) onChange({ ...plate, [key]: value });
                }}
                onPaste={event => {
                  const pasted = parsePastedPlate(event.clipboardData.getData("text"), search);
                  if (!pasted) return;
                  event.preventDefault();
                  onChange(pasted);
                }}
              />
              {plate[key] && <button type="button" aria-label={`${label} sahəsini təmizlə`} onClick={() => {
                const next = { ...plate, [key]: "" };
                onChange(next);
                onClear?.(next);
                inputs.current[key]?.focus();
              }}><X size={14} aria-hidden="true" /></button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
