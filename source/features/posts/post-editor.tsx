"use client";

import { ImagePicker } from "@/features/uploads/image-picker";
import { PublicPreview } from "@/components/public-preview";
import { PostDetail } from "./post-detail";

import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "@/features/auth/session";
import { openLoginModal } from "@/features/auth/login-modal-store";
import { uploadImage } from "@/features/uploads/upload-image";
import { ReorderButtons, useDragReorder } from "@/features/uploads/use-drag-reorder";
import { useUploadTrace } from "@/features/uploads/use-upload-trace";
import { CustomSelect } from "@/components/custom-select";
import { emptyPost, guestKey, handoffKey, readPostDraft, resumeGuest, saveDraft, type PostDraft } from "./post-draft";
import { confirmPostPublisher } from "./post-publisher";
import { postTags } from "./api";
import { EditorPreview } from "@/components/editor-preview";
import { ArrowLeft, PlusCircle, X } from "lucide-react";
import editor from "@/components/editor-layout.module.css";
import styles from "./post-editor.module.css";
import { ArticleEditor, type Picture } from "./article-editor";
import { articleDescription, imageSlot, maxPostImages, plainArticle } from "./article-images";

type Category = { id: number; title: string; children: Category[] };

export function PostEditor() {
  const router = useRouter();
  const [categories,setCategories] = useState<Category[]>([]);
  const [categoryLoading,setCategoryLoading] = useState(true);
  const [categoryError,setCategoryError] = useState("");
  const [categoryAttempt,setCategoryAttempt] = useState(0);
  useEffect(()=>{
    const controller=new AbortController();
    setCategoryLoading(true);setCategoryError("");
    void fetch("/api/business-options/category-tree",{signal:controller.signal}).then(async response=>{
      const payload=await response.json();
      if(!response.ok||payload.success!==true||!Array.isArray(payload.data))throw new Error("Invalid categories");
      if(!controller.signal.aborted)setCategories(payload.data);
    }).catch(()=>{if(!controller.signal.aborted)setCategoryError("Kateqoriyalar yüklənmədi.");}).finally(()=>{if(!controller.signal.aborted)setCategoryLoading(false);});
    return ()=>controller.abort();
  },[categoryAttempt]);
  const {customer, loading} = useSession();
  const trace = useUploadTrace(Boolean(customer));
  const [submitting,setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const [data,setData]=useState(emptyPost);
  const selectedCategory=categories.find(item=>String(item.id)===data.category);
  const subcategories=selectedCategory?.children||[];
  const selectedSubcategory=subcategories.find(item=>String(item.id)===data.subcategory);
  const [cover,setCover]=useState<Picture|null>(null);
  const [inline, setInline] = useState<(Picture | null)[]>([]);
  const [gallery,setGallery]=useState<Picture[]>([]);
  const [tag,setTag]=useState("");
  const [tags,setTags]=useState<string[]>([]);

  const [message,setMessage]=useState("");
  const [business, setBusiness] = useState("");
  const [businesses, setBusinesses] = useState<{ id: number; title: string }[]>([]);
  const [businessError, setBusinessError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [draft, setDraft] = useState<PostDraft | null>(null);
  const [ready, setReady] = useState("");
  const draftKey = loading ? "" : customer ? "axtar:post:v1:" + customer.id : guestKey;
  const selectedBusiness = businesses.find(item => String(item.id) === business);
  const [draftError, setDraftError] = useState(false);
  const loadedKey = useRef("");
  const continuing = useRef(false);
  const submitDisabled = loading || submitting || (!!customer && !trace.traceId);
  const submitLabel = customer ? "Yeni bloq yarat" : "Daxil ol və davam et";

  useEffect(() => {
    if (!draftKey || loadedKey.current === draftKey) return;
    const sameEditor = loadedKey.current === guestKey && continuing.current && draftKey !== guestKey;
    loadedKey.current = draftKey;
    continuing.current = false;
    let saved: PostDraft | null = null;
    let restored: PostDraft | null = null;
    try {
      saved = readPostDraft(sessionStorage.getItem(draftKey));
      if (draftKey === guestKey) {
        restored = saved;
        sessionStorage.removeItem(handoffKey);
      } else {
        const pending = sessionStorage.getItem(handoffKey) === "1";
        restored = resumeGuest(sessionStorage, draftKey);
        if (pending && saved) restored = readPostDraft(sessionStorage.getItem(guestKey));
        sessionStorage.removeItem(handoffKey);
      }
    } catch { setDraftError(true); }
    if (!sameEditor) {
      setData(restored?.data ?? emptyPost);
      setTags(restored?.tags ?? []);
      resetPictures(restored?.data.content ?? ""); setTag("");
      setMessage(restored ? "Qaralama bərpa edildi. Şəkilləri yenidən seçin." : "");
    }
    setBusiness("");
    setDraft(draftKey === guestKey ? null : saved);
    setReady(draftKey);
  }, [draftKey]);

  useEffect(() => {
    if (!draftKey || ready !== draftKey || draft) return;
    try {
      saveDraft(sessionStorage, draftKey, { data, tags, business });
      setDraftError(false);
    } catch { setDraftError(true); }
  }, [draftKey, ready, draft, data, tags, business]);

  function signIn() {
    continuing.current = true;
    try {
      saveDraft(sessionStorage, guestKey, { data, tags, business: "" });
      sessionStorage.setItem(handoffKey, "1");
    } catch { setDraftError(true); }
    openLoginModal({ next: "/posts/create" });
  }

  useEffect(() => {
    setBusinesses([]); setBusinessError(false);
    if (!customer) return;
    const controller = new AbortController();
    fetch("/api/my/ownerships?view=businesses", { signal: controller.signal, cache: "no-store" })
      .then(async res => {
        const payload = await res.json();
        if (!res.ok || !Array.isArray(payload.data)) throw new Error();
        if (!controller.signal.aborted) setBusinesses(payload.data.filter((row: {status: string}) => row.status === "active"));
      }).catch(() => { if (!controller.signal.aborted) setBusinessError(true); });
    return () => controller.abort();
  }, [customer, retry]);
  const urls=useRef(new Set<string>());
  useEffect(()=>{const current=urls.current;return ()=>current.forEach(url=>URL.revokeObjectURL(url));},[]);
  const field=(key:keyof typeof data)=>({value:data[key],onChange:(event:React.ChangeEvent<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>)=>setData(current=>({...current,[key]:event.target.value}))});
  function resetPictures(content: string) {
    urls.current.forEach(url => URL.revokeObjectURL(url));
    urls.current.clear();
    setInline(Array(content.split(imageSlot).length - 1).fill(null));
    setCover(null);
    setGallery([]);
  }
  function release(picture: Picture) {
    URL.revokeObjectURL(picture.url);
    urls.current.delete(picture.url);
  }
  function prepare(file: File): Picture | null {
    if (!["image/jpeg", "image/png"].includes(file.type) || file.size > 3 * 1024 * 1024) {
      setMessage("Yalnız 3 MB-dək JPEG və PNG şəkillər əlavə edin.");
      return null;
    }
    const url = URL.createObjectURL(file);
    urls.current.add(url);
    return { id: crypto.randomUUID(), url, name: file.name, file };
  }
  const galleryLimit = Math.min(30, maxPostImages - 1 - inline.length);
  function upload(files: FileList, isCover: boolean) {
    setMessage("");
    const added: Picture[] = [];
    for (const file of Array.from(files)) {
      if (added.length >= (isCover ? 1 : galleryLimit - gallery.length)) {
        setMessage(isCover ? "Bir üz qabığı seçin." : "Qalereya üçün şəkil həddinə çatdınız.");
        break;
      }
      const picture = prepare(file);
      if (picture) added.push(picture);
    }
    if (!added.length) return;
    if (isCover) {
      if (cover) release(cover);
      setCover(added[0]);
    } else setGallery(current => [...current, ...added]);
  }
  const description = articleDescription(data.content);
  /** Dragging a gallery picture changes only its index; the payload sends the file names in this order */
  const galleryOrder = useDragReorder(gallery, setGallery);
  function remove(picture:Picture,isCover:boolean){release(picture);if(isCover)setCover(null);else setGallery(current=>current.filter(item=>item.id!==picture.id));}
  function addTag() {
    setTags(current => postTags({ tags: [...current, tag] }));
    setTag("");
  }
  async function submit(event:FormEvent) {
    event.preventDefault();
    if(submitLock.current)return;
    if (loading) return;
    if (!plainArticle(description)) { setMessage("Məqalənin mətnini yazın."); return; }
    if (data.content.includes("[[axtar-image:")) { setMessage("Mətnə şəkil əlavə etmək üçün redaktorun düyməsindən istifadə edin."); return; }
    const embedded = inline.filter((picture): picture is Picture => !!picture);
    if (embedded.length !== inline.length || embedded.length + gallery.length >= maxPostImages) {
      setMessage("Mətnin içindəki çatışmayan şəkilləri yenidən seçin və ya silin.");
      return;
    }
    if (!customer) { signIn(); return; }
    if (draft) { setMessage("Əvvəlcə qaralamanı bərpa edin və ya silin."); return; }
    if ((data.category && !selectedCategory) || (data.subcategory && !selectedSubcategory)) {
      setMessage("Kateqoriya dəyişib. Bölməni və alt kateqoriyanı yenidən seçin.");
      return;
    }
    if (business && !selectedBusiness) { setMessage("Aktiv biznesi və ya şəxsi hesabı seçin."); return; }
    if(!trace.traceId){setMessage("Yükləmə sessiyasının hazırlanmasını gözləyin.");return;}
    if(!cover){setMessage("Üz qabığını əlavə edin.");return;}
    submitLock.current=true;setSubmitting(true);setMessage("");
    try {
      const pictures=[cover,...embedded,...gallery];
      const names:string[]=[];
      for(const [index,picture] of pictures.entries()) {
        if(picture.uploadedName){names.push(picture.uploadedName);continue;}
        setMessage(`${picture.name} · ${index+1}/${pictures.length} · Qalan ${pictures.length - index - 1}`);
        const uploadedName=await uploadImage(trace.traceId,picture.file);
        names.push(uploadedName);
        if(picture.id===cover.id)setCover(current=>current?.id===picture.id?{...current,uploadedName}:current);
        else if (embedded.includes(picture)) setInline(current => current.map(item => item?.id === picture.id ? { ...item, uploadedName } : item));
        else setGallery(current=>current.map(item=>item.id===picture.id?{...item,uploadedName}:item));
      }
      if (selectedBusiness && !await confirmPostPublisher(selectedBusiness.id)) {
        setRetry(value => value + 1);
        throw new Error("Biznes adından paylaşım icazəsi təsdiqlənmədi. Biznesi yenidən yoxlayın.");
      }
      setMessage("Bloq göndərilir…");
      const response=await fetch("/api/my/posts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({title:data.title,short_description:data.short,description,ownership_id:selectedBusiness?.id ?? null,
        category_id:selectedCategory?.id, subcategory_id:selectedSubcategory?.id, tags: postTags({ tags: [...tags, tag] }), trace_id:trace.traceId,images:names})});
      const payload=await response.json();
      if(!response.ok || payload.success !== true || !Number.isInteger(payload.id)){
        const errors=payload.errors&&typeof payload.errors==="object"?[...new Set(Object.values(payload.errors).flat().filter(value=>typeof value==="string"))].join(" "):"";
        throw new Error(errors||payload.message||"Bloq yaradılmadı.");
      }
      try { sessionStorage.removeItem(draftKey); } catch { /* optional */ }
      router.replace("/account/posts");router.refresh();
    } catch(error){setMessage(error instanceof Error?error.message:"Bloq yaradılmadı.");}
    finally{submitLock.current=false;setSubmitting(false);}
  }
  function uploadBox(isCover: boolean) {
    return <ImagePicker title={isCover ? (cover ? "Üz qabığını dəyiş" : "Üz qabığı yüklə") : "Qalereya şəkilləri yüklə"}
      hint="JPG və ya PNG · hər biri 3 MB-dək" multiple={!isCover} onSelect={files => upload(files, isCover)} />;
  }
  return <div className={`page-shell ${styles.page} ${editor.editor}`} data-post-editor><div className={editor.heading}><Link prefetch={false} href="/posts" aria-label="Bloqlara qayıt"><ArrowLeft size={22}/></Link><h1>Yeni bloq yerləşdir</h1></div><div className={styles.layout}>
    <form id="post-editor-form" className={`${styles.form} ${editor.form}`} onSubmit={submit} noValidate={!customer} inert={submitting || loading}><h2>Bloq məlumatları</h2>
      {!loading && !customer && <div className={styles.guest}>
        <p>Dərc etmək üçün hesabınıza daxil olun.</p>
        <button type="button" onClick={signIn}>{submitLabel}</button>
      </div>}
      {draftError && <p role="alert">Qaralama yadda saxlanmadı. Səhifədən çıxmazdan əvvəl mətni kopyalayın.</p>}
      {draft && <div className={styles.draft}>Bu hesabda başqa qaralama var. Bərpa etsəniz, hazırkı mətn əvəzlənəcək.
        <div><button type="button" onClick={() => {
          setData(draft.data); setTags(draft.tags); setBusiness(draft.business); resetPictures(draft.data.content); setDraft(null);
        }}>Bərpa et</button>
        <button type="button" onClick={() => setDraft(null)}>Hesabdakı qaralamanı sil</button></div>
      </div>}
      {(!!businesses.length || business) && <label>Yayımlayan
        <select value={business} onChange={event => setBusiness(event.target.value)}>
          <option value="">Şəxsi hesab</option>
          {business && !selectedBusiness && <option disabled value={business}>Biznesi yenidən seçin</option>}
          {businesses.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
      </label>}
      {businessError && <p role="alert">Bizneslər yüklənmədi. <button type="button" onClick={() => setRetry(value => value + 1)}>Yenidən cəhd et</button></p>}
      {customer && !trace.traceId && (trace.error ? <p role="alert">{trace.error} <button type="button" onClick={trace.retry}>Yenidən cəhd et</button></p> : <LoadingSpinner label="Yükləmə sessiyası hazırlanır"/>)}<label><span>Başlıq <em>*</em></span><input required maxLength={150} placeholder="Bloqun başlığını yazın" {...field("title")}/></label><label><span>Qısa təsvir</span><input maxLength={250} placeholder="Oxucu nə öyrənəcək?" {...field("short")}/></label>
      <ArticleEditor content={data.content} pictures={inline} gallerySize={gallery.length}
        prepare={prepare} release={release} onChange={(content, pictures) => {
          setData(current => ({ ...current, content }));
          setInline(pictures);
          setMessage("");
        }}/>
      <div className={styles.uploadSection}><h3>Üz qabığı <em>*</em></h3>{uploadBox(true)}{cover&&<div className={styles.coverThumb}><img src={cover.url} alt={cover.name}/><button type="button" aria-label="Üz qabığını sil" onClick={()=>remove(cover,true)}><X size={17}/></button></div>}</div>
      <div className={styles.gallerySection}><h3>Qalereya şəkilləri <small>(istəyə bağlı)</small><span>{gallery.length} / {galleryLimit} şəkil</span></h3>{uploadBox(false)}<div className={styles.thumbnails}>{gallery.map((picture,index)=><div key={picture.id} {...galleryOrder.bind(index)}><ReorderButtons reorder={galleryOrder} index={index}/><img src={picture.url} alt={picture.name}/><button type="button" aria-label="Şəkli sil" onClick={()=>remove(picture,false)}><X size={13}/></button></div>)}</div></div>
      <small>Kateqoriya və etiketlər hələlik yalnız qaralamada saxlanır.</small>
      <div className={styles.fields}><div className={styles.selectField}><label htmlFor="post-category"><span>Kateqoriya</span></label><CustomSelect id="post-category" label="Kateqoriya" placeholder="Kateqoriya seçin" value={data.category} onChange={value=>setData(current=>({...current,category:value,subcategory:""}))} disabled={categoryLoading||!!categoryError} options={categories.map(item=>({value:String(item.id),label:item.title}))}/></div><div className={styles.selectField}><label htmlFor="post-subcategory"><span>Alt kateqoriya</span></label><CustomSelect id="post-subcategory" label="Alt kateqoriya" placeholder={!data.category ? "Əvvəl kateqoriya seçin" : subcategories.length ? "Alt kateqoriya seçin" : "Alt kateqoriya yoxdur"} disabled={!subcategories.length||categoryLoading} value={data.subcategory} onChange={value=>setData(current=>({...current,subcategory:value}))} options={subcategories.map(item=>({value:String(item.id),label:item.title}))}/></div></div>{categoryError&&<p role="alert">{categoryError} <button type="button" onClick={()=>setCategoryAttempt(value=>value+1)}>Yenidən cəhd et</button></p>}
      <label><span>Bloq üçün etiketlər</span><div className={styles.tagInput}><input maxLength={50} value={tag} onChange={event=>setTag(event.target.value)} placeholder="Daxil edin" onKeyDown={event=>{if(event.key==="Enter"||event.key===","){event.preventDefault();addTag();}}}/><button type="button" aria-label="Etiket əlavə et" onClick={addTag}><PlusCircle size={21}/></button></div></label><div className={styles.tags}>{tags.map(value=><span key={value}>{value}<button type="button" aria-label={`${value} etiketini sil`} onClick={()=>setTags(current=>current.filter(item=>item!==value))}><X size={12}/></button></span>)}</div>
      {message&&<p className={styles.message} role="status">{message}</p>}<div className={styles.submitRow}><label className={styles.terms}><input type="checkbox" required/><span>Bütün <a href="https://axtar.az/terms" target="_blank" rel="noreferrer">şərtlər</a> və <a href="https://axtar.az/rules" target="_blank" rel="noreferrer">qaydalarla</a> razıyam</span></label><button type="submit" disabled={submitDisabled}>{submitting ? "Göndərilir…" : submitLabel}</button></div>
    </form>
    <EditorPreview className={styles.preview} formId="post-editor-form" title="Bloqunuz belə görünəcək" submitLabel={submitLabel} submitDisabled={submitDisabled}>
      <PublicPreview>
        <PostDetail draft similar={[]} post={{
          id: 0, slug: "draft", title: data.title.trim() || "Bloqun başlığı",
          short_description: data.short.trim(), description,
          attachment_full: cover?.url, images_full: [...inline, ...gallery].map(item => item?.url ?? ""),
          // The current publishing endpoint drops category and tags. Do not promise them in the public preview.
          ownership_id: selectedBusiness?.id, ownership: selectedBusiness,
          created_by: customer ? { id: customer.id, name: customer.full_name, logo: customer.logo } : null,
        }}/>
      </PublicPreview>
    </EditorPreview>
  </div></div>;
}
