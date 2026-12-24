import { TrialProvider } from "@/features/ownerships/package-trial";

export default function CreateLayout({ children }: { children: React.ReactNode }) {
  return <TrialProvider>{children}</TrialProvider>;
}
