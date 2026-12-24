"use client";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import styles from "./address-picker.module.css";
export type Coordinates = { latitude: number; longitude: number };
type Place = Coordinates & { id: string; title: string };
const BAKU: [number, number] = [40.4093, 49.8671];
/**
 * Address + map of an ad / business.
 * - Typing the address searches it (after a short pause, or with Enter / the button) and puts the pin on the best match.
 * - Clicking the map (or dragging the pin) chooses the place by hand.
 * Both are optional unless `required` is given (it marks the address input only).
 */
export function AddressPicker({ address, coordinates, onChange, confirmPin = false, mapOnly = false, inputId = "listing-address", selectedMessage = "Məkan seçildi. Koordinatlar elanla göndəriləcək.", required = true }: {
  address: string;
  coordinates: Coordinates | null;
  onChange: (address: string, coordinates: Coordinates | null) => void;
  inputId?: string;
  mapOnly?: boolean;
  confirmPin?: boolean;
  selectedMessage?: string;
  required?: boolean;
}) {
  const [results, setResults] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mapError, setMapError] = useState("");
  const [mapReady, setMapReady] = useState(0);
  const revision = useRef(0);
  const typed = useRef(false);
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const marker = useRef<Marker | null>(null);
  const leaflet = useRef<typeof import("leaflet") | null>(null);
  // The latest values for the Leaflet handlers, which are bound once
  const latest = useRef({ address, onChange });
  latest.current = { address, onChange };

  function choose(point: Coordinates | null, title = latest.current.address) {
    typed.current = false;
    revision.current++;
    setLoading(false);
    setError("");
    latest.current.onChange(title, point);
  }

  // The map: created once, a click or a drag of the pin chooses the place
  useEffect(() => {
    let cancelled = false;
    void import("leaflet").then(L => {
      if (cancelled || !container.current) return;
      leaflet.current = L;
      const instance = L.map(container.current, { zoomControl: false }).setView(BAKU, 12);
      L.control.zoom({ position: "topright" }).addTo(instance);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>' }).addTo(instance);
      instance.on("click", event => choose({ latitude: event.latlng.lat, longitude: event.latlng.lng }));
      map.current = instance;
      setTimeout(() => instance.invalidateSize(), 0);
      setMapReady(value => value + 1);
    }).catch(() => { if (!cancelled) setMapError("Xəritə yüklənmədi. Səhifəni yeniləyin."); });
    return () => { cancelled = true; revision.current++; map.current?.remove(); map.current = null; marker.current = null; };
  }, []);

  // The pin follows the chosen coordinates
  const lat = coordinates?.latitude, lng = coordinates?.longitude;
  useEffect(() => {
    const L = leaflet.current, instance = map.current;
    if (!L || !instance) return;
    if (lat === undefined || lng === undefined) { marker.current?.remove(); marker.current = null; return; }
    if (!marker.current) {
      const icon = L.divIcon({ className: styles.pin, html: "<span></span>", iconSize: [34, 44], iconAnchor: [17, 42] });
      marker.current = L.marker([lat, lng], { icon, draggable: true, keyboard: false }).addTo(instance);
      marker.current.on("dragend", () => { const point = marker.current!.getLatLng(); choose({ latitude: point.lat, longitude: point.lng }); });
    } else marker.current.setLatLng([lat, lng]);
    if (!instance.getBounds().pad(-0.15).contains([lat, lng])) instance.setView([lat, lng], Math.max(instance.getZoom(), 15));
  }, [lat, lng, mapReady]);

  async function search(query: string, auto: boolean) {
    typed.current = false;
    const current = ++revision.current;
    setLoading(true); setError(""); setResults([]);
    try {
      const response = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);
      const payload = await response.json();
      if (current !== revision.current || query !== latest.current.address.trim()) return;
      if (!response.ok) {
        if (auto && response.status === 429) return;
        throw new Error(payload.message || "Ünvan axtarışı alınmadı.");
      }
      const places: Place[] = payload.data;
      if (!places.length) { setError("Ünvan xəritədə tapılmadı. Yeri xəritənin üzərinə klikləyərək özünüz seçin."); return; }
      if (confirmPin) { setResults(places); return; }
      // The best match is chosen at once, the others stay as alternatives
      choose({ latitude: places[0].latitude, longitude: places[0].longitude });
      map.current?.setView([places[0].latitude, places[0].longitude], 16);
      setResults(places);
    } catch (error) { if (current === revision.current) setError(error instanceof Error ? error.message : "Ünvan axtarışı alınmadı."); }
    finally { if (current === revision.current) setLoading(false); }
  }

  // Searching while typing: after a pause, only for an address the customer typed
  useEffect(() => {
    if (mapOnly) {
      revision.current++;
      setResults([]);
      setError("");
      setLoading(false);
      return;
    }
    if (!typed.current) return;
    const query = address.trim();
    if (query.length < 3) { revision.current++; setLoading(false); setResults([]); return; }
    const timer = setTimeout(() => { if (typed.current) void search(query, true); }, 1300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [address, mapOnly]);

  const activeResult = results.find(place => place.latitude === lat && place.longitude === lng)?.id;
  return <div className={styles.root}>
    {!mapOnly && <label htmlFor={inputId}>Ünvan {required && <em>*</em>}</label>}
    <div className={styles.search}>{!mapOnly && <input id={inputId} required={required} value={address} placeholder="Şəhər, küçə, ev nömrəsi…" autoComplete="street-address"
      onChange={event => { typed.current = true; revision.current++; setLoading(false); setError(""); setResults([]); onChange(event.target.value, !confirmPin && event.target.value.trim() ? coordinates : null); }}
      onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); if (address.trim().length >= 3 && !loading) void search(address.trim(), false); } }}/>}
      <button type="button" disabled={loading || address.trim().length < 3} onClick={() => void search(address.trim(), false)}>{loading ? <LoadingSpinner size="inline" label="Ünvan axtarılır"/> : "Xəritədə tap"}</button></div>
    {error && <p role="alert">{error}</p>}
    {results.length > (confirmPin ? 0 : 1) && <ul className={styles.results} aria-label="Tapılan ünvanlar">{results.map(place => <li key={place.id}><button type="button" aria-pressed={activeResult === place.id} className={activeResult === place.id ? styles.active : ""}
      onClick={() => { choose({ latitude: place.latitude, longitude: place.longitude }); map.current?.setView([place.latitude, place.longitude], 16); }}>{place.title}</button></li>)}</ul>}
    <div ref={container} className={styles.map} role="application" aria-label="Xəritə. Oxlarla hərəkət edin, sonra mərkəzi seçin."/>
    {mapReady > 0 && <div className={styles.status}>
      <span>Oxlarla xəritədə hərəkət edin.</span>
      <button type="button" onClick={() => {
        const center = map.current?.getCenter();
        if (center) choose({latitude: center.lat, longitude: center.lng});
      }}>Xəritənin mərkəzini seç</button>
    </div>}
    {mapError && <p role="alert">{mapError}</p>}
    <div className={styles.status}>
      <p role="status">{coordinates ? `${selectedMessage} ${coordinates.latitude.toFixed(5)}, ${coordinates.longitude.toFixed(5)}. Məkanı silsəniz, yazılı ünvan qalacaq.` : confirmPin ? "Yeri siyahıdan və ya xəritədən seçin. Yalnız ünvan da yaza bilərsiniz." : mapOnly ? "Xəritə üzərində dəqiq yeri seçə bilərsiniz." : `Ünvanı yazın — yer avtomatik tapılacaq, ya da xəritənin üzərinə klikləyərək yeri özünüz seçin.${required ? "" : " Məcburi deyil."}`}</p>
      {coordinates && <button type="button" onClick={() => { revision.current++; setResults([]); choose(null); }}>Məkanı sil</button>}
    </div>
  </div>;
}
