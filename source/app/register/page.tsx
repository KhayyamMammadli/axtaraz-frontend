import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { getSessionCustomer } from "@/features/auth/server-session";
import { loginDestination, type AuthPageProps } from "@/features/auth/login-destination";
import { LoginGate } from "@/features/auth/login-gate";

export const metadata: Metadata = {
  title: "Qeydiyyat",
  robots: { index: false, follow: false },
};

/** The registration form is a modal; this address only opens it */
export default async function RegisterPage({ searchParams }: AuthPageProps) {
  const { next } = await searchParams;
  const destination = loginDestination(typeof next === "string" ? next : null);
  if (await getSessionCustomer()) redirect(destination);
  return <LoginGate view="register" next={destination}/>;
}
