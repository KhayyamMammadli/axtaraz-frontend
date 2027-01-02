import { ChartColumn, Megaphone, Rss, Store, UserRound, Wallet } from "lucide-react";

export const accountSections = [
  { id: "profile", label: "Məlumatlarım", icon: UserRound },
  { id: "listings", label: "Elanlarım", icon: Megaphone },
  { id: "businesses", label: "Bizneslərim", icon: Store },
  { id: "posts", label: "Bloqlarım", icon: Rss },
  { id: "statistics", label: "Statistika", icon: ChartColumn },
  { id: "costs", label: "Xərclərim", icon: Wallet },
] as const;
