"use client";

import { ProfileAvatar } from "@/components/profile-avatar";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { UserRound, ChevronDown, ChevronRight, Megaphone, Store, Rss, LogOut, ChartColumn, Wallet } from "lucide-react";
import { logout, logoutFailure, useSession } from "@/features/auth/session";
import { loginLinkClick } from "@/features/auth/login-modal-store";
import { useRouter } from "next/navigation";

export function AccountMenu({ compact = false }: { compact?: boolean }) {
  const { customer, loading, error: sessionError } = useSession();
  const loggedIn = !!customer;
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => { if (sessionError === logoutFailure) setOpen(true); }, [sessionError]);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!container.current?.contains(event.target as Node)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  if (!loggedIn && sessionError === logoutFailure) return (
    <div className="account-menu" ref={container}>
      <button ref={trigger} type="button" className="account-trigger" aria-label="Çıxış tamamlanmadı" aria-expanded={open} onClick={() => setOpen(value => !value)}>
        <LogOut size={21} aria-hidden="true"/>
      </button>
      {open && <div className="account-dropdown">
        <p role="alert">{logoutFailure}</p>
        <AccountLogout onDone={() => setOpen(false)} retry />
      </div>}
    </div>
  );
  if (!loggedIn && (loading || sessionError)) return (
    <div className="account-menu" aria-busy={loading}>
      <button type="button" className="account-trigger" aria-label="Hesab" disabled>
        <span className="account-avatar"><UserRound size={27}/></span><ChevronDown size={20}/>
      </button>
    </div>
  );
  if (!loggedIn) return <Link prefetch={false} className={compact ? "compact-login" : "login-button"} href="/login" onClick={loginLinkClick}>Daxil ol</Link>;
  return <div className="account-menu" ref={container}>
    <button ref={trigger} className="account-trigger" aria-label="Hesab menyusu" aria-expanded={open} onClick={() => setOpen(value => !value)}>
      <span className="account-avatar"><ProfileAvatar src={customer?.logo} size={27}/></span><ChevronDown size={20} className={open ? "is-open" : ""}/>
    </button>
    {open && <div className="account-dropdown">
      <div className="account-identity"><span><ProfileAvatar src={customer?.logo} size={29}/></span><div><strong>{customer?.full_name}</strong><small>{customer?.email}</small></div></div>
      <nav aria-label="Hesab keçidləri">
        {[{ title: "Məlumatlarım", href: "/account/profile", icon: UserRound }, { title: "Elanlarım", href: "/account/listings", icon: Megaphone }, { title: "Bizneslərim", href: "/account/businesses", icon: Store }, { title: "Bloqlarım", href: "/account/posts", icon: Rss }, { title: "Statistika", href: "/account/statistics", icon: ChartColumn }, { title: "Xərclərim", href: "/account/costs", icon: Wallet }].map(({ title, href, icon: Icon }) => <Link prefetch={false} key={href} href={href} onClick={() => setOpen(false)}><span><Icon size={22}/></span>{title}<ChevronRight size={19}/></Link>)}
      </nav>
      <AccountLogout onDone={() => setOpen(false)} />
    </div>}
  </div>;
}

export function AccountLogout({ onDone, retry = false }: { onDone: () => void; retry?: boolean }) {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    try {
      await logout();
      onDone();
      router.replace("/");
      router.refresh();
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return <>
    <button type="button" className="account-logout" disabled={pending} onClick={signOut}>
      <span><LogOut size={22} aria-hidden="true" /></span>
      {pending ? "Çıxış edilir..." : failed || retry ? "Çıxışa təkrar cəhd et" : "Çıxış"}
    </button>
    {failed && !retry && <p role="alert">Çıxış mümkün olmadı. Yenidən cəhd edin.</p>}
  </>;
}
