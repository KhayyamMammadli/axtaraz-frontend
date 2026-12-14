import type { ComponentProps } from "react";
import { wholePriceFromInput } from "@/features/search/price-range";

type PriceInputProps = Pick<ComponentProps<"input">, "aria-label" | "aria-invalid" | "aria-describedby" | "name" | "placeholder"> & {
  currentValue: string;
  initialValue?: string;
  onPriceChange: (value: string) => void;
};

/** Accept digits and pasted whole prices with thousands separators. */
export function PriceInput({ currentValue, initialValue, onPriceChange, ...props }: PriceInputProps) {
  // Previously shared links can contain a decimal bound. Let users change the other bound without modifying it.
  const existingDecimal = initialValue && /^(\d+)\.(\d+)$/.exec(initialValue);
  const pattern = existingDecimal ? `[0-9]*|${existingDecimal[1]}\\.${existingDecimal[2]}` : "[0-9]*";
  return <input {...props} type="text" inputMode="numeric" pattern={pattern}
    value={initialValue === undefined ? currentValue : undefined} defaultValue={initialValue}
    onChange={event => {
      const entered = event.currentTarget.value;
      if (/^\d*$/.test(entered)) {
        onPriceChange(entered);
        return;
      }
      const next = wholePriceFromInput(entered) ?? currentValue;
      event.currentTarget.value = next;
      onPriceChange(next);
    }} />;
}
