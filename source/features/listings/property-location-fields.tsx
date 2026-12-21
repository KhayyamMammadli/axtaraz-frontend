import { CustomSelect } from "@/components/custom-select";
import type { PlaceChoice, propertyLocationEditor } from "./property-location-editor";

type LocationEditor = NonNullable<ReturnType<typeof propertyLocationEditor>>;

export function PropertyLocationFields({ location, onChange }: { location: LocationEditor; onChange: (text: string) => void }) {
  function select(key: PlaceChoice, label: string, options: LocationEditor["districtOptions"]) {
    if (!options.length) return null;
    const id = "listing-" + key;
    return <div>
      <label htmlFor={id}>{label} <small>(istəyə bağlı)</small></label>
      <CustomSelect id={id} label={label} options={options} value={location.selected[key] ?? ""}
        clearLabel="Seçimi sil" onChange={value => onChange(location.change(key, value))} />
    </div>;
  }
  return <>
    {select("district", "Rayon", location.districtOptions)}
    {select("settlement", "Qəsəbə", location.settlementOptions)}
    {select("landmark", "Nişangah", location.landmarkOptions)}
  </>;
}
