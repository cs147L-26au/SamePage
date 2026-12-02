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
  lat: 37.4419,
  lng: -122.143,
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
      otherId: "00000000-0000-0000-0000-000000000002",
      matchReason: null,
      myAccepted: false,
      theirAccepted: true, // the sender already wants to meet
      skipped: [],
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
      otherId: "00000000-0000-0000-0000-000000000003",
      matchReason: null,
      myAccepted: false,
      theirAccepted: true, // the sender already wants to meet
      skipped: [],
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
      otherId: "00000000-0000-0000-0000-000000000004",
      matchReason: null,
      myAccepted: false,
      theirAccepted: true, // the sender already wants to meet
      skipped: [],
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

/* ------------------------------------------------------------------ */
/* Demo readers for matching (mirrors supabase/schema.sql)             */
/* ------------------------------------------------------------------ */

/** Half-hour slots from 7:00 AM (0) to 9:30 PM (29). */
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const everyWeekday = (slots: number[]) => ({ 0: slots, 1: slots, 2: slots, 3: slots, 4: slots });

export type DemoReader = {
  id: string;
  name: string;
  handle: string;
  neighborhood: string;
  lat: number;
  lng: number;
  /** Their usual weekly free time: day (0 = Monday) -> slots. */
  free: Record<number, number[]>;
  books: { key: string; title: string }[];
};

/**
 * Maria, Jordan and Priya: the readers the matching algorithm can pair you with
 * in demo mode. They aren't real people, so the app accepts a match for them
 * after a few seconds (see DEMO_ACCEPT_MS in AppDataContext).
 */
export const DEMO_READERS: DemoReader[] = [
  {
    id: "00000000-0000-0000-0000-000000000002",
    name: "Maria",
    handle: "maria_reads",
    neighborhood: "Stanford",
    lat: 37.4275,
    lng: -122.1697,
    free: { ...everyWeekday(range(20, 27)), 5: range(6, 17), 6: range(6, 17) }, // weekday evenings 5-9 PM, weekends 10 AM-4 PM
    books: [
      { key: "seed:fruit-fly", title: "Fruit Fly" },
      { key: "seed:anxious-people", title: "Anxious People" },
      { key: "seed:my-friends", title: "My Friends" },
      { key: "seed:correspondent", title: "The Correspondent" },
      { key: "seed:lost-hours", title: "The Book of Lost Hours" },
      { key: "seed:heart-the-lover", title: "Heart the Lover" },
      { key: "seed:tomorrow", title: "Tomorrow, and Tomorrow, and Tomorrow" },
    ],
  },
  {
    id: "00000000-0000-0000-0000-000000000003",
    name: "Jordan",
    handle: "jordan_j",
    neighborhood: "Palo Alto",
    lat: 37.4419,
    lng: -122.143,
    free: { ...everyWeekday(range(24, 29)), 5: [...range(14, 19), ...range(24, 27)], 6: range(14, 19) }, // evenings 7-10 PM, weekend afternoons
    books: [
      { key: "seed:midnight-library", title: "The Midnight Library" },
      { key: "seed:anxious-people", title: "Anxious People" },
      { key: "seed:cursed-child", title: "Harry Potter and the Cursed Child" },
      { key: "seed:deacon-king-kong", title: "Deacon King Kong" },
      { key: "seed:these-hills", title: "How Much of These Hills Is Gold" },
      { key: "seed:into-the-blue", title: "Into the Blue" },
      { key: "seed:fruit-fly", title: "Fruit Fly" },
    ],
  },
  {
    id: "00000000-0000-0000-0000-000000000004",
    name: "Priya",
    handle: "priya_p",
    neighborhood: "Stanford",
    lat: 37.4275,
    lng: -122.1697,
    free: { 0: range(4, 9), 1: range(16, 21), 2: range(4, 9), 3: range(16, 21), 4: range(4, 9), 5: range(4, 9) }, // mornings / late afternoons
    books: [
      { key: "seed:anxious-people", title: "Anxious People" },
      { key: "seed:writers-lovers", title: "Writers & Lovers" },
      { key: "seed:east-of-eden", title: "East of Eden" },
      { key: "seed:midnight-library", title: "The Midnight Library" },
      { key: "seed:lessons-chemistry", title: "Lessons in Chemistry" },
      { key: "seed:correspondent", title: "The Correspondent" },
      { key: "seed:my-friends", title: "My Friends" },
    ],
  },
];

export const DEMO_READER_IDS = new Set(DEMO_READERS.map((r) => r.id));
