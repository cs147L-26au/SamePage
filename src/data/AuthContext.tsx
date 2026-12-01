/**
 * Sign-in state (Supabase Auth, email + password).
 *
 * Screens call `useAuth()` for the current session and for logIn / signUp /
 * logOut. Every database call reads the signed-in reader's id through
 * getCurrentUserId(), which this provider keeps up to date.
 *
 * Without a .env (no Supabase), there's no sign-in: the app opens straight into
 * the demo account, as before.
 */
import type { Session } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { DEMO_USER_ID, setCurrentUserId, supabase } from "../lib/supabase";

type SignUpInput = { name: string; handle: string; email: string; password: string };
type SignUpResult = { error: string | null; needsConfirmation: boolean };

type Auth = {
  /** False until we've checked for a saved session. */
  ready: boolean;
  /** True when the app needs someone to log in (Supabase is set up and no one is). */
  needsLogin: boolean;
  userId: string;
  email: string | null;
  logIn: (email: string, password: string) => Promise<string | null>;
  signUp: (input: SignUpInput) => Promise<SignUpResult>;
  logOut: () => Promise<void>;
};

const Ctx = createContext<Auth | null>(null);

/** Supabase's error messages, rewritten for readers. */
function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return "That email and password don't match. Try again.";
  if (m.includes("email not confirmed")) return "Confirm your email first (check your inbox), then log in.";
  if (m.includes("already registered") || m.includes("already been registered"))
    return "There's already an account with that email. Try logging in.";
  if (m.includes("password") && m.includes("at least")) return "Your password needs at least 6 characters.";
  if (m.includes("rate limit") || m.includes("too many")) return "Too many tries. Wait a minute and try again.";
  if (m.includes("network") || m.includes("fetch")) return "Couldn't reach SamePage. Check your connection.";
  return message;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(supabase === null);
  const [session, setSession] = useState<Session | null>(null);

  const apply = useCallback((s: Session | null) => {
    setCurrentUserId(s?.user.id ?? null);
    setSession(s);
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let cancelled = false;
    // A saved session from last time keeps the reader logged in.
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!cancelled) apply(data.session);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => apply(s));
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [apply]);

  const logIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return null;
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    return error ? friendly(error.message) : null;
  }, []);

  const signUp = useCallback(async ({ name, handle, email, password }: SignUpInput): Promise<SignUpResult> => {
    if (!supabase) return { error: null, needsConfirmation: false };
    // Usernames are unique: check before creating the account.
    const taken = await supabase.from("profiles").select("id").eq("handle", handle).maybeSingle();
    if (taken.data) return { error: "That username is taken. Try another one.", needsConfirmation: false };

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      // Saved on the account; used to create the profile on first launch.
      options: { data: { name: name.trim(), handle } },
    });
    if (error) return { error: friendly(error.message), needsConfirmation: false };
    // With "Confirm email" on in Supabase, there's no session until they click the email link.
    return { error: null, needsConfirmation: !data.session };
  }, []);

  const logOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
  }, []);

  const value = useMemo<Auth>(
    () => ({
      ready,
      needsLogin: supabase !== null && session === null,
      userId: session?.user.id ?? DEMO_USER_ID,
      email: session?.user.email ?? null,
      logIn,
      signUp,
      logOut,
    }),
    [ready, session, logIn, signUp, logOut],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): Auth {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside <AuthProvider>");
  return v;
}
