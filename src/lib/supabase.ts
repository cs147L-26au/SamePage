/**
 * Supabase client.
 *
 * Reads the project URL and anon key from .env (see .env.example). If they're
 * missing, `supabase` is null and the app runs on local demo data instead
 * (see src/data/repository.ts), with no sign-in, so the UI still works before
 * the database is set up.
 */
import "react-native-url-polyfill/auto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { AppState } from "react-native";
import { authSessionStorage } from "./authStorage";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          storage: authSessionStorage,
          persistSession: true, // stay logged in between launches
          autoRefreshToken: true,
          detectSessionInUrl: false, // no browser redirects in a native app
        },
      })
    : null;

// Supabase's React Native guidance: only refresh the login token while the app
// is open, so it doesn't try (and fail) in the background.
if (supabase) {
  const client = supabase;
  AppState.addEventListener("change", (state) => {
    if (state === "active") void client.auth.startAutoRefresh();
    else void client.auth.stopAutoRefresh();
  });
}

/** The demo profile from supabase/schema.sql, used when there's no database (or no sign-in). */
export const DEMO_USER_ID = process.env.EXPO_PUBLIC_DEMO_USER_ID ?? "00000000-0000-0000-0000-000000000001";

let currentUserId = DEMO_USER_ID;

/** The signed-in reader's id (their Supabase Auth user id). Every database call uses this. */
export function getCurrentUserId(): string {
  return currentUserId;
}

/** Set by AuthContext whenever someone logs in or out. */
export function setCurrentUserId(id: string | null): void {
  currentUserId = id ?? DEMO_USER_ID;
}
