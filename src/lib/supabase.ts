/**
 * Supabase client.
 *
 * Reads the project URL and anon key from .env (see .env.example). If they're
 * missing, `supabase` is null and the app runs on local demo data instead
 * (see src/data/repository.ts), so the UI still works before the database
 * is set up.
 */
import "react-native-url-polyfill/auto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        // No sign-in yet, so there's no session to store.
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

/**
 * The signed-in reader. Until auth is added this is a fixed demo profile
 * created by supabase/schema.sql. Override it in .env to test as someone else.
 */
export const CURRENT_USER_ID =
  process.env.EXPO_PUBLIC_DEMO_USER_ID ?? "00000000-0000-0000-0000-000000000001";
