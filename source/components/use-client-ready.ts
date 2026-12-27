"use client";

import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

// Inputs backed by React state must not accept edits before hydration.
export function useClientReady() {
  return useSyncExternalStore(subscribe, clientReady, serverReady);
}
