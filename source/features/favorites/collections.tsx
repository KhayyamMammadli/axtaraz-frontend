"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collectionKey,collectionItems,saveCollection,type CollectionItem } from "./saved-lists";
import { useFavorites } from "./favorites-store";
import { useFavoriteTray } from "./favorite-tray-store";
import styles from "./favorites.module.css";

export function CollectionPicker({owner,done}:{owner?:number;done:()=>void}) {
  const {recent}=useFavorites();
  const {items}=useFavoriteTray();
  const item=items.find(row=>recent?.added && row.kind===recent.kind && row.id===recent.id);
  const [error,setError]=useState("");
  if (!item) return null;
  function choose(name:string){
    if(!item || typeof item.id !== "number" || !name)return;
    try {
      const saved=collectionItems(localStorage.getItem(collectionKey(owner))||"[]");
      const next=[{kind:item.kind,id:item.id,title:item.title,href:item.href,name},...saved.filter(row=>row.kind!==item.kind || row.id!==item.id)];
      if (!collectionItems(JSON.stringify(next)).some(row=>row.kind===item.kind && row.id===item.id) || !saveCollection(next,owner)) {
        setError("Kolleksiyaya əlavə edilmədi.");return;
      }
      done();
    } catch {setError("Brauzerdə saxlanma bağlıdır.");}
  }
  return <><select aria-label="Bu cihazda kolleksiya seçin" value="" onChange={event=>choose(event.target.value)}>
    <option value="">Kolleksiya</option>
    <option>Sonra bax</option>
    <option>Müqayisə üçün</option>
  </select>{error && <span role="alert">{error}</span>}</>;
}

export function Collections({owner}:{owner?:number}){
  const [items,setItems]=useState<CollectionItem[]>([]);
  const [failed,setFailed]=useState(false);
  const {ids}=useFavorites();
  useEffect(()=>{
    const sync=()=>{
      try { setItems(collectionItems(localStorage.getItem(collectionKey(owner))||"[]")); }
      catch { setFailed(true); }
    };
    sync();
    window.addEventListener("storage",sync);
    window.addEventListener("axtar-collections",sync);
    return ()=>{window.removeEventListener("storage",sync);window.removeEventListener("axtar-collections",sync);};
  },[owner]);
  const visible=items.filter(item=>ids[item.kind].includes(item.id));
  return <details className={styles.savedSearches}>
    <summary>Kolleksiyalar · {visible.length}</summary>
    {!visible.length && <p>Favoritə əlavə edəndə kolleksiya seçin. Kolleksiyalar yalnız bu cihazda saxlanır.</p>}
    {failed && <p role="alert">Kolleksiyaları saxlamaq mümkün olmadı.</p>}
    {visible.map(item=><div key={item.kind+":"+item.id}>
      <Link prefetch={false} href={item.href}><b>{item.name}</b> · {item.title}</Link>
      <button type="button" onClick={()=>setFailed(!saveCollection(items.filter(row=>row!==item),owner))}>Kolleksiyadan çıxar</button>
    </div>)}
  </details>;
}
