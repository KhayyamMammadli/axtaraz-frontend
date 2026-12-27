// Invalidate account-bound work synchronously, before React runs effect cleanups.
let scope = new AbortController();

export function accountSignal() {
  return scope.signal;
}

export function subscribeToAccountChange(notify: () => void) {
  // React keeps the same subscription across renders. Follow each replacement.
  function onChange() {
    accountSignal().addEventListener("abort", onChange, { once: true });
    notify();
  }
  accountSignal().addEventListener("abort", onChange, { once: true });
  return () => accountSignal().removeEventListener("abort", onChange);
}

export function endAccountScope() {
  const previous = scope;
  scope = new AbortController();
  previous.abort();
}

/** Bind a request and its response body to the same login, even if fetch ignores aborts. */
export async function accountJson(url: string, init: RequestInit = {}, account = accountSignal()) {
  const signal = init.signal && typeof AbortSignal.any === "function"
    ? AbortSignal.any([account, init.signal])
    : init.signal ?? account;
  const check = () => {
    account.throwIfAborted();
    signal.throwIfAborted();
  };
  check();
  const response = await fetch(url, { ...init, signal, cache: "no-store" });
  check();
  const payload = response.status === 204 ? null : await response.json().catch(() => null);
  check();
  return { response, payload };
}
