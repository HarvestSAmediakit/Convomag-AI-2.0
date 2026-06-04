import React, { createContext, useContext, useMemo, useState } from 'react';
import type { Chunk } from '../types';

interface PageContentContextType {
  pages: Chunk[];
  setPages: (pages: Chunk[]) => void;
  getCachedPages: () => Chunk[];
}

const PageContentContext = createContext<PageContentContextType | undefined>(undefined);

export function PageContentProvider({ children }: { children: React.ReactNode }) {
  const [pages, setPages] = useState<Chunk[]>([]);

  const getCachedPages = useMemo(() => () => pages, [pages]);

  return (
    <PageContentContext.Provider value={{ pages, setPages, getCachedPages }}>
      {children}
    </PageContentContext.Provider>
  );
}

export function usePageContent() {
  const context = useContext(PageContentContext);
  if (!context) {
    throw new Error('usePageContent must be used within a PageContentProvider');
  }
  return context;
}
