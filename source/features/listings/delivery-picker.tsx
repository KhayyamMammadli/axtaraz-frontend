"use client";

import { useId, useRef, useState } from "react";
import { CustomSelect } from "@/components/custom-select";
import { deliveryAmount, feeLabels, type DeliveryChoice } from "./delivery-options";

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
  const amountRef = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState<string>();
  const [error, setError] = useState("");
  const area = value.city ? (value.regions ? "both" : "city") : value.regions ? "regions" : legacy ? "legacy" : "none";
  const label = legacy || areas.find(item => item.value === area)?.label;
  const summary = [label, value.fee && feeLabels[value.fee]].filter(Boolean).join("\n");

  const paid = value.fee === "paid" && area !== "legacy" && area !== "none";

  function resetAmount() {
    setEditing(undefined);
    setError("");
    amountRef.current?.setCustomValidity("");
  }

  return <>
    <div data-floating data-delivery>
      <label htmlFor={id}>Çatdırılma</label>
      <CustomSelect id={id} label="Çatdırılma" options={areas} value={area} summary={summary}
        onChange={selection => {
          if (selection === "none") resetAmount();
          onChange({
            city: selection === "city" || selection === "both",
            regions: selection === "regions" || selection === "both",
            fee: selection === "none" ? undefined : value.fee,
            amount: selection === "none" ? undefined : value.amount,
          });
        }}
        followUp={{
          after: ["city", "regions", "both"],
          title: "Çatdırılma haqqı · İstəyə bağlı",
          options: fees,
          value: value.fee ?? "unset",
          onChange: fee => {
            resetAmount();
            onChange({ ...value, fee: fee === "free" || fee === "paid" ? fee : undefined,
              amount: fee === "paid" ? value.amount : undefined });
            if (fee === "paid") requestAnimationFrame(() => amountRef.current?.focus());
          },
        }}/>
    </div>
    {paid && <div data-floating data-delivery-amount>
      <label htmlFor={id + "-amount"}>Çatdırılma haqqı</label>
      <input id={id + "-amount"} ref={amountRef} type="text" inputMode="decimal" autoComplete="off"
        aria-label="Çatdırılma haqqı, manatla, istəyə bağlı" placeholder="İstəyə bağlı"
        value={editing ?? value.amount ?? ""} aria-invalid={!!error}
        aria-describedby={error ? id + "-error" : undefined}
        onChange={event => {
          const input = event.currentTarget;
          const raw = input.value.trim();
          const amount = deliveryAmount(raw);
          const message = raw && !amount ? "Məbləği 5 və ya 5,50 kimi yazın." : "";
          input.setCustomValidity(message);
          setEditing(raw);
          setError("");
          onChange({ ...value, amount });
        }}
        onInvalid={event => setError(event.currentTarget.validationMessage)}
        onBlur={event => {
          if (event.currentTarget.validity.valid) setEditing(undefined);
          else setError(event.currentTarget.validationMessage);
        }}/>
      <span aria-hidden="true">₼</span>
      {error && <small role="alert" id={id + "-error"}>{error}</small>}
    </div>}
  </>;
}
