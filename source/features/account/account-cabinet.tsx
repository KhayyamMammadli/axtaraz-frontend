"use client";

import { loginViewClick, openLoginModal } from "@/features/auth/login-modal-store";
import { ProfileAvatar } from "@/components/profile-avatar";
import { SupportButton } from "@/features/support/support-button";
import { LoadingSpinner } from "@/components/loading-spinner";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { LockKeyhole, ChevronRight, Trash2, X, LayoutGrid, List } from "lucide-react";
import { PromotionReminders } from "./promotion-reminders";
import { AccountCosts } from "./account-costs";
import { PromoteListingDialog } from "@/features/payments/service-dialogs";
import { AccountStatistics } from "./account-statistics";
import { AccountListings, ListingFilters, statuses } from "./account-listings";
import listingStyles from "./account-listings.module.css";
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
import { accountSections } from "./account-sections";
import styles from "./account-cabinet.module.css";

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
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [loadedQuery, setLoadedQuery] = useState("");
  const query = `status=${statuses[status].id}&page=${page}`;
  // Never show the previous status's controls while the next request is starting.
  const loading = loadedQuery !== query;
  useEffect(() => {
    if (section !== "listings") return;
    const controller = new AbortController();
    setLoadedQuery("");
    setLoadError("");
    setItems([]);
    void accountJson(`/api/my/ads?${query}`, { signal: controller.signal }).then(({ response, payload }) => {
      if (!response.ok) throw new Error(payload?.message || "Elanlar yüklənmədi.");
      if (!Array.isArray(payload?.data?.items)) throw new Error("Elan cavabı düzgün deyil.");
      if (controller.signal.aborted) return;
      setItems(payload.data.items.map(ownerListing));
      setCounts(payload.data.counts ?? {});
      setLastPage(payload.data.meta?.last_page || 1);
    }).catch(error => {
      if (!controller.signal.aborted) setLoadError(error.message || "Elanlar yüklənmədi.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoadedQuery(query);
    });
    return () => controller.abort();
  }, [section, query, attempt, customer.id]);
  const [listView, setListView] = useState(false);
  const router = useRouter();
  const deleteDialog = useRef<HTMLDialogElement>(null);
  const deleteCancel = useRef<HTMLButtonElement>(null);
  const listingResults = useRef<HTMLDivElement>(null);
  const [deleting, setDeleting] = useState<Listing | null>(null);
  const focusAfterDelete = useRef<number | null>(null);
  useEffect(() => {
    if (loading || deleting || focusAfterDelete.current === null) return;
    const buttons = listingResults.current?.querySelectorAll<HTMLButtonElement>("[data-listing-options]");
    const target = buttons?.[Math.min(focusAfterDelete.current, buttons.length - 1)];
    focusAfterDelete.current = null;
    (target ?? listingResults.current)?.focus();
  }, [loading, deleting]);
  const editListing = (item: Listing) => router.push(`/ad/create?type=${item.adType || "offer"}&edit=${encodeURIComponent(item.id)}`);
  /** The ad a paid service (VIP / Premium / Təcili) is being bought for; only active ads can be promoted */
  const [promoting, setPromoting] = useState<Listing | null>(null);
  const canPromote = statuses[status].id === "ACTIVE";
  const [deletePending, setDeletePending] = useState(false);
  const deleteLock = useRef(false);
  const name = customer.full_name;
  const [avatar, setAvatar] = useState<string | undefined>(initialCustomer.logo || undefined);
  const [avatarPending, setAvatarPending] = useState(false);
  const avatarLock = useRef(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [receipt, setReceipt] = useState<{ id: string; status: string; reminderFailed: boolean }>();
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!(listingCreated && url.searchParams.get("created") === "1") &&
        !(listingUpdated && url.searchParams.get("updated") === "1")) return;
    if (listingCreated) {
      const id = url.searchParams.get("listing") || "";
      const reminderFailed = url.searchParams.get("reminder") === "failed";
      if (/^[1-9]\d*$/.test(id)) {
        setReceipt({ id, status: url.searchParams.get("status") || "PENDING", reminderFailed });
      } else {
        setNotice(reminderFailed ? "Elan qəbul edildi. Reklam seçimi saxlanmadı." : "Elan qəbul edildi.");
      }
      url.searchParams.delete("listing");
    } else {
      setNotice(url.searchParams.get("videoCover") === "failed"
        ? "Dəyişikliklər göndərildi. Videonun sırasını yenidən seçin."
        : "Dəyişikliklər təsdiqləndikdən sonra görünəcək.");
    }
    url.searchParams.delete("videoCover");
    url.searchParams.delete("reminder");
    url.searchParams.delete("updated");
    url.searchParams.delete("created");
    window.history.replaceState(null, "", url);
  }, [listingUpdated, listingCreated]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => { setNotice(""); }, 8000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const received = section === "listings" && receipt && statuses[status].id === receipt.status &&
    !loading && !loadError && items.find(item => String(item.id) === receipt.id);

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
    setNotice("");
    try {
      const { response, payload } = await accountJson(`/api/my/ads/${encodeURIComponent(deleting.id)}`, { method: "DELETE" }, account);
      if (!response.ok || payload?.success !== true) throw new Error(payload?.message || "Elan silinmədi.");

      focusAfterDelete.current = Math.max(0, items.findIndex(item => item.id === deleting.id));
      setLoadedQuery("");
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
    const opener = document.activeElement;
    const modal = deleteDialog.current;
    modal?.showModal();
    deleteCancel.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      modal?.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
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
  const tab = accountSections.find(item => item.id === section) ?? accountSections[0];
  const hasViewToggle = ["listings", "businesses", "posts"].includes(section);
  const profileContent = <>
        <div className={styles.avatarRow}>
          <span className={styles.avatar}><ProfileAvatar src={avatar} size={38} alt="Profil şəkli"/></span>
          <h2>{name}</h2>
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
        <dl className={styles.profileDetails}>
          <div><dt>Telefon nömrəsi</dt><dd>{formatMobileNumber(customer.mobile_number) || "Qeyd edilməyib"}</dd></div>
          <div><dt>E-poçt ünvanı</dt><dd>{customer.email || "Qeyd edilməyib"}</dd></div>
          <div><dt>Qeydiyyat tarixi</dt><dd>{formatPostDate(customer.created_at) || "Qeyd edilməyib"}</dd></div>
        </dl>
        <button type="button" className={styles.profileAction} onClick={() => setProfileOpen(true)}>
          {customer.email && customer.mobile_number ? "Dəyişiklik üçün müraciət et" : "Əlaqə məlumatını tamamla"} <ChevronRight size={18}/>
        </button>
        <Link prefetch={false} className={styles.profileAction} href="/forgot-password" onClick={event => {
          rememberRecoveryPhone(formatMobileNumber(customer.mobile_number));
          loginViewClick(event, "forgot", window.location.pathname + window.location.search);
        }}>Şifrəni SMS ilə bərpa et <LockKeyhole size={18}/></Link>
        <button type="button" className={`${styles.profileAction} ${styles.dangerAction}`} onClick={() => setDeleteAccountOpen(true)}>Hesabı sil <Trash2 size={18}/></button>
  </>;
  return <div className={`page-shell-wide ${styles.page}`}>
    <div className={styles.layout}>
      <nav className={styles.tabs} aria-label="Kabinet bölmələri">
        {accountSections.map(({ id, label, icon: Icon }) => (
          <Link prefetch={false} key={id} href={`/account/${id}`} aria-current={section === id ? "page" : undefined}>
            <Icon size={19} aria-hidden="true"/>{label}
          </Link>
        ))}
      </nav>
      <section className={`${styles.content} ${section !== "listings" ? styles.businessContent : ""}`} aria-labelledby="cabinet-heading">
        <header className={styles.sectionHeading}>
          <h1 id="cabinet-heading">{tab.label}</h1>
          <SupportButton inline/>
          {hasViewToggle && <button type="button" className={styles.viewToggle} onClick={() => setListView(value => !value)}
            title={listView ? "Kart görünüşü" : "Siyahı görünüşü"} aria-label={listView ? "Kart görünüşü" : "Siyahı görünüşü"}>
            {listView ? <LayoutGrid size={20}/> : <List size={21}/>}
          </button>}
        </header>
        {section === "listings" && <ListingFilters status={status} counts={counts} onSelect={index => selectPage(index, 1)} />}
        {received && receipt && <div className={styles.receipt} role="status">
          <span>
            <strong>«{received.title}» {receipt.status === "ACTIVE" ? "elanı dərc olundu." :
              receipt.status === "PENDING" || receipt.status === "ENTRY"
                ? "elanı yoxlanılır." : "elanının statusu dəyişdi."}</strong>
            Elan №{receipt.id}
            {receipt.status === "ACTIVE" && received.slug &&
              <> · <Link prefetch={false} href={`/ad/${received.slug}`}>Elana bax</Link></>}
            {(receipt.status === "PENDING" || receipt.status === "ENTRY") && " · Təsdiqlənəndə «Aktiv» bölməsində görünəcək."}
            {receipt.reminderFailed && " Reklam seçimi saxlanmadı."}
          </span>
          <button type="button" aria-label="Bildirişi bağla" onClick={() => setReceipt(undefined)}><X size={17}/></button>
        </div>}
        {section === "listings" && <PromotionReminders owner={customer.id}
          active={canPromote && !loading && !loadError ? items : []} onPaid={() => setAttempt(value => value + 1)}/>}
        {section === "profile" ? (<section className={styles.profileTab} aria-label="Şəxsi məlumatlar">
        {profileContent}
      </section>) : section === "statistics" ? <AccountStatistics/> : section === "costs" ? <AccountCosts/> : section === "businesses" ? <AccountBusinesses listView={listView}/> : section === "posts" ? <AccountPosts listView={listView}/> :
        <div ref={listingResults} tabIndex={-1} className={listingStyles.results} aria-label="Elanlarım" role="region">
          {loading ? <LoadingSpinner label="Elanlar yüklənir" size="page"/> :
            loadError ? <div role="alert" className={listingStyles.error}>
              {loadError}
              <button type="button" onClick={() => setAttempt(value => value + 1)}>Yenidən cəhd et</button>
            </div> :
            <AccountListings status={status} items={items} listView={listView} owner={name}
              onEdit={editListing} onDelete={setDeleting} onPromote={setPromoting} />}
          {!loading && !loadError && lastPage > 1 && <nav aria-label="Elan səhifələri" className={listingStyles.pagination}>
            <button type="button" disabled={page <= 1} onClick={() => selectPage(status, page - 1)}>Əvvəlki</button>
            <span>{page} / {lastPage}</span>
            <button type="button" disabled={page >= lastPage} onClick={() => selectPage(status, page + 1)}>Növbəti</button>
          </nav>}
        </div>}
      </section>
    </div>
    {notice && <p className={styles.notice} role="status">{notice}<button onClick={() => { setNotice(""); }} aria-label="Bağla"><X size={16}/></button></p>}
    {crop && <AvatarCrop file={crop} cancel={() => setCrop(undefined)} confirm={file => { setCrop(undefined); void changeAvatar(file); }}/>}
    {profileOpen && <ProfileDialog key={customer.id} customer={customer} onClose={() => setProfileOpen(false)}/>}
    {deleteAccountOpen && <DeleteAccountDialog onClose={() => setDeleteAccountOpen(false)} onConfirm={async password => {
      await onDelete(password);
      router.replace("/login?accountDeleted=1"); router.refresh();
    }}/>}
    {promoting && <PromoteListingDialog listing={promoting} onClose={() => setPromoting(null)} onPaid={() => setAttempt(value => value + 1)}/>}
    {deleting && <dialog ref={deleteDialog} className={`${styles.dialog} ${styles.deleteDialog} ${listingStyles.confirm}`} aria-labelledby="delete-listing-title" aria-describedby="delete-listing-description" aria-busy={deletePending} onCancel={event => { event.preventDefault(); closeDeleteDialog(); }} onClick={event => { if (event.target === event.currentTarget) { const bounds = event.currentTarget.getBoundingClientRect(); if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDeleteDialog(); } }}>
      <button type="button" className={styles.close} onClick={closeDeleteDialog} disabled={deletePending} aria-label="Bağla"><X size={19}/></button>
      <h2 id="delete-listing-title">Elan silinsin?</h2><p id="delete-listing-description">“{deleting.title}” siyahınızdan silinəcək.</p>
      {scheduled && <p role="status">5 saniyə ərzində silməni geri ala bilərsiniz.</p>}
      <div className={styles.deleteActions}>
        <button type="button" ref={deleteCancel} disabled={deletePending} onClick={closeDeleteDialog}>{scheduled ? "Geri al" : "Xeyr"}</button>
        <button type="button" disabled={deletePending || scheduled} onClick={() => { setScheduled(true); deleteCancel.current?.focus(); }}>{deletePending ? "Silinir…" : scheduled ? "Gözləyir…" : "Bəli, sil"}</button>
      </div>
    </dialog>}
  </div>;
}
