"use client";
import { metroLine, placeMatch } from "@/features/search/place-search";
import { SearchMark } from "@/components/search-mark";
import { LoadingSpinner } from "@/components/loading-spinner";
import { Fragment, useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, ChevronRight, MapPin, TrainFront, X } from "lucide-react";
import { usePlaces } from "@/features/listings/use-places";
import styles from "./region-picker.module.css";

function MetroIcon() { return <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="12" stroke="currentColor" strokeWidth="2"/><path d="m7 18 4-10 3 7 3-7 4 10M6 18h5m6 0h5" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>; }
export function RegionPicker({ value, onChange, metros, onMetrosChange }: { value:string[];onChange:(value:string[])=>void;metros:string[];onMetrosChange:(value:string[])=>void }) {
  const [open,setOpen]=useState(false),[metroView,setMetroView]=useState(false),[query,setQuery]=useState("");
  const [draft,setDraft]=useState<string[]>(value),[draftMetros,setDraftMetros]=useState<string[]>(metros);
  const cities = usePlaces("cities", open);
  const baku = cities.data.find(city => city.id === 1);
  const bakuTitle = baku?.title || "Bakı";
  const subways = usePlaces(`subways/${baku?.id || 1}`, open && !!baku && draft.includes(bakuTitle));
  const source = metroView ? subways : cities;
  const root=useRef<HTMLDivElement>(null),trigger=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!open)return;
    const outside=(event:PointerEvent)=>{if(!root.current?.contains(event.target as Node))setOpen(false);};
    const escape=(event:KeyboardEvent)=>{if(event.key==="Escape"){event.preventDefault();setOpen(false);trigger.current?.focus();}};
    document.addEventListener("pointerdown",outside);document.addEventListener("keydown",escape);
    return ()=>{document.removeEventListener("pointerdown",outside);document.removeEventListener("keydown",escape);};
  },[open]);
  function toggleRegion(region:string){setDraft(current=>current.includes(region)?current.filter(value=>value!==region):[...current,region]);if(region===bakuTitle&&draft.includes(region))setDraftMetros([]);}
  function apply(){onChange(draft);onMetrosChange(draft.includes(bakuTitle)?draftMetros:[]);setOpen(false);trigger.current?.focus();}
  const items = source.data.flatMap(place => {
    const hit = placeMatch(place.title, query);
    return hit ? [{ ...place, hit, group: metroView ? metroLine(place.title) : "" }] : [];
  });
  if (metroView) items.sort((a, b) => a.group.localeCompare(b.group, "az"));
  return <div className={styles.wrap} ref={root}>
    <div className={styles.triggerRow}><button ref={trigger} type="button" className={`${styles.trigger} ${open?styles.open:""} ${value.length ? styles.selectedRegion : ""}`} title={value.length ? `${value.join(", ")}${metros.length ? ` · ${metros.length} metro` : ""}` : "Bölgələr"} aria-label={value.length ? `Seçilmiş bölgələr: ${value.join(", ")}${metros.length ? `, ${metros.length} metro` : ""}` : "Bölgələri seçin"} aria-expanded={open} aria-haspopup="dialog" onClick={()=>{setDraft(value);setDraftMetros(metros);setMetroView(false);setQuery("");setOpen(current=>!current);}}><MapPin size={16}/><span>{value.length===1?value[0]:value.length?`${value.length} bölgə`:"Bölgələr"}</span>{value.includes(bakuTitle)&&metros.length>0&&<span className={styles.metroSummary}><MetroIcon/><b>{metros.length}</b></span>}<ChevronDown size={15}/></button>{value.length>0&&<button type="button" className={styles.clear} aria-label="Bölgə və metro seçimini təmizlə" onClick={()=>{onChange([]);onMetrosChange([]);setDraft([]);setDraftMetros([]);}}><X size={15}/></button>}</div>
    {open&&<div className={styles.panel} role="dialog" aria-label={metroView?"Metro seçimi":"Bölgələri seçin"}>
      {metroView&&<button type="button" className={styles.back} onClick={()=>{setMetroView(false);setQuery("");}}><ArrowLeft size={18}/>Geri</button>}
      <div className={styles.search}><SearchMark size={18}/><input key={metroView?"metro":"region"} autoFocus value={query} onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==="Enter")event.preventDefault();}} placeholder={metroView?"Metro axtar...":"Bölgə axtar..."} aria-label={metroView?"Metro axtar":"Bölgə axtar"}/></div>
      <div className={styles.list} aria-busy={source.loading}>{source.loading && <LoadingSpinner label={metroView ? "Metro stansiyaları yüklənir" : "Bölgələr yüklənir"}/>}{source.error && <div className={styles.loadError}><p role="alert">{source.error}</p><button type="button" onClick={source.retry}>Yenidən cəhd et</button></div>}{!source.loading && !source.error && items.map((place,index)=>{ const item = place.title; return <Fragment key={place.id}>
        {place.group && place.group !== items[index - 1]?.group && <h3 className={styles.line}>{place.group}</h3>}<label className={(metroView?draftMetros:draft).includes(item)?styles.selected:""}><input type="checkbox" checked={(metroView?draftMetros:draft).includes(item)} onChange={()=>metroView?setDraftMetros(current=>current.includes(item)?current.filter(value=>value!==item):[...current,item]):toggleRegion(item)}/><span>{place.hit.before}{place.hit.match && <mark>{place.hit.match}</mark>}{place.hit.after}</span></label>
        {!metroView && place.id === baku?.id && draftMetros.length > 0 && <small className={styles.notice}>Bakı silinsə, bu stansiyalar da silinəcək — {draftMetros.join(", ")}</small>}{!metroView&&place.id===baku?.id&&draft.includes(bakuTitle)&&<button type="button" className={styles.metroLink} onClick={()=>{setMetroView(true);setQuery("");}}><TrainFront size={17}/><strong>Metro</strong><span>{draftMetros.length?`${draftMetros.length} metro`:"Fərqi yoxdur"}</span><ChevronRight size={15}/></button>}</Fragment>; })}{!source.loading&&!source.error&&!items.length&&<p>{metroView?"Metro":"Bölgə"} tapılmadı.</p>}</div>
      <div className={styles.actions}><button type="button" onClick={()=>{if(metroView)setDraftMetros([]);else{setDraft([]);setDraftMetros([]);}setQuery("");}}>Sıfırla</button><button type="button" onClick={metroView?()=>{setMetroView(false);setQuery("");}:apply}>Tətbiq et</button></div>
    </div>}
  </div>;
}
