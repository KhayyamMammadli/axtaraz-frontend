import type { ReactNode } from "react";
import { PrivatePage } from "@/features/analytics/private-page";

export default function PrivateLayout({ children }: { children: ReactNode }) {
  return <PrivatePage>{children}</PrivatePage>;
}
