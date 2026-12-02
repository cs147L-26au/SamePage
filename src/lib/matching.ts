/**
 * SamePage's matching algorithm (deliberately very simple).
 *
 * A reader who requests a buddy for a book is matched with another reader who
 * passes all three rules:
 *
 *   1. SAME BOOK     The other reader has the book on their shelf
 *                    (Currently Reading, To Be Read or Finished). Books are the
 *                    same if their Open Library key or their title matches.
 *   2. SAME TIME     Both readers marked the same half-hour block free on this
 *                    week's Calendar, at least an hour from now (the Calendar is
 *                    filled in one week at a time, so only this week counts).
 *   3. SAME REGION   The other reader's "Where" is within the requester's
 *                    distance setting (straight-line miles between the two map
 *                    points). Skipped for virtual meetups. If a map point is
 *                    missing, the two "Where" texts must match instead
 *                    (e.g. "Stanford" and "Stanford, CA").
 *
 * Readers who already said no to this request are skipped.
 *
 * If several readers pass, the one with the EARLIEST shared free time wins;
 * ties go to the CLOSEST reader, then alphabetical by name.
 * The meetup is set to that earliest shared time. It's only a proposal:
 * both readers have to accept it before it becomes a meetup.
 *
 * This file has no app or database code in it: give it plain data and it
 * returns the best match (or null), so it's easy to test and explain.
 */

/** 0 = Monday ... 6 = Sunday. */
export type WeekSlots = Partial<Record<number, number[]>>;

export type Seeker = {
  id: string;
  book: { key: string | null; title: string };
  meetPreference: "in_person" | "virtual" | "either";
  where: string;
  lat: number | null;
  lng: number | null;
  radiusMiles: number;
  free: WeekSlots;
  /** Readers who said no to this request. */
  skip?: string[];
};

export type Candidate = {
  id: string;
  name: string;
  where: string;
  lat: number | null;
  lng: number | null;
  free: WeekSlots;
  books: { key: string; title: string }[];
};

export type Match = {
  buddy: Candidate;
  start: Date;
  distanceMiles: number | null;
  reason: string;
};

/** Slot 0 is 7:00 AM; each slot is 30 minutes (matches the Calendar screen). */
const FIRST_HOUR = 7;

const normalize = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Rule 1: same book, by Open Library key or by title. */
export function hasBook(candidate: Candidate, book: Seeker["book"]): boolean {
  const title = normalize(book.title);
  return candidate.books.some((b) => (book.key !== null && b.key === book.key) || normalize(b.title) === title);
}

/** Straight-line ("as the crow flies") distance in miles between two map points. */
export function milesBetween(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(a)); // Earth's radius in miles
}

/** Rule 3: same region. Returns the distance (or 0 for a text match), or null if they're not in the same region. */
export function regionDistance(seeker: Seeker, candidate: Candidate): number | null {
  if (seeker.lat !== null && seeker.lng !== null && candidate.lat !== null && candidate.lng !== null) {
    const miles = milesBetween(seeker.lat, seeker.lng, candidate.lat, candidate.lng);
    return miles <= seeker.radiusMiles ? miles : null;
  }
  const a = normalize(seeker.where);
  const b = normalize(candidate.where);
  if (!a || !b) return null;
  return a.includes(b) || b.includes(a) ? 0 : null;
}

/** Rule 2: the earliest half hour left this week (Monday-Sunday) when both are free, at least an hour from now. */
export function earliestSharedTime(a: WeekSlots, b: WeekSlots, now: Date): Date | null {
  const soonest = now.getTime() + 60 * 60 * 1000;
  const today = (now.getDay() + 6) % 7; // 0 = Monday
  for (let offset = 0; offset <= 6 - today; offset++) {
    const date = new Date(now);
    date.setDate(now.getDate() + offset);
    const day = (date.getDay() + 6) % 7; // JS Sunday = 0 -> our Sunday = 6
    const theirs = new Set(b[day] ?? []);
    const shared = (a[day] ?? []).filter((s) => theirs.has(s)).sort((x, y) => x - y);
    for (const slot of shared) {
      const start = new Date(date);
      start.setHours(FIRST_HOUR, 0, 0, 0);
      start.setMinutes(slot * 30);
      if (start.getTime() >= soonest) return start;
    }
  }
  return null;
}

function describeTime(d: Date): string {
  const day = d.toLocaleDateString("en-US", { weekday: "short", month: "numeric", day: "numeric" });
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${day} at ${time}`;
}

/** Run the three rules over every candidate and pick the best match, or null if nobody passes. */
export function findMatch(seeker: Seeker, candidates: Candidate[], now: Date = new Date()): Match | null {
  const virtual = seeker.meetPreference === "virtual";
  const passing: Match[] = [];

  for (const c of candidates) {
    if (c.id === seeker.id || seeker.skip?.includes(c.id)) continue;
    if (!hasBook(c, seeker.book)) continue; // rule 1
    const start = earliestSharedTime(seeker.free, c.free, now); // rule 2
    if (!start) continue;
    const distance = virtual ? null : regionDistance(seeker, c); // rule 3
    if (!virtual && distance === null) continue;

    const where = virtual
      ? "a virtual meetup, so distance doesn't matter"
      : distance === 0 && (seeker.lat === null || c.lat === null)
        ? `you're both in ${c.where}`
        : `${distance!.toFixed(1)} mi apart (within your ${seeker.radiusMiles} mi)`;
    passing.push({
      buddy: c,
      start,
      distanceMiles: distance,
      reason: `You both have “${seeker.book.title}” · You're both free ${describeTime(start)} · ${where}`,
    });
  }

  passing.sort(
    (x, y) =>
      x.start.getTime() - y.start.getTime() ||
      (x.distanceMiles ?? Infinity) - (y.distanceMiles ?? Infinity) ||
      x.buddy.name.localeCompare(y.buddy.name),
  );
  return passing[0] ?? null;
}
