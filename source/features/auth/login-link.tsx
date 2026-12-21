"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { loginLinkClick } from "./login-modal-store";

/** A link to the login page that opens the login modal instead (for server components) */
export function LoginLink({ children, className }: { children: ReactNode; className?: string }) {
  return <Link prefetch={false} href="/login" className={className} onClick={loginLinkClick}>{children}</Link>;
}
