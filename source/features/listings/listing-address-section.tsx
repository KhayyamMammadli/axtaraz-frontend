import { useState, type Dispatch, type SetStateAction } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import type { useBusinessOptions } from "@/features/ownerships/use-business-options";
import { AddressPicker } from "./address-picker";
import { CityMetroFields } from "./city-metro-fields";
import type { EditorDraft } from "./listing-editor-draft";
import { PropertyLocationFields } from "./property-location-fields";
import { changeListingCity, type propertyLocationEditor } from "./property-location-editor";
import styles from "./create-listing.module.css";

type Props = {
  cities: ReturnType<typeof useBusinessOptions>;
  draft: EditorDraft;
  setDraft: Dispatch<SetStateAction<EditorDraft>>;
  placement: ReturnType<typeof propertyLocationEditor>;
  compact: boolean;
  pending: boolean;
  onEdit: () => void;
};

export function ListingAddressSection({ cities, draft, setDraft, placement, compact, pending, onEdit }: Props) {
  const { data, coordinates, subway } = draft;
  const [mapOpen, setMapOpen] = useState(false);
  const [expanded, setExpanded] = useState(Boolean(coordinates || data.address || subway));
  const [error, setError] = useState("");
  const field = placement?.field;
  const street = placement?.street ?? data.address;
  const required = field?.required && !placement?.prefix;
  const city = cities.options.find(item => item.value === data.city)?.label;
  const mapQuery = [street, placement?.prefix?.replaceAll(" · ", ", "), city].filter(Boolean).join(", ");
  const showDetails = !compact || expanded;

  function updateAddress(value: string, nextStreet = street) {
    if (field?.max && value.length > field.max) {
      setError("Ünvan çox uzundur. Küçə və bina məlumatını qısaldın.");
      return;
    }
    setError("");
    onEdit();
    setDraft(current => {
      const updated = placement ? placement.write(current, value, nextStreet)
        : { ...current, data: { ...current.data, address: value } };
      return { ...updated, coordinates: null };
    });
  }

  const cityFields = {
    idPrefix: "listing", cities, city: data.city, metro: subway, cityRequired: true, compactLabels: true,
    onCityChange: (value: string) => {
      onEdit();
      setError("");
      setMapOpen(false);
      setDraft(current => changeListingCity(current, value));
    },
    onMetroChange: (value: string) => {
      onEdit();
      setDraft(current => ({ ...current, subway: value }));
    },
  };
  const metro = <CityMetroFields {...cityFields} showCity={false} />;

  return <section className={styles.panel} aria-labelledby="listing-address-title">
    <h2 id="listing-address-title">{data.category === "165" ? "İş yerinin ünvanı" : "Ünvan"}</h2>
    <div className={styles.addressGrid}>
      <CityMetroFields {...cityFields} showMetro={false}/>
      {compact && <button type="button" className={styles.addressToggle} aria-expanded={expanded}
        onClick={() => setExpanded(open => !open)}>Ətraflı ünvan <ChevronDown size={16}/></button>}
      {showDetails && <>
        {placement && !pending ? <PropertyLocationFields location={placement} onChange={updateAddress} metro={metro}/> : metro}
        <label data-floating htmlFor="listing-address"><span>Küçə və bina {required && <em>*</em>}</span>
          <input id="listing-address" type="text" autoComplete="street-address"
            placeholder="Küçə, bina və ya ərazi" required={required} maxLength={placement?.streetLimit}
            disabled={pending} value={street} onChange={event => {
              const text = event.target.value;
              updateAddress(placement?.withStreet(text) ?? text, text);
            }}/>
        </label>
      </>}
    </div>
    {error && <p className={styles.error} role="alert">{error}</p>}
    {showDetails && <>
      <button type="button" className={styles.mapToggle} aria-controls="listing-map" aria-expanded={mapOpen}
        onClick={() => setMapOpen(open => !open)}>
        <MapPin size={18}/>{coordinates ? "Xəritədə seçilmiş yer" : "Xəritədə göstər"}<ChevronDown size={17}/>
      </button>
      <div id="listing-map" hidden={!mapOpen}>
        {mapOpen && <AddressPicker mapOnly required={false} address={mapQuery} coordinates={coordinates}
          onChange={(_, point) => {
            onEdit();
            setDraft(current => ({ ...current, coordinates: point }));
          }}/>}
      </div>
    </>}
  </section>;
}
