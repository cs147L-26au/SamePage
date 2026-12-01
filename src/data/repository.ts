/**
 * All reads and writes to the database go through this file.
 *
 * With Supabase configured (see .env.example), every function reads or writes
 * the tables defined in supabase/schema.sql. Without it, the same functions
 * work on an in-memory copy of the demo data so the app still runs.
 */
import { getCurrentUserId, supabase } from "../lib/supabase";
import { seedBuddyCounts, seedProfile, seedRequests, seedShelf } from "./seed";
import { currentWeekStart, deviceTimeZone, emptySlots } from "./time";
import type {
  Availability,
  Book,
  BuddyRequest,
  DayIndex,
  MeetPreference,
  Profile,
  RequestStatus,
  ShelfBook,
  ShelfStatus,
} from "./types";

export const usingSupabase = supabase !== null;

export type AppSnapshot = {
  profile: Profile;
  shelf: ShelfBook[];
  availability: Availability | null;
  requests: BuddyRequest[];
  buddyCounts: Record<string, number>;
};

/* ------------------------------------------------------------------ */
/* Row types (snake_case, as stored in Postgres)                       */
/* ------------------------------------------------------------------ */

type ProfileRow = {
  id: string;
  name: string;
  handle: string;
  avatar_uri: string | null;
  meet_preference: MeetPreference;
  neighborhood: string | null;
  radius_miles: number | null;
  places: string[] | null;
};

type ShelfRow = {
  book_key: string;
  title: string;
  author: string | null;
  cover_id: number | null;
  first_publish_year: number | null;
  rating: number | null;
  status: ShelfStatus;
  added_at: string;
};

type AvailabilityRow = {
  week_start: string;
  time_zone: string;
  block_minutes: number;
  slots: Partial<Record<string, number[]>>;
};

type RequestRow = {
  id: string;
  from_user: string;
  to_user: string | null;
  book_key: string | null;
  book_title: string;
  cover_id: number | null;
  proposed_at: string | null;
  meet_preference: MeetPreference | null;
  location: string | null;
  availability_summary: string | null;
  status: RequestStatus;
  created_at: string;
};

const toProfile = (r: ProfileRow): Profile => ({
  id: r.id,
  name: r.name,
  handle: r.handle,
  avatarUri: r.avatar_uri ?? null,
  meetPreference: r.meet_preference,
  neighborhood: r.neighborhood ?? "",
  radiusMiles: r.radius_miles ?? 10,
  places: r.places ?? [],
});

const toShelfBook = (r: ShelfRow): ShelfBook => ({
  key: r.book_key,
  title: r.title,
  author: r.author ?? "Unknown author",
  coverId: r.cover_id,
  year: r.first_publish_year,
  rating: r.rating === null ? null : Number(r.rating),
  status: r.status,
  addedAt: r.added_at,
});

const toAvailability = (r: AvailabilityRow): Availability => {
  const slots = emptySlots();
  for (const [day, list] of Object.entries(r.slots ?? {})) {
    const i = Number(day) as DayIndex;
    if (i >= 0 && i <= 6 && Array.isArray(list)) slots[i] = list;
  }
  return {
    weekStart: r.week_start,
    timeZone: r.time_zone,
    blockMinutes: r.block_minutes === 60 ? 60 : 30,
    slots,
  };
};

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

/* ------------------------------------------------------------------ */
/* Local fallback store                                                */
/* ------------------------------------------------------------------ */

const local: AppSnapshot = {
  profile: { ...seedProfile },
  shelf: seedShelf.map((b) => ({ ...b })),
  availability: null,
  requests: seedRequests(),
  buddyCounts: { ...seedBuddyCounts },
};
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

/* ------------------------------------------------------------------ */
/* Reads                                                               */
/* ------------------------------------------------------------------ */

export async function loadSnapshot(): Promise<AppSnapshot> {
  if (!supabase) return clone(local);
  const me = getCurrentUserId();

  // A reader who just signed up has no profile row yet: create it (with the
  // demo starter data) the first time they open the app.
  const existing = check(await supabase.from("profiles").select("id").eq("id", me).maybeSingle()) as { id: string } | null;
  if (!existing) await createProfileForNewReader(me);

  const [profileRes, shelfRes, availabilityRes, requestRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", me).single(),
    supabase.from("shelf_books").select("*").eq("user_id", me).order("added_at", { ascending: true }),
    supabase
      .from("availability")
      .select("*")
      .eq("user_id", me)
      .eq("week_start", currentWeekStart())
      .maybeSingle(),
    supabase
      .from("buddy_requests")
      .select("*")
      .or(`to_user.eq.${me},from_user.eq.${me}`)
      .not("status", "in", "(declined,cancelled)")
      .order("created_at", { ascending: false }),
  ]);

  const profile = toProfile(check(profileRes) as ProfileRow);
  const shelf = (check(shelfRes) as ShelfRow[]).map(toShelfBook);
  const availabilityRow = check(availabilityRes) as AvailabilityRow | null;
  const requestRows = check(requestRes) as RequestRow[];

  // Names of the other readers in these requests.
  const otherIds = [
    ...new Set(requestRows.map((r) => (r.from_user === me ? r.to_user : r.from_user)).filter(Boolean)),
  ] as string[];
  const names: Record<string, string> = {};
  const handles: Record<string, string | null> = {};
  if (otherIds.length) {
    const rows = check(await supabase.from("profiles").select("id,name,handle").in("id", otherIds)) as {
      id: string;
      name: string;
      handle: string | null;
    }[];
    rows.forEach((p) => {
      names[p.id] = p.name;
      handles[p.id] = p.handle;
    });
  }

  const requests: BuddyRequest[] = requestRows.map((r) => {
    const outgoing = r.from_user === me;
    const otherId = outgoing ? r.to_user : r.from_user;
    return {
      id: r.id,
      direction: outgoing ? "outgoing" : "incoming",
      otherName: otherId ? (names[otherId] ?? "A reader") : null,
      otherHandle: otherId ? (handles[otherId] ?? null) : null,
      bookKey: r.book_key,
      bookTitle: r.book_title,
      coverId: r.cover_id,
      proposedAt: r.proposed_at,
      meetPreference: r.meet_preference ?? "either",
      location: r.location ?? "",
      availabilitySummary: r.availability_summary,
      status: r.status,
      createdAt: r.created_at,
    };
  });

  // How many other readers have each of my books (for sorting).
  const buddyCounts: Record<string, number> = {};
  const keys = shelf.map((b) => b.key);
  if (keys.length) {
    const rows = check(
      await supabase.from("shelf_books").select("book_key").in("book_key", keys).neq("user_id", me),
    ) as { book_key: string }[];
    rows.forEach((r) => (buddyCounts[r.book_key] = (buddyCounts[r.book_key] ?? 0) + 1));
  }

  return {
    profile,
    shelf,
    availability: availabilityRow ? toAvailability(availabilityRow) : null,
    requests,
    buddyCounts,
  };
}

/* ------------------------------------------------------------------ */
/* Writes                                                              */
/* ------------------------------------------------------------------ */

export async function saveProfile(p: Profile): Promise<void> {
  if (!supabase) {
    local.profile = { ...p };
    return;
  }
  check(
    await supabase
      .from("profiles")
      .update({
        avatar_uri: p.avatarUri,
        meet_preference: p.meetPreference,
        neighborhood: p.neighborhood,
        radius_miles: p.radiusMiles,
        places: p.places,
        updated_at: new Date().toISOString(),
      })
      .eq("id", p.id),
  );
}

export async function addShelfBook(b: Book, status: ShelfStatus): Promise<ShelfBook> {
  const row: ShelfBook = { ...b, status, addedAt: new Date().toISOString() };
  if (!supabase) {
    local.shelf = [...local.shelf.filter((x) => x.key !== b.key), row];
    return row;
  }
  check(
    await supabase.from("shelf_books").upsert(
      {
        user_id: getCurrentUserId(),
        book_key: b.key,
        title: b.title,
        author: b.author,
        cover_id: b.coverId,
        first_publish_year: b.year,
        rating: b.rating,
        status,
        added_at: row.addedAt,
      },
      { onConflict: "user_id,book_key" },
    ),
  );
  return row;
}

export async function updateShelfBook(key: string, patch: Partial<Pick<ShelfBook, "status" | "coverId" | "rating" | "year">>): Promise<void> {
  if (!supabase) {
    local.shelf = local.shelf.map((b) => (b.key === key ? { ...b, ...patch } : b));
    return;
  }
  const update: Record<string, unknown> = {};
  if (patch.status !== undefined) update.status = patch.status;
  if (patch.coverId !== undefined) update.cover_id = patch.coverId;
  if (patch.rating !== undefined) update.rating = patch.rating;
  if (patch.year !== undefined) update.first_publish_year = patch.year;
  check(await supabase.from("shelf_books").update(update).eq("user_id", getCurrentUserId()).eq("book_key", key));
}

export async function removeShelfBook(key: string): Promise<void> {
  if (!supabase) {
    local.shelf = local.shelf.filter((b) => b.key !== key);
    return;
  }
  check(await supabase.from("shelf_books").delete().eq("user_id", getCurrentUserId()).eq("book_key", key));
}

export async function saveAvailability(a: Availability): Promise<void> {
  if (!supabase) {
    local.availability = clone(a);
    return;
  }
  check(
    await supabase.from("availability").upsert(
      {
        user_id: getCurrentUserId(),
        week_start: a.weekStart,
        time_zone: a.timeZone,
        block_minutes: a.blockMinutes,
        slots: a.slots,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,week_start" },
    ),
  );
}

export async function respondToRequest(id: string, status: RequestStatus): Promise<void> {
  if (!supabase) {
    local.requests = local.requests.map((r) => (r.id === id ? { ...r, status } : r));
    return;
  }
  check(await supabase.from("buddy_requests").update({ status }).eq("id", id));
}

export type NewRequest = {
  book: Pick<Book, "key" | "title" | "coverId">;
  meetPreference: MeetPreference;
  location: string;
  availabilitySummary: string;
};

export async function createRequest(req: NewRequest): Promise<BuddyRequest> {
  const base: Omit<BuddyRequest, "id"> = {
    direction: "outgoing",
    otherName: null,
    otherHandle: null,
    bookKey: req.book.key,
    bookTitle: req.book.title,
    coverId: req.book.coverId,
    proposedAt: null,
    meetPreference: req.meetPreference,
    location: req.location,
    availabilitySummary: req.availabilitySummary,
    status: "pending",
    createdAt: new Date().toISOString(),
  };
  if (!supabase) {
    const created = { ...base, id: `local-${Date.now()}` };
    local.requests = [created, ...local.requests];
    return created;
  }
  const row = check(
    await supabase
      .from("buddy_requests")
      .insert({
        from_user: getCurrentUserId(),
        to_user: null, // open request: matched with a buddy later
        book_key: req.book.key,
        book_title: req.book.title,
        cover_id: req.book.coverId,
        meet_preference: req.meetPreference,
        location: req.location,
        availability_summary: req.availabilitySummary,
      })
      .select("id, created_at")
      .single(),
  ) as { id: string; created_at: string };
  return { ...base, id: row.id, createdAt: row.created_at };
}

/** Default availability for a new week. */
export function blankAvailability(): Availability {
  return { weekStart: currentWeekStart(), timeZone: deviceTimeZone(), blockMinutes: 30, slots: emptySlots() };
}

/* ------------------------------------------------------------------ */
/* New accounts                                                        */
/* ------------------------------------------------------------------ */

/** Demo readers from supabase/schema.sql who send every new account a request (Wizard of Oz). */
const DEMO_SENDERS = [
  { id: "00000000-0000-0000-0000-000000000002", requestIndex: 0 }, // Maria
  { id: "00000000-0000-0000-0000-000000000003", requestIndex: 1 }, // Jordan
  { id: "00000000-0000-0000-0000-000000000004", requestIndex: 2 }, // Priya
];

/** "katie_heff@stanford.edu" -> "katie_heff" (letters, numbers, _ and . only). */
function handleFrom(text: string): string {
  return text.split("@")[0].toLowerCase().replace(/[^a-z0-9_.]/g, "").slice(0, 20) || "reader";
}

/**
 * Make the profile row for a reader who just signed up, using the name and
 * username they typed on the sign-up screen. Like the demo account, a new
 * account starts with the starter shelf and three requests from demo readers,
 * so usability-test participants can do every task right away.
 */
async function createProfileForNewReader(me: string): Promise<void> {
  if (!supabase) return;
  const { data } = await supabase.auth.getUser();
  const meta = (data.user?.user_metadata ?? {}) as { name?: string; handle?: string };
  const name = meta.name?.trim() || handleFrom(data.user?.email ?? "Reader");
  let handle = handleFrom(meta.handle || data.user?.email || "reader");

  const insertProfile = (h: string) =>
    supabase!.from("profiles").insert({
      id: me,
      name,
      handle: h,
      meet_preference: "either",
      neighborhood: "",
      radius_miles: 10,
      places: [],
    });
  let res = await insertProfile(handle);
  if (res.error?.code === "23505") {
    // Username taken since sign-up: add a few digits so the account still works.
    handle = `${handle.slice(0, 15)}${Math.floor(1000 + Math.random() * 9000)}`;
    res = await insertProfile(handle);
  }
  check(res);

  // Starter data. If any of it fails, the account still works without it.
  try {
    const now = Date.now();
    check(
      await supabase.from("shelf_books").insert(
        seedShelf.map((b, i) => ({
          user_id: me,
          book_key: b.key,
          title: b.title,
          author: b.author,
          first_publish_year: b.year,
          status: b.status,
          added_at: new Date(now + i).toISOString(), // keep the starter order
        })),
      ),
    );
    const demoRequests = seedRequests();
    check(
      await supabase.from("buddy_requests").insert(
        DEMO_SENDERS.map(({ id, requestIndex }) => {
          const r = demoRequests[requestIndex];
          return {
            from_user: id,
            to_user: me,
            book_key: r.bookKey,
            book_title: r.bookTitle,
            proposed_at: r.proposedAt,
            meet_preference: r.meetPreference,
            location: r.location,
          };
        }),
      ),
    );
  } catch {
    // e.g. the demo readers were deleted from the database; skip the starter data.
  }
}
