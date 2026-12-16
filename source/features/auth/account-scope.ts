// Invalidate account-bound work synchronously, before React runs effect cleanups.
let scope = new AbortController();

export function accountSignal() {
  return scope.signal;
}

export function endAccountScope() {
  const previous = scope;
  scope = new AbortController();
  previous.abort();
}
