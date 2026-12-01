/**
 * Profile (Figma "Profile 1"–"Profile 9").
 *
 * Feedback applied: a clear "Save Changes" button appears as soon as you
 * edit anything, and confirms when saved (Severity 4).
 *
 * The profile picture can be taken with the camera or chosen from the photo
 * library, and removed again. Like every other field here it only sticks once
 * "Save Changes" is pressed; see src/lib/avatar.ts for where the file is kept.
 */
import { Feather } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Avatar } from "../../components/Avatar";
import { Button } from "../../components/Button";
import { Screen } from "../../components/Screen";
import { Header } from "../../components/Text";
import { useAppData } from "../../data/AppDataContext";
import { useAuth } from "../../data/AuthContext";
import type { Profile } from "../../data/types";
import { announce } from "../../lib/a11y";
import { choosePhoto, discardAvatar, takePhoto, type PickResult } from "../../lib/avatar";
import { a11y, colors, fonts, radius, spacing, type } from "../../theme";

const PLACE_OPTIONS = ["Cafes", "Libraries", "Parks", "Bookstores", "Campus"];

export default function ProfileScreen() {
  const { profile, shelf, saveProfile } = useAppData();
  const { email, logOut } = useAuth();
  const [draft, setDraft] = useState<Profile>(profile);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [addingPlace, setAddingPlace] = useState(false);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(profile), [draft, profile]);
  // When the saved profile changes somewhere else (e.g. Where edited on a buddy
  // request), show the new value, unless you have unsaved edits of your own here.
  const lastSynced = useRef(profile);
  useEffect(() => {
    const untouched = JSON.stringify(draft) === JSON.stringify(lastSynced.current);
    lastSynced.current = profile;
    if (untouched) setDraft(profile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  const edit = (patch: Partial<Profile>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setSavedAt(null);
  };

  const save = async () => {
    setSaving(true);
    const previousPhoto = profile.avatarUri;
    const ok = await saveProfile(draft);
    setSaving(false);
    if (!ok) return;
    // The old picture is no longer referenced by anything, so free the space.
    if (previousPhoto && previousPhoto !== draft.avatarUri) discardAvatar(previousPhoto);
    setSavedAt(Date.now());
    announce("Changes saved");
  };

  /** Put a newly picked photo in the draft, throwing away one we picked but never saved. */
  const applyPhoto = (result: PickResult) => {
    if (result.kind === "cancelled") return;
    if (result.kind === "denied") {
      Alert.alert(
        result.source === "camera" ? "Camera access is off" : "Photo access is off",
        `SamePage needs permission to ${
          result.source === "camera" ? "use the camera" : "open your photos"
        } to set your profile picture. You can turn it on in your device's Settings.`,
      );
      return;
    }
    if (result.kind === "error") {
      Alert.alert("Couldn't use that photo", result.message);
      return;
    }
    if (draft.avatarUri && draft.avatarUri !== profile.avatarUri) discardAvatar(draft.avatarUri);
    edit({ avatarUri: result.uri });
    announce("Profile picture updated. Save changes to keep it.");
  };

  const removePhoto = () => {
    if (draft.avatarUri && draft.avatarUri !== profile.avatarUri) discardAvatar(draft.avatarUri);
    edit({ avatarUri: null });
    announce("Profile picture removed. Save changes to keep it.");
  };

  /** Camera / library / remove menu behind the profile picture. */
  const editPhoto = () => {
    const buttons: Parameters<typeof Alert.alert>[2] = [
      { text: "Take Photo", onPress: () => void takePhoto().then(applyPhoto) },
      { text: "Choose from Library", onPress: () => void choosePhoto().then(applyPhoto) },
    ];
    if (draft.avatarUri) buttons.push({ text: "Remove Photo", style: "destructive", onPress: removePhoto });
    buttons.push({ text: "Cancel", style: "cancel" });
    Alert.alert("Profile picture", draft.avatarUri ? "Change or remove your picture." : "Add a picture to your profile.", buttons);
  };

  const reading = shelf.filter((b) => b.status === "reading");
  const remainingPlaces = PLACE_OPTIONS.filter((p) => !draft.places.includes(p));

  return (
    <Screen contentStyle={styles.content}>
      <Header style={styles.header}>Profile</Header>

      <Avatar uri={draft.avatarUri} name={profile.name || "You"} onPress={editPhoto} />
      <Button
        label={draft.avatarUri ? "Change Photo" : "Add Photo"}
        icon="camera"
        variant="outline"
        size="sm"
        onPress={editPhoto}
        accessibilityHint="Opens options to take a photo or choose one from your library"
        style={styles.photoButton}
      />

      <Text style={styles.name} accessibilityRole="header">
        {profile.name}
      </Text>
      <Text style={styles.handle} accessibilityLabel={`Username, ${profile.handle}`}>
        @{profile.handle}
      </Text>

      <Text style={styles.label}>Currently reading:</Text>
      <View style={styles.readingBox} accessible accessibilityLabel={`Currently reading: ${reading.map((b) => b.title).join(", ") || "nothing yet"}`}>
        <Text style={styles.readingText} numberOfLines={2}>
          {reading.length ? reading.map((b) => b.title).join(", ") : "Nothing yet — pick a book on your shelf"}
        </Text>
      </View>

      {/* Peer feedback: "How I would like to meet" was removed from Profile; readers
          pick In Person / Virtual / Either on each buddy request instead. */}
          <Text style={[styles.label, { marginTop: spacing.xl }]}>Where:</Text>
          <TextInput
            value={draft.neighborhood}
            onChangeText={(neighborhood) => edit({ neighborhood })}
            placeholder="Type a neighborhood or city"
            placeholderTextColor={colors.onPill}
            style={styles.whereInput}
            accessibilityLabel="Where you'd like to meet: neighborhood or city"
            accessibilityHint="Also fills in the location on your buddy requests"
            returnKeyType="done"
          />

          <View style={styles.radiusRow}>
            <Text style={styles.small}>within</Text>
            <Slider
              style={styles.slider}
              minimumValue={1}
              maximumValue={25}
              step={1}
              value={draft.radiusMiles}
              onValueChange={(radiusMiles) => edit({ radiusMiles })}
              minimumTrackTintColor={colors.darkGreen}
              maximumTrackTintColor={colors.black}
              thumbTintColor={colors.grey}
              accessibilityLabel="Distance you're willing to travel"
              accessibilityHint="Swipe up or down to change the number of miles"
              accessibilityValue={{
                min: 1,
                max: 25,
                now: draft.radiusMiles,
                text: `${draft.radiusMiles} mile${draft.radiusMiles === 1 ? "" : "s"}`,
              }}
            />
            <View style={styles.milesBox}>
              <Text style={styles.small}>{draft.radiusMiles}</Text>
            </View>
            <Text style={styles.small}>miles</Text>
          </View>

          <Text style={[styles.label, { marginTop: spacing.lg }]}>Places I'm open to:</Text>
          <View style={styles.placesBox} accessibilityLabel="Places I'm open to">
            {remainingPlaces.length ? (
              <Pressable
                onPress={() => setAddingPlace((v) => !v)}
                accessibilityRole="button"
                accessible
                accessibilityLabel={addingPlace ? "Close the list of places" : "Add a place"}
                accessibilityState={{ expanded: addingPlace }}
                hitSlop={a11y.slopFor(28)}
                style={styles.addPlace}
              >
                <Feather name={addingPlace ? "x" : "plus"} size={18} color={colors.darkGreen} />
              </Pressable>
            ) : null}
            {draft.places.map((p) => (
              <Pressable
                key={p}
                onPress={() => {
                  edit({ places: draft.places.filter((x) => x !== p) });
                  announce(`${p} removed`);
                }}
                accessible
                accessibilityRole="button"
                accessibilityLabel={`Remove ${p}`}
                hitSlop={a11y.slopFor(30)}
                style={styles.placeTag}
              >
                <Text style={styles.placeText}>{p}</Text>
                <Feather name="x" size={14} color={colors.black} importantForAccessibility="no" />
              </Pressable>
            ))}
            {!draft.places.length && !addingPlace ? <Text style={styles.placeHint}>Tap + to add places</Text> : null}
          </View>
          {addingPlace ? (
            <View style={styles.placeOptions}>
              {remainingPlaces.map((p) => (
                <Pressable
                  key={p}
                  onPress={() => {
                    edit({ places: [...draft.places, p] });
                    setAddingPlace(false);
                    announce(`${p} added`);
                  }}
                  accessible
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${p}`}
                  style={styles.placeOption}
                >
                  <Feather name="plus" size={14} color={colors.darkGreen} importantForAccessibility="no" />
                  <Text style={[styles.placeText, { color: colors.darkGreen }]}>{p}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

      <View style={styles.footer}>
        {dirty ? (
          <Button label="Save Changes" size="lg" onPress={() => void save()} loading={saving} style={{ alignSelf: "center" }} />
        ) : savedAt ? (
          <Text style={styles.saved} accessibilityLiveRegion="polite" accessibilityRole="alert">
            <Feather name="check" size={14} color={colors.green} /> Changes saved
          </Text>
        ) : null}
      </View>

      {/* Signed-in account (only when the app is connected to Supabase). */}
      {email ? (
        <View style={styles.account}>
          <Text style={styles.accountText}>Signed in as {email}</Text>
          <Button
            label="Log Out"
            variant="outline"
            icon="log-out"
            onPress={() =>
              Alert.alert("Log out of SamePage?", "You can log back in with your email and password.", [
                { text: "Cancel", style: "cancel" },
                { text: "Log Out", style: "destructive", onPress: () => void logOut() },
              ])
            }
            style={{ alignSelf: "center" }}
          />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.sm },
  header: { marginBottom: spacing.sm },
  photoButton: { alignSelf: "center", marginTop: spacing.md },
  name: { fontFamily: fonts.bold, fontSize: 26, color: colors.black, textAlign: "center", marginTop: spacing.lg },
  handle: { fontFamily: fonts.semibold, fontSize: 15, color: colors.lightGrey, textAlign: "center", marginTop: 2 },
  label: { ...type.body, marginTop: spacing.lg, marginBottom: spacing.sm },
  readingBox: {
    alignSelf: "center",
    minWidth: 200,
    maxWidth: "100%",
    minHeight: 40,
    backgroundColor: colors.sage,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.black,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    justifyContent: "center",
  },
  readingText: { fontFamily: fonts.medium, fontSize: 14, color: colors.black, textAlign: "center" },
  // Gray, like a text field, so it's clear you can type in it (peer feedback).
  whereInput: {
    backgroundColor: colors.pill,
    color: colors.black,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    minHeight: a11y.tapTarget,
    fontFamily: fonts.regular,
    fontSize: 16,
  },
  radiusRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.md },
  slider: { flex: 1, height: a11y.tapTarget },
  milesBox: {
    borderWidth: 1,
    borderColor: colors.black,
    borderRadius: 4,
    backgroundColor: colors.pill,
    minWidth: 38,
    paddingHorizontal: 4,
    paddingVertical: 2,
    alignItems: "center",
  },
  small: { fontFamily: fonts.regular, fontSize: 16, color: colors.black },
  placesBox: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.darkGreen,
    borderRadius: radius.sm,
    padding: 6,
    minHeight: 34,
  },
  addPlace: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  placeTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.pill,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 30,
  },
  placeText: { fontFamily: fonts.regular, fontSize: 15, color: colors.black },
  // 0.75 white over the dark green is 7.3:1.
  placeHint: { fontFamily: fonts.regular, fontSize: 14, color: "rgba(255,255,255,0.78)" },
  placeOptions: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.sm },
  placeOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: colors.darkGreen,
    borderRadius: radius.sm,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  footer: { marginTop: spacing.xxl, alignItems: "center", minHeight: a11y.tapTarget },
  account: {
    marginTop: spacing.xxl,
    paddingTop: spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
    alignItems: "center",
    gap: spacing.md,
  },
  accountText: { ...type.bodySmall, color: colors.grey },
  saved: { ...type.body, color: colors.green },
});
