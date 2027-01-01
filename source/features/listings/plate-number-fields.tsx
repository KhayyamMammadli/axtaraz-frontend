"use client";

import { useId, useRef } from "react";
import { X } from "lucide-react";
import { parsePastedPlate, plateParts, type PlateNumber } from "./registration-plates";
import styles from "./plate-number-fields.module.css";

export function PlateNumberFields({ plate, onChange, hintId }: {
  plate: PlateNumber;
  onChange: (plate: PlateNumber) => void;
  hintId?: string;
}) {
  const id = useId();
  const inputs = useRef<Partial<Record<keyof PlateNumber, HTMLInputElement | null>>>({});

  return (
    <div className={styles.numberFields}>
      {plateParts.map(part => {
        const { key, label, validation, length, rejected } = part;
        const inputId = `${id}-${key}`;
        return (
          <div data-floating key={key} className={styles.numberField}>
            <label htmlFor={inputId}>{label}</label>
            <div className={styles.numberControl}>
              <input
                id={inputId}
                placeholder=" "
                ref={input => { inputs.current[key] = input; }}
                required
                pattern={validation}
                onInvalid={event => event.currentTarget.setCustomValidity(`${label} üçün ${length} ${key === "series" ? "hərf" : "rəqəm"} daxil edin.`)}
                onInput={event => event.currentTarget.setCustomValidity("")}
                inputMode={key === "series" ? "text" : "numeric"}
                autoCapitalize={key === "series" ? "characters" : "none"}
                spellCheck={false}
                maxLength={length}
                aria-describedby={hintId}
                value={plate[key]}
                onChange={event => {
                  const value = event.target.value.toUpperCase();
                  if (value.length <= length && value === value.replace(rejected, "")) onChange({ ...plate, [key]: value });
                }}
                onPaste={event => {
                  const pasted = parsePastedPlate(event.clipboardData.getData("text"));
                  if (!pasted) return;
                  event.preventDefault();
                  for (const input of Object.values(inputs.current)) input?.setCustomValidity("");
                  onChange(pasted);
                }}
              />
              {plate[key] && <button type="button" aria-label={`${label} sahəsini təmizlə`} onClick={() => {
                const next = { ...plate, [key]: "" };
                onChange(next);
                inputs.current[key]?.focus();
              }}><X size={14} aria-hidden="true" /></button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
