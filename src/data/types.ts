/** Shared data types for the app. Database rows are mapped to these in repository.ts. */

export type Book = {
  /** Open Library work key, e.g. "/works/OL82563W". Used as the book's id. */
  key: string;
  title: string;
  author: string;
  /** Open Library cover id; null until we've looked it up. */
  coverId: number | null;
  year: number | null;
  /** Average Open Library rating out of 5, if known. */
  rating: number | null;
};

export type ShelfStatus = "reading" | "tbr" | "finished";

/** Section names as shown in the app. */
export const SHELF_LABELS: Record<ShelfStatus, string> = {
  tbr: "To Be Read",
  reading: "Currently Reading",
  finished: "Finished",
};

export type ShelfBook = Book & {
  status: ShelfStatus;
  addedAt: string; // ISO timestamp
};

export type MeetPreference = "in_person" | "virtual" | "either";

export type Profile = {
  id: string;
  name: string;
  handle: string;
  /**
   * Profile photo. A `file://` URI inside the app's own document directory
   * (see src/lib/avatar.ts), or null when the reader hasn't set one.
   */
  avatarUri: string | null;
  meetPreference: MeetPreference;
  neighborhood: string;
  /** Map point of `neighborhood`, looked up when the profile is saved (null if unknown). */
  lat: number | null;
  lng: number | null;
  radiusMiles: number;
  places: string[];
};

/** Day index: 0 = Monday ... 6 = Sunday (matches the Mon–Sun strip in the design). */
export type DayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * A user's free reading time for one week. Each day holds the half-hour
 * slots that are free. Slot 0 = 7:00 AM, slot 29 = 9:30 PM (see time.ts).
 */
export type Availability = {
  weekStart: string; // Monday of the week, "YYYY-MM-DD"
  timeZone: string; // IANA zone, e.g. "America/Los_Angeles"
  blockMinutes: 30 | 60;
  slots: Record<DayIndex, number[]>;
};

/** "cancelled" = a sent request was unsent, or an accepted meetup was called off. */
export type RequestStatus = "pending" | "accepted" | "declined" | "cancelled";

export type BuddyRequest = {
  id: string;
  direction: "incoming" | "outgoing";
  /** Name of the other reader (the sender for incoming requests). */
  otherName: string | null;
  /** The other reader's @handle, when known. */
  otherHandle: string | null;
  /** The other reader's profile id (null for a request still waiting for a match). */
  otherId: string | null;
  /** Why the matching algorithm paired you (see src/lib/matching.ts). */
  matchReason: string | null;
  /**
   * Both readers have to accept a match before it becomes a meetup.
   * `myAccepted` / `theirAccepted` say who has said yes so far.
   */
  myAccepted: boolean;
  theirAccepted: boolean;
  /** Readers who said no to this request; matching skips them. */
  skipped: string[];
  bookKey: string | null;
  bookTitle: string;
  coverId: number | null;
  proposedAt: string | null; // ISO timestamp
  meetPreference: MeetPreference;
  location: string;
  availabilitySummary: string | null;
  status: RequestStatus;
  createdAt: string;
};

/** One chat message between matched readers. */
export type ChatMessage = {
  id: string;
  requestId: string;
  sender: string;
  body: string;
  createdAt: string;
};

export const MEET_LABELS: Record<MeetPreference, string> = {
  in_person: "In Person",
  virtual: "Virtual",
  either: "Either",
};
