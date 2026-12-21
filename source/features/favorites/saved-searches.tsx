"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { savedLinks, searchBookmark } from "./saved-lists";
import styles from "./favorites.module.css";

export function SavedSearches({owner}:{owner?: number}) {
  const key="axtar.saved-queries."+(owner??"guest");
  const [links,setLinks]=useState<string[]>([]);
  const [error,setError]=useState("");
  useEffect(()=>{
    const load=()=>{
      try { setLinks(savedLinks(localStorage.getItem(key) || "[]",window.location.origin)); }
      catch { setError("Brauzerdə saxlanma bağlıdır."); }
    };
    load();
    window.addEventListener("storage",load);
    return ()=>window.removeEventListener("storage",load);
  },[key]);
  function save(next:string[]) {
    try {
      localStorage.setItem(key,JSON.stringify(next));setLinks(next);setError("");return true;
    } catch { setError("Brauzerdə saxlamaq mümkün olmadı.");return false; }
  }
  function add(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const link=searchBookmark(String(new FormData(event.currentTarget).get("link")||""),window.location.origin);
    if(!link){setError("Axtar.az nəticə səhifəsinin keçidini daxil edin. Şəkilli axtarışlar saxlanmır.");return;}
    const next=[link,...links.filter(item=>item!==link)];
    if(next.length>30){setError("30 axtarış saxlanıb. Əvvəlcə birini silin.");return;}
    if(save(next))event.currentTarget.reset();
  }
  return <details className={styles.savedSearches}>
    <summary>Saxlanmış axtarışlar · {links.length}</summary>
    <form onSubmit={add}>
      <input name="link" aria-label="Axtarış nəticələrinin keçidi" required maxLength={4096} placeholder="Axtarış keçidini yapışdırın"/>
      <button type="submit">Bu cihazda saxla</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {links.map(link=><div key={link}>
      <Link prefetch={false} href={link}>{new URLSearchParams(link.split("?")[1]).get("title") || "Filtrlənmiş axtarış"} <small>{link.slice(13)}</small></Link>
      <button type="button" onClick={()=>save(links.filter(item=>item!==link))}>Sil</button>
    </div>)}
  </details>;
}
