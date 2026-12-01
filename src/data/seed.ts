/**
 * Demo data used when Supabase isn't configured (and mirrored in
 * supabase/schema.sql). Covers, ratings and years are filled in from
 * Open Library when the app loads.
 */
import type { BuddyRequest, Profile, ShelfBook } from "./types";

const DAY = 24 * 60 * 60 * 1000;

/** A date `days` from now at the given local hour, as ISO. */
function upcoming(days: number, hour: number): string {
  const d = new Date(Date.now() + days * DAY);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

function book(
  key: string,
  title: string,
  author: string,
  status: ShelfBook["status"],
  year: number | null = null,
): ShelfBook {
  return { key, title, author, status, year, coverId: null, rating: null, addedAt: new Date().toISOString() };
}

export const seedProfile: Profile = {
  id: "00000000-0000-0000-0000-000000000001",
  name: "Katie H.",
  handle: "katie_heff",
  avatarUri: null,
  meetPreference: "in_person",
  neighborhood: "Palo Alto",
  radiusMiles: 10,
  places: ["Cafes"],
};

export const seedShelf: ShelfBook[] = [
  book("seed:midnight-library", "The Midnight Library", "Matt Haig", "reading", 2020),
  book("seed:east-of-eden", "East of Eden", "John Steinbeck", "reading", 1952),
  book("seed:correspondent", "The Correspondent", "Virginia Evans", "reading", 2025),
  book("seed:my-friends", "My Friends", "Fredrik Backman", "tbr", 2025),
  book("seed:deacon-king-kong", "Deacon King Kong", "James McBride", "tbr", 2020),
  book("seed:anxious-people", "Anxious People", "Fredrik Backman", "tbr", 2019),
  book("seed:writers-lovers", "Writers & Lovers", "Lily King", "tbr", 2020),
  book("seed:cursed-child", "Harry Potter and the Cursed Child", "J. K. Rowling", "tbr", 2016),
  book("seed:into-the-blue", "Into the Blue", "Emma Brodie", "tbr"),
  book("seed:heart-the-lover", "Heart the Lover", "Lily King", "tbr", 2025),
  book("seed:these-hills", "How Much of These Hills Is Gold", "C Pam Zhang", "tbr", 2020),
  book("seed:lost-hours", "The Book of Lost Hours", "Hayley Gelfuso", "tbr", 2025),
  book("seed:fruit-fly", "Fruit Fly", "Josh Silver", "tbr"),
  book("seed:tomorrow", "Tomorrow, and Tomorrow, and Tomorrow", "Gabrielle Zevin", "finished", 2022),
  book("seed:lessons-chemistry", "Lessons in Chemistry", "Bonnie Garmus", "finished", 2022),
];

/** How many other readers have each book on their shelf (for the "Read by Most Reading Buddies" sort). */
export const seedBuddyCounts: Record<string, number> = {
  "seed:anxious-people": 4,
  "seed:midnight-library": 3,
  "seed:fruit-fly": 3,
  "seed:my-friends": 2,
  "seed:cursed-child": 2,
  "seed:writers-lovers": 1,
  "seed:east-of-eden": 1,
};

export function seedRequests(): BuddyRequest[] {
  const now = new Date().toISOString();
  return [
    {
      id: "seed-req-1",
      direction: "incoming",
      otherName: "Maria",
      otherHandle: "maria_reads",
      bookKey: "seed:fruit-fly",
      bookTitle: "Fruit Fly",
      coverId: null,
      proposedAt: upcoming(2, 16),
      meetPreference: "in_person",
      location: "Coupa Cafe, Stanford, CA",
      availabilitySummary: null,
      status: "pending",
      createdAt: now,
    },
    {
      id: "seed-req-2",
      direction: "incoming",
      otherName: "Jordan",
      otherHandle: "jordan_j",
      bookKey: "seed:midnight-library",
      bookTitle: "The Midnight Library",
      coverId: null,
      proposedAt: upcoming(3, 19),
      meetPreference: "virtual",
      location: "Video call",
      availabilitySummary: null,
      status: "pending",
      createdAt: now,
    },
    {
      id: "seed-req-3",
      direction: "incoming",
      otherName: "Priya",
      otherHandle: "priya_p",
      bookKey: "seed:anxious-people",
      bookTitle: "Anxious People",
      coverId: null,
      proposedAt: upcoming(5, 10),
      meetPreference: "in_person",
      location: "Green Library, Stanford, CA",
      availabilitySummary: null,
      status: "pending",
      createdAt: now,
    },
  ];
}
