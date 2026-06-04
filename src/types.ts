export interface Bookmark {
  pageIndex: number;
  title: string;
  timestamp: number;
}

export interface Magazine {
  id: string;
  title: string;
  edition?: string;
  publication_date?: string;
  created_at: string;
  url?: string;
  pdf_url?: string;
  cover_url?: string;
  status?: "ingesting" | "processing" | "ready" | "error";
  progress?: number;
  custom_domain?: string;
  bookmarks?: Bookmark[];
}

export interface Chunk {
  chunk_index: number;
  content: string;
}

export interface MagazineDetails {
  magazine: Magazine;
  pages: Chunk[];
}
