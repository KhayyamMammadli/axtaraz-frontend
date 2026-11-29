"use client";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useRef, useState } from "react";
import styles from "./address-picker.module.css";
export type Coordinates = { latitude: number; longitude: number };
type Place = Coordinates & { id: string; title: string };
export function AddressPicker({ address, coordinates, onChange, inputId = "listing-address", selectedMessage = "Ünvan seçildi. Koordinatlar elanla göndəriləcək.", required = true }: {
  address: string;
  coordinates: Coordinates | null;
  onChange: (address: string, coordinates: Coordinates | null) => void;
  inputId?: string;
  selectedMessage?: string;
  required?: boolean;
}) {
  const [results, setResults] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const revision = useRef(0);
  const input = useRef<HTMLInputElement>(null);
  async function search() {
    const current = ++revision.current;
    setLoading(true); setError(""); setResults([]);
    try {
      const response = await fetch(`/api/geocode?q=${encodeURIComponent(address.trim())}`);
      const payload = await response.json();
      if (current !== revision.current) return;
      if (!response.ok) throw new Error(payload.message || "Ünvan axtarışı alınmadı.");
      setResults(payload.data);
      if (!payload.data.length) setError("Ünvan tapılmadı. Küçə və şəhər adını dəqiqləşdirin.");
    } catch (error) { if (current === revision.current) setError(error instanceof Error ? error.message : "Ünvan axtarışı alınmadı."); }
    finally { if (current === revision.current) setLoading(false); }
  }
  const lat = coordinates?.latitude ?? 40.4093, lon = coordinates?.longitude ?? 49.8671;
  return <div className={styles.root}>
    <iframe title="Seçilmiş ünvanın xəritəsi" src={`https://www.openstreetmap.org/export/embed.html?bbox=${lon-.015},${lat-.01},${lon+.015},${lat+.01}&layer=mapnik${coordinates ? `&marker=${lat},${lon}` : ""}`} loading="lazy"/>
    <label htmlFor={inputId}>Ünvan {required && <em>*</em>}</label>
    <div className={styles.search}><input ref={input} id={inputId} required={required} value={address} placeholder="Şəhər və küçə adı yazın…" onChange={event=>{revision.current++;setLoading(false);setResults([]);setError("");onChange(event.target.value,null);}} onKeyDown={event=>{if(event.key==="Enter"){event.preventDefault();if(address.trim().length>=3&&!loading)void search();}}}/><button type="button" disabled={loading||address.trim().length<3} onClick={()=>void search()}>{loading ? <LoadingSpinner size="inline" label="Ünvan axtarılır"/> : "Ünvanı axtar"}</button></div>
    {error&&<p role="alert">{error}</p>}
    {!!results.length&&<ul className={styles.results} aria-label="Tapılan ünvanlar">{results.map(place=><li key={place.id}><button type="button" onClick={()=>{onChange(place.title,{latitude:place.latitude,longitude:place.longitude});setResults([]);input.current?.focus();}}>{place.title}</button></li>)}</ul>}
    <p role="status">{coordinates ? selectedMessage : "Ünvanı axtarın və nəticələrdən uyğun məkanı seçin."}</p>
    <small>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap iştirakçıları</a></small>
  </div>;
}
