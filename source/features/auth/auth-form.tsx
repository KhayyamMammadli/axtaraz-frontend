"use client";

import { useSyncExternalStore, type ComponentPropsWithRef } from "react";
import { LoadingSpinner } from "@/components/loading-spinner";

const subscribe = () => () => {};
const clientReady = () => true;
const serverReady = () => false;

// Until React can handle submission, keep credentials out of native GET requests.
export function AuthForm(props: ComponentPropsWithRef<"form">) {
  const ready = useSyncExternalStore(subscribe, clientReady, serverReady);
  return <>
    {!ready && <LoadingSpinner label="Forma hazırlanır" size="inline" />}
    <form {...props} method="post" inert={!ready} aria-busy={!ready || props["aria-busy"]} />
  </>;
}
