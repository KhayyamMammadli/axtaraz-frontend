"use client";

import { ProfileAvatar } from "@/components/profile-avatar";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { UserRound, ChevronDown, ChevronRight, LogOut } from "lucide-react";
import { logout, logoutFailure, useSession } from "@/features/auth/session";
import { loginLinkClick } from "@/features/auth/login-modal-store";
import { accountSections } from "@/features/account/account-sections";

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
      <Link prefetch={false} className="account-identity" href="/account/profile" onClick={() => setOpen(false)}
        aria-current={pathname === "/account/profile" ? "page" : undefined}>
        <span><ProfileAvatar src={customer.logo} size={29}/></span>
        <div><strong>{customer.full_name}</strong><small>{accountSections[0].label}</small></div>
        <ChevronRight size={16} aria-hidden="true"/>
      </Link>
      <nav aria-label="Hesab keçidləri">
        {accountSections.slice(1).map(({ id, label, icon: Icon }) => (
          <Link prefetch={false} key={id} href={`/account/${id}`} onClick={() => setOpen(false)}
            aria-current={pathname === `/account/${id}` ? "page" : undefined}>
            <span><Icon size={22}/></span>{label}<ChevronRight size={19}/>
          </Link>
        ))}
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
