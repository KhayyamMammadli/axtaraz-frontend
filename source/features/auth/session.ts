"use client";

import { useSyncExternalStore } from "react";
import { accountSignal, endAccountScope } from "./account-scope";
import { clearOtpChallenge } from "./otp-challenge";
import { rememberRecoveryPhone } from "./phone";
import { clearDrafts } from "@/features/messages/thread-drafts";
import { clearPenalty, clearRestriction } from "@/features/realtime/penalty";
import { AuthError, postAuth } from "./client-api";
import { parseCustomer, profileLogoUrl, type Customer } from "./types";
import { prepareImage } from "@/features/uploads/upload-image";
import { maxTempImageBytes } from "@/features/uploads/image-file-name";

const initial = { customer: null as Customer | null, loading: true, error: "" };
let state = initial;
let initialized = false;
let revision = 0;
let pending: Promise<void> | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function notify() { listeners.forEach(listener => listener()); }
const authEvent = "axtar-auth-event";
export const logoutFailure = "Çıxış tamamlanmadı. Serverdə sessiya açıq qala bilər. Yenidən cəhd edin.";

function broadcast(kind: "login" | "profile" | "logout" | "logout-failed") {
  const value = kind + ":" + Date.now();
  try {
    localStorage.setItem(authEvent, value);
    sessionStorage.removeItem(authEvent);
  } catch {
    try { sessionStorage.setItem(authEvent, value); } catch { /* In-memory state still blocks refresh. */ }
  }
}

function hasFailedLogout() {
  try {
    if (sessionStorage.getItem(authEvent)?.startsWith("logout-failed:")) return true;
  } catch { /* Tab storage unavailable. */ }
  try { return localStorage.getItem(authEvent)?.startsWith("logout-failed:"); } catch { return false; }
}

function clearAccountData() {
  endAccountScope();
  clearDrafts();
  clearPenalty();
  clearRestriction();
  clearOtpChallenge();
  rememberRecoveryPhone("");
}

function resetSession(loading: boolean, error = "") {
  revision++;
  clearTimeout(refreshTimer);
  clearAccountData();
  state = { customer: null, loading, error };
  notify();
}

function withSessionLock<T>(task: () => Promise<T>) {
  return navigator.locks ? navigator.locks.request("axtar-auth-session", task) : task();
}

async function profile() {
  const response = await fetch("/api/auth/profile", { cache: "no-store" });
  const data = await response.json();
  if (!response.ok && response.status !== 401) throw new Error("Profil məlumatları yüklənmədi.");
  return data as { customer: Customer | null; refreshDue?: boolean; refreshAt?: number };
}

function scheduleRefresh(at?: number) {
  clearTimeout(refreshTimer);
  if (!state.customer) return;
  const delay = typeof at === "number" && Number.isFinite(at) ? Math.max(3000, at - Date.now()) : 30000;
  refreshTimer = setTimeout(() => void refreshSession(), Math.min(delay, 2147483647));
}

export async function refreshSession() {
  if (state.error === logoutFailure) return;
  if (hasFailedLogout()) {
    resetSession(false, logoutFailure);
    return;
  }
  if (pending) return pending;
  const current = revision;
  pending = (async () => {
    let data: Awaited<ReturnType<typeof profile>> | undefined;
    try {
      data = await profile();
      if (data.refreshDue && current === revision) {
        try {
          data = await withSessionLock(async () => {
            if (current !== revision) return data;
            const latest = navigator.locks ? await profile() : data;
            if (!latest?.refreshDue || current !== revision) return latest;
            await postAuth("refresh");
            return profile();
          });
        } catch (error) {
          if (error instanceof AuthError && [401, 403].includes(error.status)) data = { customer: null };
          else if (!data?.customer) throw error;
          else data = { customer: data.customer };
        }
      }
      if (current !== revision || !data) return;
      const customer = data.customer ? parseCustomer(data.customer) : null;
      if (state.customer && customer?.id !== state.customer.id) clearAccountData();
      state = { customer, loading: false, error: "" };
      scheduleRefresh(data.refreshAt);
    } catch {
      if (current === revision) {
        state = { ...state, loading: false, error: "Profil məlumatları yüklənmədi." };
        scheduleRefresh();
      }
    } finally {
      pending = null;
      notify();
    }
  })();
  return pending;
}

function initialize() {
  if (initialized) return;
  initialized = true;
  void refreshSession();
  window.addEventListener("focus", () => void refreshSession());
  window.addEventListener("storage", event => {
    if (event.key !== authEvent) return;
    const kind = event.newValue?.split(":")[0];
    try { sessionStorage.removeItem(authEvent); } catch { /* Tab storage unavailable. */ }
    if (kind === "logout" || kind === "logout-failed") {
      resetSession(false, kind === "logout-failed" ? logoutFailure : "");
      return;
    }
    const running = pending;
    if (kind !== "profile") resetSession(true);
    if (running) void running.then(() => refreshSession());
    else void refreshSession();
  });
}

export function subscribeSession(listener: () => void) {
  initialize();
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useSession() {
  return useSyncExternalStore(subscribeSession, () => state, () => initial);
}

async function authenticate(path: "login" | "otp/verify" | "restore" | "reset-password", input: object) {
  const accepted = await withSessionLock(async () => {
    const result = await postAuth(path, input);
    if (path === "reset-password" && (result.signedIn !== true || !result.customer)) return false;
    const customer = result.customer ? parseCustomer(result.customer) : null;
    revision++;
    if (state.customer && state.customer.id !== customer?.id) clearAccountData();
    else clearOtpChallenge();
    state = { customer, loading: !customer, error: "" };
    broadcast("login");
    notify();
    return true;
  });
  if (!accepted) return false;
  const running = pending;
  const sync = async () => { if (running) await running; await refreshSession(); };
  if (state.customer) void sync();
  else await sync();
  return true;
}

export function recoverListingSession(input: { mobile_number: string; otp_code: string; password: string; password_confirmation: string }) {
  return authenticate("reset-password", { ...input, resumeListing: true });
}

export function login(mobile_number: string, password: string, remember: boolean) {
  return authenticate("login", { mobile_number, password, remember });
}

/** Brings back an account deleted within the last 14 days (with its ads, businesses and posts) and signs in */
export function restoreAccount(mobile_number: string, password: string, remember: boolean) {
  return authenticate("restore", { mobile_number, password, remember });
}

/** Deletes the signed in account; the server also ends the session */
export async function deleteAccount(password: string) {
  await withSessionLock(async () => {
    const response = await fetch("/api/auth/profile", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accept: true, password }),
      cache: "no-store",
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || payload?.success !== true) {
      const details = payload?.errors && typeof payload.errors === "object"
        ? [...new Set(Object.values(payload.errors).flat().filter(value => typeof value === "string"))].join("\n")
        : "";
      throw new Error(details || payload?.message || "Hesab silinmədi. Yenidən cəhd edin.");
    }
    resetSession(false);
    broadcast("logout");
  });
}

export function verifyRegistration(mobile_number: string, otp_code: string) {
  return authenticate("otp/verify", { mobile_number, otp_code });
}

export async function logout() {
  await withSessionLock(async () => {
    try {
      await postAuth("logout");
    } catch {
      // The server may still hold a valid HttpOnly cookie. Suppress profile hydration
      // until an explicit retry succeeds or the user signs in again.
      resetSession(false, logoutFailure);
      broadcast("logout-failed");
      throw new Error(logoutFailure);
    }
    resetSession(false);
    broadcast("logout");
  });
}

export async function uploadProfileImage(file: File) {
  if (!["image/jpeg", "image/png"].includes(file.type) || !file.size || file.size > maxTempImageBytes) {
    throw new Error("10 MB-dək JPG və ya PNG şəkil seçin.");
  }
  const scope = accountSignal();
  const image = await prepareImage(file);
  const body = new FormData();
  body.set("image", image, image.name);
  const logo = await withSessionLock(async () => {
    scope.throwIfAborted();
    const response = await fetch("/api/auth/profile/image", { method: "POST", body, cache: "no-store", signal: scope });
    const result = await response.json().catch(() => null);
    if (!response.ok || result?.success !== true) throw new Error(result?.message || "Profil şəkli yüklənmədi.");
    const source = profileLogoUrl(result.logo);
    const expected = source ? new URL(source).pathname.split("/").at(-1) : undefined;
    const query = new URLSearchParams({ v: String(Date.now()) });
    if (expected) query.set("expected", expected);
    const logo = `/api/auth/profile/image?${query}`;
    await new Promise<void>((resolve, reject) => {
      const image = new Image();
      const unavailable = () => reject(new Error("Şəkil yükləndi, amma profil API-sindən açılmadı."));
      const timer = setTimeout(unavailable, 13000);
      image.onload = () => { clearTimeout(timer); resolve(); };
      image.onerror = () => { clearTimeout(timer); unavailable(); };
      image.src = logo;
    });
    scope.throwIfAborted();
    if (state.customer) {
      revision++;
      state = { ...state, customer: { ...state.customer, logo } };
      notify();
    }
    broadcast("profile");
    return logo;
  });
  if (!state.customer) void refreshSession();
  return logo;
}
