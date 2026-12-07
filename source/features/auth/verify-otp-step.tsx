"use client";

import { useEffect, useState } from "react";
import { LoadingSpinner } from "@/components/loading-spinner";
import { OtpForm } from "./otp-form";
import { readOtpChallenge } from "./otp-challenge";

export function VerifyOtpStep() {
  const [challenge, setChallenge] = useState<ReturnType<typeof readOtpChallenge>>();
  useEffect(() => { setChallenge(readOtpChallenge()); }, []);
  if (challenge === undefined) return <LoadingSpinner label="Təsdiq forması hazırlanır"/>;
  return <OtpForm initialPhone={challenge?.phone} initialResult={challenge?.result} initialSentAt={challenge?.sentAt}/>;
}
