"use client";

import { loginViewClick, openLoginModal } from "@/features/auth/login-modal-store";
import { ProfileAvatar } from "@/components/profile-avatar";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { LockKeyhole, Home, ChevronRight, UserRound, Pencil, Trash2, Megaphone, Store, Rss, Clock, CircleAlert, LoaderCircle, ScanLine, X, Plus, LayoutGrid, List, ChartColumn, Wallet, Rocket } from "lucide-react";
import { PromotionReminders } from "./promotion-reminders";
import { AccountCosts } from "./account-costs";
import { PromoteListingDialog } from "@/features/payments/service-dialogs";
import { AccountStatistics } from "./account-statistics";
import { ListingCard } from "@/features/listings/listing-card";
import { ownerListing } from "@/features/listings/listing-facts";
import { type Listing } from "@/features/listings/data";
import { accountJson, accountSignal } from "@/features/auth/account-scope";
import { deleteAccount, uploadProfileImage, useSession } from "@/features/auth/session";
import { DeleteAccountDialog } from "./delete-account-dialog";
import type { Customer } from "@/features/auth/types";
import { formatPostDate } from "@/features/posts/api";
import { AccountPosts } from "./account-posts";
import { AccountBusinesses } from "./account-businesses";
import { AvatarCrop } from "./avatar-crop";
import { maxTempImageBytes } from "@/features/uploads/image-file-name";
import { formatMobileNumber, rememberRecoveryPhone } from "@/features/auth/phone";
import { ProfileDialog } from "./profile-dialog";
import styles from "./account-cabinet.module.css";

const tabs = [
  { id: "profile", label: "Məlumatlarım", icon: UserRound, create: "/account/profile" },
  { id: "listings", label: "Elanlarım", icon: Megaphone, create: "/ad/create" },
  { id: "businesses", label: "Bizneslərim", icon: Store, create: "/ownerships/create" },
  { id: "posts", label: "Bloqlarım", icon: Rss, create: "/posts/create" },
  // Statistics and costs are report sections: each has its own colour, unlike the three content sections above
  { id: "statistics", label: "Statistika", icon: ChartColumn, create: "/ad/create", tone: "statistics" },
  { id: "costs", label: "Xərclər", icon: Wallet, create: "/ad/create", tone: "costs" },
] as { id: string; label: string; icon: typeof UserRound; create: string; tone?: "statistics" | "costs" }[];
const statuses = [
  { id:"ACTIVE", label: "Aktiv", icon: Megaphone }, { id:"ENTRY", label: "İlkin yoxlanışda", icon: Clock },
  { id:"FINISHED", label: "Vaxtı bitmiş", icon: CircleAlert }, { id:"PENDING", label: "Yoxlanışda", icon: LoaderCircle },
  { id:"REWORK", label: "Dəyişiklik yoxlanılır", icon: Clock }, { id:"REEDIT", label: "Düzəliş tələb olunur", icon: ScanLine }, { id:"CANCELLED", label: "Ləğv edilib", icon: X },
];
type CabinetProps = {
  section: string;
  initialCustomer: Customer;
  listingUpdated?: boolean;
  listingCreated?: boolean;
};

export function AccountCabinet(props: CabinetProps) {
  const session=useSession();
  const customer=session.customer;
  const closingAccount=useRef(false);
  useEffect(()=>{
    if (!closingAccount.current && !session.loading && !customer && !session.error && !window.location.pathname.startsWith("/login"))
      openLoginModal({next:window.location.pathname+window.location.search,home:true});
  },[session.loading,customer,session.error]);
  if (!customer) return session.error ? <p role="alert">{session.error}</p> : <LoadingSpinner label="Hesab yoxlanılır"/>;
  return <CustomerCabinet key={customer.id} {...props} initialCustomer={customer} onDelete={async password=>{
    closingAccount.current=true;
    try { await deleteAccount(password); }
    catch (error) { closingAccount.current=false; throw error; }
  }}/>;
}

function centerCurrentTab(nav: HTMLElement | null) {
  const active = nav?.querySelector<HTMLElement>('[aria-current="page"], [aria-pressed="true"]');
  if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
  const navBox = nav.getBoundingClientRect(), box = active.getBoundingClientRect();
  nav.scrollLeft += box.left - navBox.left - (navBox.width - box.width) / 2;
}

function CustomerCabinet({section,initialCustomer,listingUpdated,listingCreated,onDelete}:CabinetProps & {onDelete:(password:string)=>Promise<void>}) {
  const customer=initialCustomer;
  const [crop, setCrop] = useState<File>();
  const params = useSearchParams();
  const status = Math.max(0, statuses.findIndex(item => item.id === params.get("status")));
  const rawPage = Number(params.get("page"));
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  function selectPage(index: number, next: number, replace = false) {
    const url = new URL(window.location.href);
    url.searchParams.set("status", statuses[index].id);
    url.searchParams.set("page", String(next));
    if (replace) window.history.replaceState(null, "", url);
    else window.history.pushState(null, "", url);
  }
  const [items, setItems] = useState<Listing[]>([]);
  const [counts,setCounts]=useState<Record<string,number>>({});
  const [lastPage,setLastPage]=useState(1);
  const [loading,setLoading]=useState(true),[loadError,setLoadError]=useState("");
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(section!=="listings")return;
    const controller=new AbortController();setLoading(true);setLoadError("");setItems([]);
    void accountJson(`/api/my/ads?status=${statuses[status].id}&page=${page}`, { signal: controller.signal }).then(({ response, payload }) => {
      if(!response.ok)throw new Error(payload?.message||"Elanlar yüklənmədi.");
      if(!Array.isArray(payload?.data?.items))throw new Error("Elan cavabı düzgün deyil.");
      if(controller.signal.aborted)return;
      setItems(payload.data.items.map(ownerListing));setCounts(payload.data.counts);setLastPage(payload.data.meta.last_page||1);
    }).catch(error=>{if(!controller.signal.aborted)setLoadError(error.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[section,status,page,attempt,customer.id]);
  const [listView, setListView] = useState(false);
  const router = useRouter();
  const tabsNav = useRef<HTMLElement>(null);
  const statusNav = useRef<HTMLDivElement>(null);
  useEffect(() => centerCurrentTab(tabsNav.current), [section]);
  useEffect(() => centerCurrentTab(statusNav.current), [section, status, counts]);
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const deleteCancel = useRef<HTMLButtonElement>(null);
  const editListing = (item: Listing) => router.push(`/ad/create?type=${item.adType || "offer"}&edit=${encodeURIComponent(item.id)}`);
  const [deleting, setDeleting] = useState<Listing | null>(null);
  /** The ad a paid service (VIP / Premium / Təcili) is being bought for; only active ads can be promoted */
  const [promoting, setPromoting] = useState<Listing | null>(null);
  function moderation(item: Listing) {
    if (!["REEDIT", "CANCELLED"].includes(statuses[status].id)) return null;
    return <p className={styles.moderation}>{item.inactive?.reason || <Link prefetch={false} href={`/ad/${item.slug}`}>Yoxlama təfərrüatları</Link>} {canEdit && <button type="button" onClick={() => editListing(item)}>Düzəliş et</button>}</p>;
  }
  const canPromote = statuses[status].id === "ACTIVE";
  const canEdit = canPromote || statuses[status].id === "REEDIT";
  const [deletePending, setDeletePending] = useState(false);
  const deleteLock = useRef(false);
  const name = customer.full_name;
  const [avatar, setAvatar] = useState<string | undefined>(initialCustomer.logo || undefined);
  const [avatarPending, setAvatarPending] = useState(false);
  const avatarLock = useRef(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [review, setReview] = useState("");
  useEffect(() => {
    if (!listingUpdated && !listingCreated) return;
    setReview(listingCreated ? "PENDING" : "REWORK");
    const url = new URL(window.location.href);
    const message = url.searchParams.get("reminder") === "failed"
      ? "Elan qəbul edildi. Reklam seçimi saxlanmadı. Təsdiqdən sonra «Reklam et» seçin."
      : "Elan qəbul edildi. İlkin yoxlanışın nəticəsini izləyə bilərsiniz.";
    const updateMessage = url.searchParams.get("videoCover") === "failed"
      ? "Elan təsdiqə göndərildi. Videonun yeri saxlanmadı. Elanı yenidən redaktə edib sıranı dəyişin."
      : "Dəyişikliklər təsdiqləndikdən sonra görünəcək.";
    setNotice(listingCreated ? message : updateMessage);
    url.searchParams.delete("videoCover");
    url.searchParams.delete("reminder");
    url.searchParams.delete("updated");
    url.searchParams.delete("created");
    window.history.replaceState(null, "", url);
  }, [listingUpdated, listingCreated]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => { setNotice(""); setReview(""); }, 8000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const [scheduled, setScheduled] = useState(false);
  useEffect(() => {
    if (!scheduled || !deleting) return;
    const account = accountSignal();
    const timer = window.setTimeout(() => {
      setScheduled(false);
      if (!account.aborted) void confirmDelete(account);
    }, 5000);
    return () => window.clearTimeout(timer);
    // The confirmed item is captured when the user starts the undo window.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduled, deleting]);
  function closeDeleteDialog() {
    setScheduled(false);
    if (!deleteLock.current) setDeleting(null);
  }

  async function confirmDelete(account: AbortSignal) {
    if (!deleting || deleteLock.current) return;
    deleteLock.current = true;
    setDeletePending(true);
    setReview("");
    setNotice("");
    try {
      const { response, payload } = await accountJson(`/api/my/ads/${encodeURIComponent(deleting.id)}`, { method: "DELETE" }, account);
      if (!response.ok || payload?.success !== true) throw new Error(payload?.message || "Elan silinmədi.");

      setItems(current => current.filter(item => item.id !== deleting.id));
      setCounts(current => {
        const key = statuses[status].id;
        return { ...current, [key]: Math.max(0, (current[key] ?? 1) - 1) };
      });
      if (page > 1 && items.length === 1) selectPage(status, page - 1, true);
      setAttempt(value => value + 1);
      setNotice("Elan uğurla silindi.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Elan silinmədi.");
    } finally {
      deleteLock.current = false;
      setDeletePending(false);
      setDeleting(null);
    }
  }
  useEffect(() => {
    if (!deleting) return;
    deleteDialog.current?.showModal();
    deleteCancel.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = overflow; };
  }, [deleting]);

  useEffect(() => { setAvatar(customer.logo || undefined); }, [customer.logo]);

  async function changeAvatar(file?: File) {
    if (!file || avatarLock.current) return;
    avatarLock.current = true;
    setAvatarPending(true);
    setNotice("");
    try {
      setAvatar(await uploadProfileImage(file));
      setNotice("Profil şəkli uğurla yeniləndi.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Profil şəkli yüklənmədi.";
      setNotice(message);
      return message;
    } finally {
      avatarLock.current = false;
      setAvatarPending(false);
    }
  }
  const tab = tabs.find(item => item.id === section) ?? tabs[0];
  const profileContent = <>
        <div className={styles.avatarRow}>
          <span className={styles.avatar}><ProfileAvatar src={avatar} size={38} alt="Profil şəkli"/></span>
          <label className={styles.upload} aria-busy={avatarPending}>
            {avatarPending ? <LoadingSpinner size="inline" label="Profil şəkli yüklənir"/> : "Şəkli dəyiş"}
            <input type="file" accept="image/jpeg,image/png" aria-label="Profil şəklini dəyiş" disabled={avatarPending}
              onChange={event => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (!file) return;
                if (!["image/jpeg","image/png"].includes(file.type) || !file.size || file.size > maxTempImageBytes) {
                  setNotice("10 MB-dək JPG və ya PNG şəkil seçin."); return;
                }
                setCrop(file); }}/>
          </label>
        </div>
        <h2>{name}</h2><p className={styles.email}>{customer.email}</p>
        {(!customer.email || !customer.mobile_number) && <button type="button" className={styles.profileAction} onClick={() => setProfileOpen(true)}>Əlaqə məlumatını tamamla</button>}
        <button className={styles.profileAction} onClick={() => setProfileOpen(true)}>Şəxsi məlumatlar <ChevronRight size={16}/></button>
        <Link prefetch={false} className={`${styles.profileAction} ${styles.passwordAction}`} href="/forgot-password" onClick={event => { rememberRecoveryPhone(formatMobileNumber(customer.mobile_number)); loginViewClick(event, "forgot", window.location.pathname + window.location.search); }}>Şifrəni SMS ilə bərpa et <LockKeyhole size={16}/></Link>
        <button className={`${styles.profileAction} ${styles.dangerAction}`} onClick={() => setDeleteAccountOpen(true)}>Hesabı sil <Trash2 size={16}/></button>
        <div className={styles.profileDetails}><div><span>Telefon nömrəsi</span><strong>{customer.mobile_number || "Qeyd edilməyib"}</strong></div><div><span>E-poçt ünvanı</span><strong>{customer.email || "Qeyd edilməyib"}</strong></div><div><span>Qeydiyyat tarixi</span><strong>{formatPostDate(customer.created_at) || "Qeyd edilməyib"}</strong></div></div>
  </>;
  return <div className={`page-shell-wide ${styles.page}`}>
    <nav className={`${styles.breadcrumb} ${styles.desktopOnly}`} aria-label="Səhifə yolu"><Link prefetch={false} href="/" aria-label="Ana səhifə"><Home size={16}/></Link><ChevronRight size={14}/><span>Şəxsi kabinet</span><ChevronRight size={14}/><strong>{tab.label}</strong></nav>
    <div className={`${styles.layout} ${styles.tabLayout} ${section === "profile" ? styles.profileLayout : ""}`}>
      {section !== "profile" && <aside className={`${styles.profile} ${styles.desktopProfile}`} aria-label="Şəxsi məlumatlar">{profileContent}</aside>}
      <section className={`${styles.content} ${section !== "listings" ? styles.businessContent : ""}`} aria-label="Paylaşımlarım">
        <div className={styles.tabRow}><nav className={styles.tabs} aria-label="Kabinet bölmələri" ref={tabsNav}>{tabs.map(({ id, label, icon: Icon, tone }) => <Link prefetch={false} key={id} href={`/account/${id}`} className={`${section === id ? styles.activeTab : ""} ${tone === "statistics" ? styles.statisticsTab : tone === "costs" ? styles.costsTab : ""} ${id === "profile" && section !== "profile" ? styles.mobileProfileTab : ""}`} aria-current={section === id ? "page" : undefined}><Icon size={20}/>{label}</Link>)}</nav>{section !== "profile" && section !== "statistics" && section !== "costs" && <button className={styles.viewToggle} onClick={() => setListView(value => !value)} aria-label={listView ? "Kart görünüşü" : "Siyahı görünüşü"}>{listView ? <LayoutGrid size={19}/> : <List size={21}/>}</button>}</div>
        {section === "listings" && <div ref={statusNav} className={styles.statuses} aria-label="Paylaşım statusu">{statuses.map(({ id, label, icon: Icon }, index) => <button key={label} className={status === index ? styles.activeStatus : ""} onClick={() => selectPage(index, 1)} aria-pressed={status === index}><Icon size={18}/>{label} <span>({counts[id] ?? 0})</span></button>)}</div>}
        {section === "listings" && <PromotionReminders owner={customer.id}
          active={canPromote && !loading && !loadError ? items : []} onPaid={() => setAttempt(value => value + 1)}/>}
        {section === "profile" ? (<section className={`${styles.profile} ${styles.profileTab}`} aria-label="Şəxsi məlumatlar">
        {profileContent}
      </section>) : section === "statistics" ? <AccountStatistics/> : section === "costs" ? <AccountCosts/> : section === "businesses" ? <AccountBusinesses listView={listView}/> : section === "posts" ? <AccountPosts listView={listView}/> : section === "listings" && loading ? <LoadingSpinner label="Elanlar yüklənir" size="page"/> : section === "listings" && loadError ? <p role="alert" style={{padding:24}}>{loadError} <button type="button" onClick={()=>setAttempt(value=>value+1)}>Yenidən cəhd et</button></p> : section === "listings" && items.length ? (listView ? <div className={styles.tableWrap}><table className={styles.listingTable}><caption className="sr-only">Elanlarım</caption><thead><tr><th scope="col">Şəkil</th><th scope="col">Elan adı</th><th scope="col">Qiymət</th><th scope="col">Mağaza / istifadəçi</th><th scope="col">Tarix</th><th scope="col">Əməliyyat</th></tr></thead><tbody>{items.map(item => <tr key={item.id}><td><Link prefetch={false} href={`/ad/${item.slug}`} aria-label={item.title}><img className={styles.tableImage} src={item.image} alt={item.title} loading="lazy"/></Link></td><td><Link prefetch={false} className={styles.tableTitle} href={`/ad/${item.slug}`}>{item.title}</Link>{moderation(item)}</td><td className={styles.tablePrice}>{item.price}</td><td>{name}</td><td className={styles.tableDate}>{item.age}</td><td><div className={styles.tableActions}>{canPromote && <button type="button" className={styles.promoteAction} onClick={() => setPromoting(item)} aria-label={`${item.title} — reklam et`}><Rocket size={15}/><span>Reklam et</span></button>}{canEdit && <button type="button" onClick={() => editListing(item)} aria-label={`${item.title} — redaktə et`}><Pencil size={15}/><span>Redaktə et</span></button>}<button type="button" onClick={() => setDeleting(item)} aria-label={`${item.title} — sil`}><Trash2 size={15}/><span>Sil</span></button></div></td></tr>)}</tbody></table></div> : <div className={`listing-grid ${styles.grid}`}>{items.map(item => <div key={item.id} className={styles.cabinetCard}><ListingCard listing={item} onPromote={canPromote ? () => setPromoting(item) : undefined} onEdit={canEdit ? () => editListing(item) : undefined} onDelete={() => setDeleting(item)}/>{moderation(item)}</div>)}</div>) : <div className={styles.empty}><tab.icon size={36}/><h2>Hələ paylaşım yoxdur</h2><p>Bu bölmədəki paylaşımlarınız burada görünəcək.</p><Link prefetch={false} href={tab.create}><Plus size={16}/> Paylaşım yarat</Link></div>}
        {section==="listings"&&!loading&&!loadError&&lastPage>1&&<nav aria-label="Elan səhifələri" style={{display:"flex",justifyContent:"center",gap:14,padding:20}}><button type="button" disabled={page<=1} onClick={()=>selectPage(status, page - 1)}>Əvvəlki</button><span>{page} / {lastPage}</span><button type="button" disabled={page>=lastPage} onClick={()=>selectPage(status, page + 1)}>Növbəti</button></nav>}
      </section>
    </div>
    {notice && <p className={styles.notice} role="status">{notice}{review && <Link prefetch={false} href={`/account/listings?status=${review}`} onClick={() => { setNotice(""); setReview(""); }}>Yoxlanışı izlə</Link>}<button onClick={() => { setNotice(""); setReview(""); }} aria-label="Bağla"><X size={16}/></button></p>}
    {crop && <AvatarCrop file={crop} cancel={() => setCrop(undefined)} confirm={file => { setCrop(undefined); void changeAvatar(file); }}/>}
    {profileOpen && <ProfileDialog key={customer.id} customer={customer} onClose={() => setProfileOpen(false)}/>}
    {deleteAccountOpen && <DeleteAccountDialog onClose={() => setDeleteAccountOpen(false)} onConfirm={async password => {
      await onDelete(password);
      router.replace("/login?accountDeleted=1"); router.refresh();
    }}/>}
    {promoting && <PromoteListingDialog listing={promoting} onClose={() => setPromoting(null)} onPaid={() => setAttempt(value => value + 1)}/>}
    {deleting && <dialog ref={deleteDialog} className={`${styles.dialog} ${styles.deleteDialog}`} aria-labelledby="delete-listing-title" aria-describedby="delete-listing-description" aria-busy={deletePending} onCancel={event => { event.preventDefault(); closeDeleteDialog(); }} onClick={event => { if (event.target === event.currentTarget) { const bounds = event.currentTarget.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDeleteDialog(); } }}>
      <button type="button" className={styles.close} onClick={closeDeleteDialog} disabled={deletePending} aria-label="Bağla"><X size={19}/></button>
      <h2 id="delete-listing-title">Elanı silməyə əminsiniz?</h2><p id="delete-listing-description">“{deleting.title}” siyahınızdan silinəcək.</p>
      <div className={styles.deleteActions}>
        <button type="button" ref={deleteCancel} disabled={deletePending} onClick={closeDeleteDialog}>{scheduled ? "Geri al" : "Xeyr"}</button>
        <button type="button" disabled={deletePending || scheduled} onClick={() => { setScheduled(true); deleteCancel.current?.focus(); }}>{deletePending ? "Silinir…" : scheduled ? "5 saniyədən sonra silinəcək" : "Bəli, sil"}</button>
      </div>
    </dialog>}
  </div>;
}
