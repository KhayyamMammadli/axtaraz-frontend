"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { SearchEntry } from "@/features/search/universal-search";
import type { MobileNumber } from "@/features/listings/mobile-numbers";
import type { AdType } from "@/features/listings/ad-types";

export type ListingDirectory = {
  complete: boolean;
  categoryTitles: Record<number, string>;
  // Keep the header payload small. Only public search terms are needed from the description.
  listings: [id: string, title: string, slug: string, category: number, price: string, keywords: string, image: string, type: AdType, mobileNumber?: MobileNumber, location?: string, businessName?: string][];
};
type SearchDirectory = {
  products: Promise<ListingDirectory>;
  businesses: Promise<SearchEntry[]>;
  posts: Promise<SearchEntry[]>;
};

const DirectoryContext = createContext<SearchDirectory | null>(null);

export function SearchDirectoryProvider({ directory, children }: { directory: SearchDirectory; children: ReactNode }) {
  return <DirectoryContext.Provider value={directory}>{children}</DirectoryContext.Provider>;
}

function useDirectorySection<T>(request?: Promise<T>) {
  const [section, setSection] = useState<T>();
  useEffect(() => {
    let active = true;
    request?.then(data => { if (active) setSection(data); });
    return () => { active = false; };
  }, [request]);
  return section;
}

export function useSearchDirectory() {
  const directory = useContext(DirectoryContext);
  return {
    products: useDirectorySection(directory?.products),
    businesses: useDirectorySection(directory?.businesses),
    posts: useDirectorySection(directory?.posts),
  };
}
