"use client";

import { useEffect, useSyncExternalStore } from "react";
import { AuthError, postAuth } from "./client-api";
import { parseCustomer, type Customer } from "./types";

const initial = { customer: null as Customer | null, loading: true, error: "" };
let state = initial;
let initialized = false;
let revision = 0;
let pending: Promise<void> | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function notify() { listeners.forEach(listener => listener()); }
function broadcast() { try { localStorage.setItem("axtar-auth-event", String(Date.now())); } catch { /* Cookies remain the session source. */ } }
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
            if (!latest?.refreshDue) return latest;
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
      state = { customer: data.customer ? parseCustomer(data.customer) : null, loading: false, error: "" };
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
    if (event.key !== "axtar-auth-event") return;
    const running = pending;
    revision++;
    if (running) void running.then(() => refreshSession());
    else void refreshSession();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function useSession() {
  useEffect(initialize, []);
  return useSyncExternalStore(subscribe, () => state, () => initial);
}

async function authenticate(path: "login" | "otp/verify", input: object) {
  await withSessionLock(async () => {
    const result = await postAuth(path, input);
    revision++;
    state = { customer: result.customer ? parseCustomer(result.customer) : null, loading: !result.customer, error: "" };
    notify();
    broadcast();
  });
  const running = pending;
  const sync = async () => { if (running) await running; await refreshSession(); };
  if (state.customer) void sync();
  else await sync();
}

export function login(mobile_number: string, password: string, remember: boolean) {
  return authenticate("login", { mobile_number, password, remember });
}

export function verifyRegistration(mobile_number: string, otp_code: string) {
  return authenticate("otp/verify", { mobile_number, otp_code });
}

export async function logout() {
  await withSessionLock(async () => {
    await postAuth("logout");
    revision++;
    clearTimeout(refreshTimer);
    state = { customer: null, loading: false, error: "" };
    notify();
    broadcast();
  });
}
