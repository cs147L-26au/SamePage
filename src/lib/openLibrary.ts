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

/* ------------------------------------------------------------------ */
/* Book summaries (for the book sheet on Your Shelf)                    */
/* ------------------------------------------------------------------ */

const summaryCache = new Map<string, string | null>();

/** Open Library descriptions often end with source links and markdown; keep just the prose. */
function cleanDescription(text: string): string {
  return text
    .split(/\n-{3,}/)[0] // drop "----------" sections (usually "Also contained in" lists)
    .replace(/\s*\(\[[^\]]*\]\[\d+\]\)/g, "") // " ([source][1])"
    .replace(/\[([^\]]+)\]\[\d+\]/g, "$1") // "[text][1]" -> "text"
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // "[text](url)" -> "text"
    .replace(/^\s*\[\d+\]:.*$/gm, "") // "[1]: https://..."
    .replace(/\r/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * The book's summary from Open Library, or null if it doesn't have one.
 * Books added from search have a work key ("/works/OL...W"); demo books
 * don't, so those are looked up by title and author first.
 */
export async function fetchSummary(
  book: Pick<Book, "key" | "title" | "author">,
  signal?: AbortSignal,
): Promise<string | null> {
  if (summaryCache.has(book.key)) return summaryCache.get(book.key) ?? null;

  let workKey = book.key.startsWith("/works/") ? book.key : null;
  if (!workKey) {
    const url = `${BASE}/search.json?title=${encodeURIComponent(book.title)}&author=${encodeURIComponent(
      book.author,
    )}&fields=key&limit=1`;
    const res = await fetch(url, { headers: HEADERS, signal });
    if (!res.ok) throw new OpenLibraryError(`Lookup failed (${res.status})`);
    const json = (await res.json()) as { docs?: { key: string }[] };
    workKey = json.docs?.[0]?.key ?? null;
  }

  let summary: string | null = null;
  if (workKey) {
    const res = await fetch(`${BASE}${workKey}.json`, { headers: HEADERS, signal });
    if (!res.ok) throw new OpenLibraryError(`Summary failed (${res.status})`);
    const work = (await res.json()) as { description?: string | { value?: string } };
    const raw = typeof work.description === "string" ? work.description : work.description?.value;
    summary = raw ? cleanDescription(raw) || null : null;
  }
  summaryCache.set(book.key, summary);
  return summary;
}
