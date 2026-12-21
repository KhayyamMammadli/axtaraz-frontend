"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Copy, ExternalLink, MapPin, X } from "lucide-react";
import type { Map as LeafletMap } from "leaflet";
import { formatBusinessAddress, mapSearchAddress, publicBusinessLocation, subwayDistance, wazeDirections } from "./business-contact";
import type { Ownership } from "./api";
import "leaflet/dist/leaflet.css";
import styles from "./business-profile.module.css";

export function BusinessLocation({ business }: { business: Ownership }) {
  const [open, setOpen] = useState(false);
  const location = publicBusinessLocation(business);
  const address = formatBusinessAddress(location.address);
  if (!address) {
    const city = business.city?.title?.trim();
    return city ? <div className={styles.fact}><MapPin size={18}/><span>Şəhər<strong>{city}</strong></span></div> : null;
  }

  const station = subwayDistance(business);

  return <>
    <button type="button" className={styles.fact} aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <MapPin size={18} aria-hidden="true"/>
      <span className={styles.addressField}>
        Ünvan
        <strong className={styles.addressLink}>
          <span>{address}</span>
          <ExternalLink size={14} aria-hidden="true"/>
        </strong>
        {station}
      </span>
    </button>
    {open && createPortal(
      <LocationDialog business={location} address={address} onClose={() => setOpen(false)}/>,
      document.body,
    )}
  </>;
}
export function LocationDialog({ business, address, onClose }: { business: Pick<Ownership, "title" | "latitude" | "longitude" | "lat" | "lng">; address: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const [copyStatus, setCopyStatus] = useState("");
  const [error, setError] = useState("");
  const rawLat = business.latitude ?? business.lat;
  const rawLng = business.longitude ?? business.lng;
  const lat = rawLat === null || rawLat === undefined || rawLat === "" ? NaN : Number(rawLat);
  const lng = rawLng === null || rawLng === undefined || rawLng === "" ? NaN : Number(rawLng);
  const located = Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lng) && Math.abs(lng) <= 180;
  const destination = located ? `${lat},${lng}` : mapSearchAddress(address);
  const googleMapsUrl = `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", destination, travelmode: "driving" })}`;
  const wazeUrl = wazeDirections(destination, located);
  useEffect(() => {
    dialog.current?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    let cancelled = false;
    let map: LeafletMap | undefined;
    async function initialize() {
      try {
        const L = await import("leaflet");
        if (cancelled || !container.current) return;
        map = L.map(container.current, { zoomControl: false }).setView(located ? [lat, lng] : [40.3725, 49.8533], located ? 16 : 13);
        L.control.zoom({ position: "topright" }).addTo(map);
        const tiles = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
        });
        let tilesLoaded = false;
        tiles.on("tileload", () => { tilesLoaded = true; if (!cancelled) setError(""); });
        tiles.on("load", () => {
          if (!cancelled && !tilesLoaded) setError("Xəritə yüklənmədi. Ünvanı aşağıdakı xəritə tətbiqlərindən birində aça bilərsiniz.");
        });
        tiles.addTo(map);
        const markerIcon = L.divIcon({ className: styles.mapPin, html: '<span></span>', iconSize: [34, 44], iconAnchor: [17, 44] });
        L.marker(located ? [lat, lng] : [40.3725, 49.8533], { icon: markerIcon }).addTo(map);
        map.invalidateSize();
      } catch { if (!cancelled) setError("Xəritə yüklənmədi. Yenidən cəhd edin."); }
    }
    if (located) void initialize();
    return () => { cancelled = true; map?.remove(); document.body.style.overflow = previous; };
  }, [lat, lng, located]);
  return <dialog ref={dialog} className={styles.mapDialog} aria-labelledby="business-map-title" onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) { const bounds = event.currentTarget.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) onClose(); } }}><header><div><h2 id="business-map-title">{business.title}</h2><p>{address}</p></div><button onClick={onClose} aria-label="Bağla"><X size={24}/></button></header>{located && <div ref={container} className={styles.locationMap}/>}
    <button type="button" className={styles.copyAddress} onClick={async () => {
      try { await navigator.clipboard.writeText(address); setCopyStatus("Ünvan kopyalandı"); }
      catch { setCopyStatus("Ünvanı yuxarıdakı mətndən seçib kopyalayın."); }
    }}>
      <Copy size={15} aria-hidden="true"/>Ünvanı kopyala
    </button>
    <span role="status" className={styles.copyStatus}>{copyStatus}</span>
    {error && <p className={styles.mapStatus} role="status">{error}</p>}<footer className={styles.mapDirections}><a href={googleMapsUrl} target="_blank" rel="noopener noreferrer"><img src="https://cdn.simpleicons.org/googlemaps/4285F4" alt="" width="23" height="23"/><span>Google Maps ilə get</span><ExternalLink size={15}/></a><a href={wazeUrl} target="_blank" rel="noopener noreferrer"><img src="https://cdn.simpleicons.org/waze/33B5E5" alt="" width="25" height="25"/><span>{located ? "Waze ilə get" : "Waze-də axtar"}</span><ExternalLink size={15}/></a></footer></dialog>;
}
