/**
 * App-wide state: profile, bookshelf, availability and buddy requests.
 *
 * Screens read data with `useAppData()` and call the actions below. Each
 * action updates the UI right away (optimistic update), saves to the
 * database, and rolls back with an error message if the save fails.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Alert } from "react-native";
import { geocode } from "../lib/geocode";
import { lookupBook } from "../lib/openLibrary";
import { chatClosesAt, isChatOpen } from "./chat";
import * as repo from "./repository";
import type { AppSnapshot, NewRequest } from "./repository";
import { currentWeekStart } from "./time";
import type { Availability, Book, BuddyRequest, Profile, RequestStatus, ShelfStatus } from "./types";

type LoadState = "loading" | "ready" | "error";

type AppData = AppSnapshot & {
  loadState: LoadState;
  loadError: string | null;
  reload: () => Promise<void>;
  saveProfile: (p: Profile) => Promise<boolean>;
  addBook: (b: Book, status?: ShelfStatus) => Promise<boolean>;
  moveBook: (key: string, status: ShelfStatus) => Promise<boolean>;
  removeBook: (key: string) => Promise<boolean>;
  saveAvailability: (a: Availability) => Promise<boolean>;
  /** Get the latest requests from the database (e.g. to see if a buddy accepted). */
  refreshRequests: () => Promise<void>;
  /**
   * Accept or decline a match or request. Both readers have to accept before
   * it becomes a meetup. Declining a match you asked for looks for the next buddy.
   */
  respond: (id: string, status: RequestStatus) => Promise<boolean>;
  /** Unsend a request you sent, or call off an accepted meetup. */
  cancelRequest: (id: string) => Promise<boolean>;
  /** Sends the request and runs the matching algorithm right away. */
  sendRequest: (r: NewRequest) => Promise<BuddyRequest | null>;
  /** Runs matching again for a request still waiting. True if it found a buddy. */
  retryMatch: (id: string) => Promise<boolean>;
};

const Ctx = createContext<AppData | null>(null);

/** How long the demo readers (Maria, Jordan, Priya) "take" to accept a match. */
const DEMO_ACCEPT_MS = 3000;
/** While you're waiting for a real reader to accept, check for their answer this often. */
const POLL_MS = 10000;

const EMPTY: AppSnapshot = {
  profile: {
    id: "",
    name: "",
    handle: "",
    avatarUri: null,
    meetPreference: "either",
    neighborhood: "",
    lat: null,
    lng: null,
    radiusMiles: 10,
    places: [],
  },
  shelf: [],
  availability: null,
  requests: [],
  buddyCounts: {},
};

function showSaveError(what: string, e: unknown) {
  const detail = e instanceof Error ? e.message : String(e);
  Alert.alert(`Couldn't ${what}`, `Your change wasn't saved. Check your connection and try again.\n\n(${detail})`);
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppSnapshot>(EMPTY);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [loadError, setLoadError] = useState<string | null>(null);
  // Keep the latest state in a ref so actions can roll back to it.
  const dataRef = useRef(data);
  dataRef.current = data;

  /** Fill in missing covers/ratings from Open Library, then save them so we only look each book up once. */
  const resolveMissingCovers = useCallback(async (snapshot: AppSnapshot) => {
    const missing = snapshot.shelf.filter((b) => b.coverId === null);
    await Promise.all(
      missing.map(async (b) => {
        try {
          const found = await lookupBook(b.title, b.author);
          if (!found) return;
          const patch = {
            coverId: found.coverId ?? null,
            rating: b.rating ?? found.rating ?? null,
            year: b.year ?? found.year ?? null,
          };
          setData((d) => ({
            ...d,
            shelf: d.shelf.map((x) => (x.key === b.key ? { ...x, ...patch } : x)),
            requests: d.requests.map((r) => (r.bookKey === b.key && r.coverId === null ? { ...r, coverId: patch.coverId } : r)),
          }));
          await repo.updateShelfBook(b.key, patch);
        } catch {
          // A missing cover isn't worth interrupting the user; the placeholder stays.
        }
      }),
    );
  }, []);

  /** Replace one request in state (e.g. after it's matched). */
  const putRequest = useCallback((r: BuddyRequest) => {
    setData((d) => ({ ...d, requests: d.requests.map((x) => (x.id === r.id ? r : x)) }));
  }, []);

  /** Demo readers can't tap Accept, so accept for them after a few seconds. */
  const demoTimers = useRef(new Set<string>());
  const scheduleDemoAccepts = useCallback(
    (requests: BuddyRequest[]) => {
      for (const r of requests.filter(repo.waitingOnDemoReader)) {
        const key = `${r.id}:${r.otherId}`;
        if (demoTimers.current.has(key)) continue;
        demoTimers.current.add(key);
        setTimeout(async () => {
          const now = dataRef.current.requests.find((x) => x.id === r.id);
          if (!now || !repo.waitingOnDemoReader(now) || now.otherId !== r.otherId) return;
          try {
            putRequest(await repo.demoReaderAccepts(now));
          } catch {
            demoTimers.current.delete(key); // try again on the next refresh
          }
        }, DEMO_ACCEPT_MS);
      }
    },
    [putRequest],
  );

  /** Run matching for a request you sent; returns the request with its match, or null. */
  const matchNow = useCallback(
    async (r: BuddyRequest) => {
      const matched = await repo.tryMatch(r);
      if (matched) {
        putRequest(matched);
        scheduleDemoAccepts([matched]);
      }
      return matched;
    },
    [putRequest, scheduleDemoAccepts],
  );

  /**
   * After loading: delete messages from chats that have closed, and try again
   * to match requests still waiting (someone new may be free now).
   */
  const afterLoad = useCallback(
    async (snapshot: AppSnapshot) => {
      const closed = snapshot.requests.filter((r) => r.status === "accepted" && chatClosesAt(r) && !isChatOpen(r));
      void repo.deleteMessages(closed.map((r) => r.id)).catch(() => {});
      scheduleDemoAccepts(snapshot.requests);
      for (let r of snapshot.requests.filter((x) => x.direction === "outgoing" && x.status === "pending")) {
        try {
          // A match whose time passed before you both accepted: look for a new time.
          if (r.otherId && isPast(r.proposedAt)) {
            r = await repo.expireMatch(r);
            putRequest(r);
          }
          if (!r.otherId) await matchNow(r);
        } catch {
          // Try again next time the app opens.
        }
      }
    },
    [putRequest, scheduleDemoAccepts, matchNow],
  );

  const reload = useCallback(async () => {
    setLoadState("loading");
    setLoadError(null);
    try {
      const snapshot = await repo.loadSnapshot();
      // Availability resets each week (feedback: users must update it weekly).
      if (snapshot.availability && snapshot.availability.weekStart !== currentWeekStart()) {
        snapshot.availability = null;
      }
      setData(snapshot);
      setLoadState("ready");
      void resolveMissingCovers(snapshot);
      void afterLoad(snapshot);
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : String(e));
      setLoadState("error");
    }
  }, [resolveMissingCovers, afterLoad]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const refreshRequests = useCallback(async () => {
    try {
      const fresh = await repo.loadRequests();
      setData((d) => ({
        ...d,
        // Keep covers we already looked up.
        requests: fresh.map((r) => ({ ...r, coverId: r.coverId ?? d.requests.find((x) => x.id === r.id)?.coverId ?? null })),
      }));
      scheduleDemoAccepts(fresh);
    } catch {
      // Offline: keep showing what we have.
    }
  }, [scheduleDemoAccepts]);

  // While a real reader still has to accept, check for their answer now and then.
  const waitingOnSomeone = data.requests.some((r) => r.status === "pending" && r.otherId && r.myAccepted && !r.theirAccepted);
  useEffect(() => {
    if (!waitingOnSomeone || !repo.usingSupabase) return;
    const timer = setInterval(() => void refreshRequests(), POLL_MS);
    return () => clearInterval(timer);
  }, [waitingOnSomeone, refreshRequests]);

  /** Apply a change locally, persist it, and undo it if saving fails. */
  const optimistic = useCallback(
    async (what: string, apply: (d: AppSnapshot) => AppSnapshot, persist: () => Promise<unknown>) => {
      const before = dataRef.current;
      setData(apply(before));
      try {
        await persist();
        return true;
      } catch (e) {
        setData(before);
        showSaveError(what, e);
        return false;
      }
    },
    [],
  );

  const value = useMemo<AppData>(
    () => ({
      ...data,
      loadState,
      loadError,
      reload,

      saveProfile: async (p) => {
        // A new "Where" needs a new map point (for matching's same-region rule).
        const whereChanged = p.neighborhood.trim() !== dataRef.current.profile.neighborhood.trim();
        const next = whereChanged ? { ...p, lat: null, lng: null } : p;
        const ok = await optimistic("save your profile", (d) => ({ ...d, profile: next }), () => repo.saveProfile(next));
        if (ok && whereChanged && next.neighborhood.trim()) {
          // Look it up in the background so saving stays instant.
          void geocode(next.neighborhood).then(async (place) => {
            if (!place || dataRef.current.profile.neighborhood !== next.neighborhood) return;
            const located = { ...dataRef.current.profile, lat: place.lat, lng: place.lng };
            setData((d) => ({ ...d, profile: located }));
            await repo.saveProfile(located).catch(() => {});
          });
        }
        return ok;
      },

      addBook: async (b, status = "tbr") => {
        if (dataRef.current.shelf.some((x) => x.key === b.key)) return true;
        const row = { ...b, status, addedAt: new Date().toISOString() };
        return optimistic(
          "add that book",
          (d) => ({ ...d, shelf: [...d.shelf, row] }),
          () => repo.addShelfBook(b, status),
        );
      },

      moveBook: (key, status) =>
        optimistic(
          "move that book",
          (d) => ({ ...d, shelf: d.shelf.map((b) => (b.key === key ? { ...b, status } : b)) }),
          () => repo.updateShelfBook(key, { status }),
        ),

      removeBook: (key) =>
        optimistic(
          "remove that book",
          (d) => ({ ...d, shelf: d.shelf.filter((b) => b.key !== key) }),
          () => repo.removeShelfBook(key),
        ),

      saveAvailability: (a) =>
        optimistic("save your availability", (d) => ({ ...d, availability: a }), () => repo.saveAvailability(a)),

      refreshRequests,

      respond: async (id, status) => {
        const r = dataRef.current.requests.find((x) => x.id === id);
        if (!r) return false;
        if (status === "cancelled") {
          return optimistic(
            "cancel that request",
            (d) => ({ ...d, requests: d.requests.filter((x) => x.id !== id) }),
            () => repo.respondToRequest(id, "cancelled"),
          );
        }
        if (status === "accepted") {
          let saved: BuddyRequest | null = null;
          const ok = await optimistic(
            "accept that match",
            (d) => ({
              ...d,
              requests: d.requests.map((x) =>
                x.id === id ? { ...x, myAccepted: true, status: x.theirAccepted ? "accepted" : x.status } : x,
              ),
            }),
            async () => (saved = await repo.acceptMatch(r)),
          );
          if (saved) putRequest(saved);
          return ok;
        }
        // Declined: you're out of this match. If it was your request, it goes back to
        // waiting and matching looks for the next buddy right away.
        let reset: BuddyRequest | null = null;
        const ok = await optimistic(
          "decline that match",
          (d) => ({
            ...d,
            requests:
              r.direction === "outgoing"
                ? d.requests.map((x) =>
                    x.id === id
                      ? { ...x, otherId: null, otherName: null, otherHandle: null, proposedAt: null, matchReason: null, myAccepted: false, theirAccepted: false }
                      : x,
                  )
                : d.requests.filter((x) => x.id !== id),
          }),
          async () => (reset = await repo.declineMatch(r)),
        );
        if (ok && reset && r.direction === "outgoing") {
          putRequest(reset);
          await matchNow(reset).catch(() => null);
        }
        return ok;
      },

      cancelRequest: (id) =>
        optimistic(
          "cancel that request",
          (d) => ({ ...d, requests: d.requests.filter((r) => r.id !== id) }),
          () => repo.respondToRequest(id, "cancelled"),
        ),

      sendRequest: async (r) => {
        try {
          const created = await repo.createRequest(r);
          setData((d) => ({ ...d, requests: [created, ...d.requests] }));
          // Run the matching algorithm right away (src/lib/matching.ts).
          try {
            const matched = await matchNow(created);
            if (matched) return matched;
          } catch {
            // No connection for matching: it stays waiting and is retried next launch.
          }
          return created;
        } catch (e) {
          showSaveError("send your request", e);
          return null;
        }
      },
      retryMatch: async (id) => {
        const r = dataRef.current.requests.find((x) => x.id === id);
        if (!r) return false;
        try {
          return (await matchNow(r)) !== null;
        } catch (e) {
          showSaveError("look for a buddy", e);
          return false;
        }
      },
    }),
    [data, loadState, loadError, reload, refreshRequests, optimistic, putRequest, matchNow],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppData(): AppData {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAppData must be used inside <AppDataProvider>");
  return v;
}

/* Small derived selectors used by several screens. */

const isPast = (iso: string | null) => iso !== null && new Date(iso).getTime() <= Date.now();

/**
 * Matches and requests waiting for YOUR answer (Accept / Decline): a reader
 * matched with your request, or someone's request matched with you.
 * (Counted on the Buddies tab badge.)
 */
export function usePendingIncoming() {
  const { requests } = useAppData();
  return requests.filter((r) => r.status === "pending" && r.otherId !== null && !r.myAccepted && !isPast(r.proposedAt));
}

/** Requests waiting on someone else: still looking for a buddy, or you accepted and they haven't yet. */
export function useWaitingRequests() {
  const { requests } = useAppData();
  return requests.filter(
    (r) =>
      r.status === "pending" &&
      ((r.direction === "outgoing" && r.otherId === null) || (r.otherId !== null && r.myAccepted && !isPast(r.proposedAt))),
  );
}

export function useUpcomingMatches() {
  const { requests } = useAppData();
  // Meetups drop off the list once they're over (when their chat closes).
  return requests
    .filter((r) => r.status === "accepted" && (!r.proposedAt || isChatOpen(r)))
    .sort((a, b) => (a.proposedAt ?? "").localeCompare(b.proposedAt ?? ""));
}
