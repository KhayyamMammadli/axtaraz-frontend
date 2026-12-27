"use client";

import type { ComponentPropsWithRef } from "react";
import { useClientReady } from "@/components/use-client-ready";
import { LoadingSpinner } from "@/components/loading-spinner";

// Until React can handle submission, keep credentials out of native GET requests.
export function AuthForm(props: ComponentPropsWithRef<"form">) {
  const ready = useClientReady();
  return <>
    {!ready && <LoadingSpinner label="Forma hazırlanır" size="inline" />}
    <form {...props} method="post" inert={!ready} aria-busy={!ready || props["aria-busy"]} />
  </>;
}
