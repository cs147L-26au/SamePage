/**
 * Where Supabase keeps the signed-in session, so readers stay logged in
 * between launches.
 *
 * Uses expo-file-system (already in the development build for profile photos),
 * so adding sign-in doesn't require a new build. The session is a small JSON
 * file in the app's private documents folder. For a production app you'd use
 * expo-secure-store (the device keychain) instead.
 */
import { File, Paths } from "expo-file-system";
import { Platform } from "react-native";

function fileFor(key: string): File {
  return new File(Paths.document, `auth-${key.replace(/[^a-z0-9._-]/gi, "_")}.json`);
}

const web = Platform.OS === "web" && typeof globalThis.localStorage !== "undefined";

export const authSessionStorage = {
  async getItem(key: string): Promise<string | null> {
    try {
      if (web) return globalThis.localStorage.getItem(key);
      const file = fileFor(key);
      return file.exists ? await file.text() : null;
    } catch {
      return null; // Unreadable session = logged out; never crash on launch.
    }
  },
  async setItem(key: string, value: string): Promise<void> {
    try {
      if (web) return globalThis.localStorage.setItem(key, value);
      const file = fileFor(key);
      if (!file.exists) file.create({ intermediates: true });
      await file.write(value);
    } catch {
      // If saving fails, the reader just has to log in again next launch.
    }
  },
  async removeItem(key: string): Promise<void> {
    try {
      if (web) return globalThis.localStorage.removeItem(key);
      const file = fileFor(key);
      if (file.exists) file.delete();
    } catch {
      // Already gone.
    }
  },
};
