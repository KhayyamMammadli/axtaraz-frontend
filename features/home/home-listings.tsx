"use client";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useRef,useState,type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { ListingCard } from "@/features/listings/listing-card";
import type { HomeProducts } from "./products-api";
import styles from "./home-listings.module.css";
export function HomeListings({initial,banner}:{initial:HomeProducts|null;banner:ReactNode}){
 const [items,setItems]=useState(initial?.items||[]),[total,setTotal]=useState(initial?.total||0),[offset,setOffset]=useState(initial?.nextOffset||0);
 const [loaded,setLoaded]=useState(!!initial),[pending,setPending]=useState(false),[error,setError]=useState(initial?"":"Elanlar yüklənmədi.");
 const lock=useRef(false);
 async function more(){
  if(lock.current)return;lock.current=true;setPending(true);setError("");
  try{const response=await fetch(`/api/home-products?offset=${offset}&limit=${loaded?10:25}`);const payload=await response.json();if(!response.ok||!Array.isArray(payload.items)||!Number.isInteger(payload.nextOffset))throw new Error(payload.message||"Elanlar yüklənmədi.");
   setItems(current=>[...current,...payload.items].filter((item,index,all)=>all.findIndex(value=>value.id===item.id)===index));setTotal(payload.total);setOffset(payload.nextOffset);setLoaded(true);
  }catch(error){setError(error instanceof Error?error.message:"Elanlar yüklənmədi.");}finally{setPending(false);lock.current=false;}
 }
 return <>
  <section className="listing-grid home-listings" aria-label="Elanlar">{items.slice(0,25).map(item=><ListingCard key={item.id} listing={item}/>)}</section>
  {loaded&&!items.length&&<p className="empty-state">Hazırda elan yoxdur.</p>}
  {banner}
  {items.length>25&&<section className="listing-grid home-listings" aria-label="Daha çox elan">{items.slice(25).map(item=><ListingCard key={item.id} listing={item}/>)}</section>}
  <div className={styles.more} aria-busy={pending}>
   {error&&<p role="alert">{error}</p>}
   {(!loaded||offset<total||error)&&<button type="button" disabled={pending} onClick={()=>void more()}>{pending ? <LoadingSpinner size="inline" label="Daha çox elan yüklənir"/> : <><ChevronDown size={19}/> {error ? "Yenidən cəhd et" : "Daha çox"}</>}</button>}
  </div>
 </>;
}
