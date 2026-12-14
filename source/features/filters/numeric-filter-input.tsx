import type { ComponentProps } from "react";
import { isNumericFilterDraft, type NumericFilterFormat } from "@/features/search/filter-number";
import { wholePriceFromInput } from "@/features/search/price-range";

type NumericFilterInputProps = Pick<ComponentProps<"input">, "aria-label" | "aria-invalid" | "aria-describedby" | "name" | "placeholder"> & {
  format: NumericFilterFormat | "price";
  currentValue: string;
  initialValue?: string;
  onValueChange: (value: string) => void;
};

export function NumericFilterInput({ format, currentValue, initialValue, onValueChange, ...props }: NumericFilterInputProps) {
  // Previously shared links can contain a decimal bound. Let users change the other bound without modifying it.
  const existingDecimal = format === "price" && initialValue ? /^(\d+)\.(\d+)$/.exec(initialValue) : null;
  const pattern = format === "decimal" ? "[0-9]+([.,][0-9]+)?"
    : existingDecimal ? `[0-9]*|${existingDecimal[1]}\\.${existingDecimal[2]}` : "[0-9]*";

  return <input {...props} type="text" inputMode={format === "decimal" ? "decimal" : "numeric"} pattern={pattern}
    value={initialValue === undefined ? currentValue : undefined} defaultValue={initialValue}
    onChange={event => {
      const entered = event.currentTarget.value;
      const next = isNumericFilterDraft(entered, format === "price" ? "integer" : format) ? entered
        : format === "price" ? wholePriceFromInput(entered) : undefined;
      if (next === undefined) {
        event.currentTarget.value = currentValue;
      } else {
        if (next !== entered) event.currentTarget.value = next;
        onValueChange(next);
      }
    }} />;
}
