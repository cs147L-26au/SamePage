/**
 * Log In / Sign Up screen, shown before the app whenever no one is signed in.
 *
 * One screen with two modes, so switching between them keeps what you typed in
 * the email field. Uses the app's design system: the display font header, Inter
 * text, dark green primary button.
 */
import { Feather } from "@expo/vector-icons";
import { useRef, useState, type ComponentRef, type Ref } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "../data/AuthContext";
import { announce } from "../lib/a11y";
import { colors, fonts, radius, spacing, type } from "../theme";
import { Button } from "./Button";
import { InfoNote } from "./Controls";
import { Header } from "./Text";

type Mode = "login" | "signup";
type InputRef = ComponentRef<typeof TextInput>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HANDLE = /^[a-z0-9_.]{3,20}$/;

/** Labeled text field. `error` shows under the field and is read by screen readers. */
function Field({
  label,
  error,
  prefix,
  secureToggle = false,
  inputRef,
  ...input
}: TextInputProps & {
  label: string;
  error?: string | null;
  prefix?: string;
  secureToggle?: boolean;
  inputRef?: Ref<InputRef>;
}) {
  const [hidden, setHidden] = useState(true);
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.inputWrap, error ? styles.inputError : null]}>
        {prefix ? <Text style={styles.prefix}>{prefix}</Text> : null}
        <TextInput
          ref={inputRef}
          {...input}
          secureTextEntry={secureToggle ? hidden : input.secureTextEntry}
          style={styles.input}
          placeholderTextColor={colors.grey}
          accessibilityLabel={label}
          accessibilityHint={error ?? undefined}
        />
        {secureToggle ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            accessibilityRole="button"
            accessibilityLabel={hidden ? "Show password" : "Hide password"}
            hitSlop={10}
          >
            <Feather name={hidden ? "eye" : "eye-off"} size={20} color={colors.grey} />
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={styles.fieldError} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function AuthScreen() {
  const { logIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showErrors, setShowErrors] = useState(false);
  const handleRef = useRef<InputRef>(null);
  const emailRef = useRef<InputRef>(null);
  const passwordRef = useRef<InputRef>(null);

  const signingUp = mode === "signup";
  /** Wrap a setter so typing clears the last "couldn't log in / sign up" message. */
  const edit = (set: (v: string) => void) => (v: string) => {
    set(v);
    setFormError(null);
  };
  const errors = {
    name: signingUp && !name.trim() ? "Enter your name." : null,
    handle: signingUp && !HANDLE.test(handle) ? "3–20 characters: letters, numbers, _ or ." : null,
    email: !EMAIL.test(email.trim()) ? "Enter a valid email address." : null,
    password: password.length < 6 ? "Use at least 6 characters." : null,
  };
  const hasErrors = Object.values(errors).some(Boolean);

  const switchMode = (next: Mode) => {
    setMode(next);
    setFormError(null);
    setShowErrors(false);
    if (next === "signup") setNotice(null);
  };

  const submit = async () => {
    setShowErrors(true);
    setFormError(null);
    if (hasErrors) {
      announce("Check the highlighted fields.");
      return;
    }
    setBusy(true);
    if (signingUp) {
      const result = await signUp({ name, handle, email, password });
      setBusy(false);
      if (result.error) {
        setFormError(result.error);
      } else if (result.needsConfirmation) {
        // Supabase "Confirm email" is on: they log in after clicking the link.
        setNotice(`We sent a confirmation link to ${email.trim()}. Tap it, then log in here.`);
        setPassword("");
        switchMode("login");
      }
      // Otherwise they're signed in and the app opens on its own.
    } else {
      const error = await logIn(email, password);
      setBusy(false);
      if (error) setFormError(error);
    }
  };

  const shown = (e: string | null) => (showErrors ? e : null);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Header style={styles.header}>SamePage</Header>
          <Text style={styles.tagline}>Find a reading buddy for the book you're reading.</Text>

          <Text style={styles.title} accessibilityRole="header">
            {signingUp ? "Create your account" : "Log in"}
          </Text>

          {notice ? <InfoNote style={styles.notice}>{notice}</InfoNote> : null}

          {signingUp ? (
            <>
              <Field
                label="Name"
                value={name}
                onChangeText={edit(setName)}
                placeholder="Katie H."
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
                onSubmitEditing={() => handleRef.current?.focus()}
                error={shown(errors.name)}
              />
              <Field
                label="Username"
                inputRef={handleRef}
                prefix="@"
                value={handle}
                onChangeText={edit((t) => setHandle(t.toLowerCase().replace(/[^a-z0-9_.]/g, "")))}
                placeholder="katie_heff"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username-new"
                textContentType="username"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
                error={shown(errors.handle)}
              />
            </>
          ) : null}

          <Field
            label="Email"
            inputRef={emailRef}
            value={email}
            onChangeText={edit(setEmail)}
            placeholder="you@stanford.edu"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="next"
            onSubmitEditing={() => passwordRef.current?.focus()}
            error={shown(errors.email)}
          />
          <Field
            label="Password"
            inputRef={passwordRef}
            value={password}
            onChangeText={edit(setPassword)}
            placeholder={signingUp ? "At least 6 characters" : "Your password"}
            secureToggle
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete={signingUp ? "new-password" : "current-password"}
            textContentType={signingUp ? "newPassword" : "password"}
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
            error={shown(errors.password)}
          />

          {formError ? (
            <Text style={styles.formError} accessibilityRole="alert" accessibilityLiveRegion="assertive">
              {formError}
            </Text>
          ) : null}

          <Button
            label={signingUp ? "Create Account" : "Log In"}
            size="lg"
            onPress={() => void submit()}
            loading={busy}
            style={styles.submit}
          />

          <View style={styles.switchRow}>
            <Text style={styles.switchText}>{signingUp ? "Already have an account?" : "New to SamePage?"}</Text>
            <Pressable
              onPress={() => switchMode(signingUp ? "login" : "signup")}
              accessibilityRole="button"
              accessibilityLabel={signingUp ? "Log in instead" : "Sign up for an account"}
              hitSlop={10}
            >
              <Text style={styles.switchLink}>{signingUp ? "Log in" : "Sign up"}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  content: { paddingHorizontal: spacing.screen, paddingTop: 56, paddingBottom: spacing.xxl },
  header: { marginBottom: spacing.sm },
  tagline: { ...type.body, color: colors.grey, textAlign: "center", marginBottom: 40 },
  title: { ...type.subHeading, fontSize: 22, lineHeight: 30, marginBottom: spacing.lg },
  notice: { marginBottom: spacing.lg },
  field: { marginBottom: spacing.lg },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.black, marginBottom: 6 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 48,
  },
  inputError: { borderColor: colors.red },
  prefix: { fontFamily: fonts.regular, fontSize: 16, color: colors.grey },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.black, paddingVertical: 10 },
  fieldError: { ...type.bodySmall, color: colors.red, marginTop: 4 },
  formError: { ...type.bodySmall, color: colors.red, marginBottom: spacing.md },
  submit: { alignSelf: "stretch", marginTop: spacing.sm },
  switchRow: { flexDirection: "row", justifyContent: "center", gap: 6, marginTop: spacing.xl },
  switchText: { ...type.body, color: colors.grey },
  switchLink: { ...type.body, fontFamily: fonts.semibold, color: colors.darkGreen, textDecorationLine: "underline" },
});
