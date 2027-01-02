"use client";

import { useState } from "react";
import { CustomSelect } from "@/components/custom-select";
import type { useBusinessOptions } from "@/features/ownerships/use-business-options";
import { usePlaces } from "./use-places";

export const hasMetro = (city: string) => city === "1";

export function CityMetroFields({ idPrefix, cities, city, metro, onCityChange, onMetroChange, className, cityRequired = false, autoOpenMetro = false, showCity = true, showMetro = true, compactLabels = false }: {
  idPrefix: string;
  cities: ReturnType<typeof useBusinessOptions>;
  city: string;
  metro: string;
  onCityChange: (city: string) => void;
  onMetroChange: (metro: string) => void;
  className?: string;
  cityRequired?: boolean;
  autoOpenMetro?: boolean;
  compactLabels?: boolean;
  showCity?: boolean;
  showMetro?: boolean;
}) {
  const [metroCleared, setMetroCleared] = useState(false);
  // The metro list opens by itself only after the visitor picks the city, never on a form that comes filled
  const [cityPicked, setCityPicked] = useState(false);
  const isBaku = hasMetro(city);
  const subways = usePlaces("subways/1", isBaku && showMetro);
  const metroOptions = subways.data.map(({ id, title }) => ({ value: String(id), label: title }));
  return <>
    {showCity && <div data-floating={compactLabels || undefined} className={className}>
      <label htmlFor={`${idPrefix}-city`}>Şəhər {cityRequired && <em>*</em>}</label>
      <CustomSelect id={`${idPrefix}-city`} name="city" label="Şəhər" required={cityRequired} value={city}
        onChange={next => {
          if (next === city) return;
          setCityPicked(true);
          setMetroCleared(Boolean(metro) && !hasMetro(next));
          onCityChange(next);
        }} options={cities.options} disabled={cities.loading || Boolean(cities.error)}
        loading={cities.loading}/>
      {metroCleared && !isBaku && <small role="status">Şəhər dəyişdiyi üçün Bakı metrosu seçimi silindi.</small>}
      {cities.error && <p role="alert">{cities.error} <button type="button" onClick={cities.retry}>Yenidən cəhd et</button></p>}
    </div>}
    {isBaku && showMetro && <div data-floating={compactLabels || undefined} className={className}>
      <label htmlFor={`${idPrefix}-subway`}>Metro{!compactLabels && <small> (istəyə bağlı)</small>}</label>
      <CustomSelect id={`${idPrefix}-subway`} label="Metro" value={metro} onChange={onMetroChange}
        disabled={subways.loading || Boolean(subways.error)}
        loading={subways.loading}
        autoOpen={autoOpenMetro && cityPicked && metroOptions.length > 0}
        options={[{ value: "", label: "Seçilməyib" }, ...metroOptions]}/>
      {subways.error && <p role="alert">{subways.error} <button type="button" onClick={subways.retry}>Metroları yenidən yüklə</button></p>}
    </div>}
  </>;
}
