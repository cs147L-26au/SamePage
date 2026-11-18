/**
 * Open Library API (external API requirement). No key needed.
 * Docs: https://openlibrary.org/dev/docs/api/search
 */
import type { Book } from "../data/types";

const BASE = "https://openlibrary.org";
const FIELDS = "key,title,author_name,cover_i,first_publish_year,ratings_average";
// Open Library asks apps to identify themselves.
const HEADERS = { "User-Agent": "SamePage/1.0 (Stanford CS 147L student project)" };

type SearchDoc = {
  key: string;
  title?: string;
  author_name?: string[];
  cover_i?: number;
  first_publish_year?: number;
  ratings_average?: number;
};

function toBook(doc: SearchDoc): Book {
  return {
    key: doc.key,
    title: doc.title ?? "Untitled",
    author: doc.author_name?.[0] ?? "Unknown author",
    coverId: doc.cover_i ?? null,
    year: doc.first_publish_year ?? null,
    rating: typeof doc.ratings_average === "number" ? Math.round(doc.ratings_average * 10) / 10 : null,
  };
}

export class OpenLibraryError extends Error {}

/** Search books by title, author or keyword. Pass an AbortSignal to cancel stale searches. */
export async function searchBooks(query: string, signal?: AbortSignal): Promise<Book[]> {
  const q = query.trim();
  if (!q) return [];
  const url = `${BASE}/search.json?q=${encodeURIComponent(q)}&fields=${FIELDS}&limit=20`;
  const res = await fetch(url, { headers: HEADERS, signal });
  if (!res.ok) throw new OpenLibraryError(`Search failed (${res.status})`);
  const json = (await res.json()) as { docs?: SearchDoc[] };
  return (json.docs ?? []).map(toBook);
}

/** Look up the cover (and rating/year) for a book we only know by title and author. */
export async function lookupBook(title: string, author: string): Promise<Partial<Book> | null> {
  const url = `${BASE}/search.json?title=${encodeURIComponent(title)}&author=${encodeURIComponent(
    author,
  )}&fields=${FIELDS}&limit=1`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) return null;
  const json = (await res.json()) as { docs?: SearchDoc[] };
  const doc = json.docs?.[0];
  if (!doc) return null;
  const book = toBook(doc);
  return { coverId: book.coverId, rating: book.rating, year: book.year };
}

/** Cover image URL. Size S ≈ 45px, M ≈ 180px, L ≈ 500px wide. */
export function coverUrl(coverId: number | null, size: "S" | "M" | "L" = "M"): string | null {
  return coverId ? `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg` : null;
}
