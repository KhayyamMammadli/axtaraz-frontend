"use client";

import { useId } from "react";
import { CustomSelect } from "@/components/custom-select";
import { feeLabels, type DeliveryChoice } from "./delivery-options";

const areas = [
  { value: "none", label: "Yoxdur" },
  { value: "city", label: "Şəhərdaxili" },
  { value: "regions", label: "Bölgələrə" },
  { value: "both", label: "Şəhər və bölgələr" },
];
const fees = [
  { value: "unset", label: "Qeyd etmə" },
  { value: "free", label: feeLabels.free },
  { value: "paid", label: feeLabels.paid },
];

export function DeliveryPicker({ value, legacy, onChange }: {
  value: DeliveryChoice; legacy: string; onChange: (choice: DeliveryChoice) => void;
}) {
  const id = useId();
  const area = value.city ? (value.regions ? "both" : "city") : value.regions ? "regions" : legacy ? "legacy" : "none";
  const label = legacy || areas.find(item => item.value === area)?.label;
  const summary = [label, value.fee && feeLabels[value.fee]].filter(Boolean).join("\n");

  return <div data-floating data-delivery>
    <label htmlFor={id}>Çatdırılma</label>
    <CustomSelect id={id} label="Çatdırılma" options={areas} value={area} summary={summary}
      onChange={selection => onChange({
        city: selection === "city" || selection === "both",
        regions: selection === "regions" || selection === "both",
        fee: selection === "none" ? undefined : value.fee,
      })}
      followUp={{
        after: ["city", "regions", "both"],
        title: "Çatdırılma haqqı · İstəyə bağlı",
        options: fees,
        value: value.fee ?? "unset",
        onChange: fee => onChange({ ...value, fee: fee === "free" || fee === "paid" ? fee : undefined }),
      }}/>
  </div>;
}
