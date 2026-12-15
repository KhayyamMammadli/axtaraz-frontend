"use client";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useRef,useState,type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { ListingsWithBanners } from "@/features/banners/listings-with-banners";
import type { Listing } from "@/features/listings/data";
import type { FeedTab,HomeFeed } from "./feed-api";
import { FeedTabs } from "./feed-tabs";
import styles from "./home-listings.module.css";

type HomeListingsProps = {
 initial: HomeFeed | null;
 banner: ReactNode;
 businesses?: ReactNode;
 numberPreview?: readonly [Listing, Listing];
};

export function HomeListings({ initial, banner, businesses, numberPreview }: HomeListingsProps) {
 const [tab,setTab]=useState<FeedTab>("premium");
 const [items,setItems]=useState<Listing[]>(initial?.items||[]),[page,setPage]=useState(initial?.page||0),[lastPage,setLastPage]=useState(initial?.lastPage||0);
 const [loaded,setLoaded]=useState(!!initial),[pending,setPending]=useState(false),[error,setError]=useState(initial?"":"Elanlar yüklənmədi.");
 const lock=useRef(false),request=useRef(0);
 async function load(target:FeedTab,next:number){
  const id=++request.current;lock.current=true;setPending(true);setError("");
  try{const response=await fetch(`/api/home-feed?tab=${target}&page=${next}`);const payload=await response.json();if(!response.ok||!Array.isArray(payload.items))throw new Error(payload.message||"Elanlar yüklənmədi.");
   if(id!==request.current)return;
   setItems(current=>(next===1?payload.items:[...current,...payload.items]).filter((item:Listing,index:number,all:Listing[])=>all.findIndex(value=>value.id===item.id)===index));setPage(payload.page);setLastPage(payload.lastPage);setLoaded(true);
  }catch(error){if(id===request.current)setError(error instanceof Error?error.message:"Elanlar yüklənmədi.");}finally{if(id===request.current){setPending(false);lock.current=false;}}
 }
 function change(next:FeedTab){if(next===tab)return;setTab(next);setItems([]);setPage(0);setLastPage(0);setLoaded(false);void load(next,1);}
 function more(){if(lock.current)return;void load(tab,page+1);}
 const preview = tab === "premium" ? numberPreview : undefined;
 const displayedItems = preview ? [...items.slice(0, 1), ...preview, ...items.slice(1)] : items;
 return <>
  <FeedTabs active={tab} onChange={change}/>
  {preview && <p id="nomre-kartlari" className={styles.previewNote}>Qeydiyyat nişanı və mobil nömrə yerli sınaq kartlarıdır.</p>}
  {/* Banners of the panel placement "home_feed" after every N ads; the static promo banner while it has none */}
  <ListingsWithBanners items={displayedItems} previewIds={preview?.map(item => item.id)} placement="home_feed" firstGridInset={businesses} gridClassName="listing-grid home-listings" fallback={banner}/>
  {loaded&&!pending&&!items.length&&<p className="empty-state">Bu bölmədə hazırda elan yoxdur.</p>}
  <div className={styles.more} aria-busy={pending}>
   {error&&<p role="alert">{error}</p>}
   {(!loaded&&!pending||page<lastPage||error)&&<button type="button" disabled={pending} onClick={()=>void (loaded?more():load(tab,1))}>{pending ? <LoadingSpinner size="inline" label="Daha çox elan yüklənir"/> : <><ChevronDown size={19}/> {error ? "Yenidən cəhd et" : "Daha çox"}</>}</button>}
   {pending&&!items.length&&<LoadingSpinner size="inline" label="Elanlar yüklənir"/>}
  </div>
 </>;
}
