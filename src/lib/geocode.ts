/**
 * Turns a "Where" like "Palo Alto" or "Coupa Cafe, Stanford, CA" into a map
 * point, so matching can check that two readers are in the same region.
 *
 * Uses the free Open-Meteo geocoding API (no key needed):
 * https://open-meteo.com/en/docs/geocoding-api
 * It knows cities, towns and neighborhoods, not individual cafes, so for
 * "Coupa Cafe, Stanford, CA" it tries each comma-separated part until one
 * is found ("Stanford").
 */
export type Place = { lat: number; lng: number; label: string };

const cache = new Map<string, Place | null>();

async function search(name: string, countryCode?: string): Promise<Place | null> {
  const url =
    `https://geocoding-api.open-meteo.com/v1/search?count=1&language=en&format=json&name=${encodeURIComponent(name)}` +
    (countryCode ? `&countryCode=${countryCode}` : "");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      results?: { latitude: number; longitude: number; name: string; admin1?: string }[];
    };
    const r = json.results?.[0];
    return r ? { lat: r.latitude, lng: r.longitude, label: [r.name, r.admin1].filter(Boolean).join(", ") } : null;
  } finally {
    clearTimeout(timer);
  }
}

/** The map point for a place name, or null if it can't be found (or there's no connection). */
export async function geocode(where: string): Promise<Place | null> {
  const key = where.trim().toLowerCase();
  if (!key) return null;
  if (cache.has(key)) return cache.get(key) ?? null;

  // "Coupa Cafe, Stanford, CA" -> try the whole thing, then "Coupa Cafe", "Stanford"
  // (skipping 2-letter state codes like "CA", which match unrelated places).
  const parts = where
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p.length > 2);
  const tries = [where.trim(), ...parts.filter((p) => p !== where.trim())];

  let found: Place | null = null;
  try {
    for (const name of tries) {
      // Prefer US results (it's a Stanford class), then anywhere.
      found = (await search(name, "US")) ?? (await search(name));
      if (found) break;
    }
  } catch {
    // Offline or the service is down: don't remember this, so it's tried again
    // next time. Meanwhile matching falls back to comparing the text.
    return null;
  }
  cache.set(key, found);
  return found;
}
