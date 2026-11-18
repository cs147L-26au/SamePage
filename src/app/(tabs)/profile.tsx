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
import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Avatar } from "../../components/Avatar";
import { Button } from "../../components/Button";
import { Chip } from "../../components/Controls";
import { Screen } from "../../components/Screen";
import { Header } from "../../components/Text";
import { useAppData } from "../../data/AppDataContext";
import { MEET_LABELS, type MeetPreference, type Profile } from "../../data/types";
import { announce } from "../../lib/a11y";
import { choosePhoto, discardAvatar, takePhoto, type PickResult } from "../../lib/avatar";
import { a11y, colors, fonts, radius, spacing, type } from "../../theme";

const PLACE_OPTIONS = ["Cafes", "Libraries", "Parks", "Bookstores", "Campus"];

export default function ProfileScreen() {
  const { profile, shelf, saveProfile } = useAppData();
  const [draft, setDraft] = useState<Profile>(profile);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [addingPlace, setAddingPlace] = useState(false);

  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(profile), [draft, profile]);
  useEffect(() => {
    if (!dirty) setDraft(profile);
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
  const inPerson = draft.meetPreference !== "virtual";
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

      <Text style={styles.label}>How I would like to meet:</Text>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="How I would like to meet">
        {(Object.keys(MEET_LABELS) as MeetPreference[]).map((m) => (
          <Chip key={m} label={MEET_LABELS[m]} selected={draft.meetPreference === m} onPress={() => edit({ meetPreference: m })} style={styles.chip} />
        ))}
      </View>

      {inPerson ? (
        <>
          <Text style={[styles.label, { marginTop: spacing.xl }]}>Where:</Text>
          <TextInput
            value={draft.neighborhood}
            onChangeText={(neighborhood) => edit({ neighborhood })}
            placeholder="Neighborhood"
            placeholderTextColor="rgba(255,255,255,0.7)"
            style={styles.whereInput}
            accessibilityLabel="Neighborhood where you'd like to meet"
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
        </>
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
  chips: { flexDirection: "row", gap: spacing.sm },
  chip: { flex: 1, minWidth: 0 },
  whereInput: {
    backgroundColor: colors.darkGreen,
    color: colors.white,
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
  saved: { ...type.body, color: colors.green },
});
