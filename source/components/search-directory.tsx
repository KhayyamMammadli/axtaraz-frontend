"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type SearchDirectory = {
  complete: boolean;
  // Keep the header payload small. Only public search terms are needed from the description.
  listings: [id: string, title: string, slug: string, category: number, price: string, keywords: string, image: string][];
  businesses: [id: number, title: string][];
};

const DirectoryContext = createContext<Promise<SearchDirectory> | null>(null);

export function SearchDirectoryProvider({ directory, children }: { directory: Promise<SearchDirectory>; children: ReactNode }) {
  return <DirectoryContext.Provider value={directory}>{children}</DirectoryContext.Provider>;
}

export function useSearchDirectory() {
  const request = useContext(DirectoryContext);
  const [directory, setDirectory] = useState<SearchDirectory>();
  useEffect(() => {
    let active = true;
    request?.then(data => { if (active) setDirectory(data); });
    return () => { active = false; };
  }, [request]);
  return directory;
}
