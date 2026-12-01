/**
 * App-wide state: profile, bookshelf, availability and buddy requests.
 *
 * Screens read data with `useAppData()` and call the actions below. Each
 * action updates the UI right away (optimistic update), saves to the
 * database, and rolls back with an error message if the save fails.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Alert } from "react-native";
import { lookupBook } from "../lib/openLibrary";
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
  respond: (id: string, status: RequestStatus) => Promise<boolean>;
  /** Unsend a request you sent, or call off an accepted meetup. */
  cancelRequest: (id: string) => Promise<boolean>;
  sendRequest: (r: NewRequest) => Promise<BuddyRequest | null>;
};

const Ctx = createContext<AppData | null>(null);

const EMPTY: AppSnapshot = {
  profile: {
    id: "",
    name: "",
    handle: "",
    avatarUri: null,
    meetPreference: "either",
    neighborhood: "",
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
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : String(e));
      setLoadState("error");
    }
  }, [resolveMissingCovers]);

  useEffect(() => {
    void reload();
  }, [reload]);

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

      saveProfile: (p) => optimistic("save your profile", (d) => ({ ...d, profile: p }), () => repo.saveProfile(p)),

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

      respond: (id, status) =>
        optimistic(
          status === "accepted" ? "accept that request" : status === "cancelled" ? "cancel that request" : "decline that request",
          (d) => ({
            ...d,
            requests: d.requests
              .map((r) => (r.id === id ? { ...r, status } : r))
              .filter((r) => r.status !== "declined" && r.status !== "cancelled"),
          }),
          () => repo.respondToRequest(id, status),
        ),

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
          return created;
        } catch (e) {
          showSaveError("send your request", e);
          return null;
        }
      },
    }),
    [data, loadState, loadError, reload, optimistic],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppData(): AppData {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAppData must be used inside <AppDataProvider>");
  return v;
}

/* Small derived selectors used by several screens. */

export function usePendingIncoming() {
  const { requests } = useAppData();
  return requests.filter((r) => r.direction === "incoming" && r.status === "pending");
}

export function useUpcomingMatches() {
  const { requests } = useAppData();
  return requests
    .filter((r) => r.status === "accepted")
    .sort((a, b) => (a.proposedAt ?? "").localeCompare(b.proposedAt ?? ""));
}
