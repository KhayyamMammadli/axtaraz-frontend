import type { Metadata } from "next";
import { loginDestination, type AuthPageProps } from "@/features/auth/login-destination";
import { LoginGate } from "@/features/auth/login-gate";

export const metadata: Metadata = {
  title: "Şifrəni unutdum",
  robots: { index: false, follow: false },
};

/** The password recovery is a modal; this address only opens it (for signed in customers too) */
export default async function ForgotPasswordPage({ searchParams }: AuthPageProps) {
  const { next } = await searchParams;
  return <LoginGate view="forgot" next={loginDestination(typeof next === "string" ? next : null)}/>;
}
