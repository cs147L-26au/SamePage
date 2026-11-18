/**
 * Profile (Figma "Profile 1"–"Profile 9").
 *
 * Feedback applied: a clear "Save Changes" button appears as soon as you
 * edit anything, and confirms when saved (Severity 4).
 */
import { Feather } from "@expo/vector-icons";
import Slider from "@react-native-community/slider";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Button } from "../../components/Button";
import { Chip } from "../../components/Controls";
import { Screen } from "../../components/Screen";
import { Header } from "../../components/Text";
import { useAppData } from "../../data/AppDataContext";
import { MEET_LABELS, type MeetPreference, type Profile } from "../../data/types";
import { colors, fonts, radius, spacing, type } from "../../theme";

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
    const ok = await saveProfile(draft);
    setSaving(false);
    if (ok) setSavedAt(Date.now());
  };

  const reading = shelf.filter((b) => b.status === "reading");
  const inPerson = draft.meetPreference !== "virtual";
  const remainingPlaces = PLACE_OPTIONS.filter((p) => !draft.places.includes(p));

  return (
    <Screen contentStyle={styles.content}>
      <Header style={styles.header}>Profile</Header>

      <View style={styles.avatar} accessible={false} />
      <Text style={styles.name} accessibilityRole="header">
        {profile.name}
      </Text>
      <Text style={styles.handle}>@{profile.handle}</Text>

      <Text style={styles.label}>Currently reading:</Text>
      <View style={styles.readingBox} accessible accessibilityLabel={`Currently reading: ${reading.map((b) => b.title).join(", ") || "nothing yet"}`}>
        <Text style={styles.readingText} numberOfLines={2}>
          {reading.length ? reading.map((b) => b.title).join(", ") : "Nothing yet — pick a book on your shelf"}
        </Text>
      </View>

      <Text style={styles.label}>How I would like to meet:</Text>
      <View style={styles.chips} accessibilityRole="radiogroup">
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
              accessibilityLabel="Distance you're willing to travel, in miles"
            />
            <View style={styles.milesBox}>
              <Text style={styles.small}>{draft.radiusMiles}</Text>
            </View>
            <Text style={styles.small}>miles</Text>
          </View>

          <Text style={[styles.label, { marginTop: spacing.lg }]}>Places I'm open to:</Text>
          <View style={styles.placesBox}>
            {remainingPlaces.length ? (
              <Pressable
                onPress={() => setAddingPlace((v) => !v)}
                accessibilityRole="button"
                accessibilityLabel="Add a place"
                accessibilityState={{ expanded: addingPlace }}
                hitSlop={8}
                style={styles.addPlace}
              >
                <Feather name={addingPlace ? "x" : "plus"} size={14} color={colors.darkGreen} />
              </Pressable>
            ) : null}
            {draft.places.map((p) => (
              <Pressable
                key={p}
                onPress={() => edit({ places: draft.places.filter((x) => x !== p) })}
                accessibilityRole="button"
                accessibilityLabel={`${p}, remove`}
                style={styles.placeTag}
              >
                <Text style={styles.placeText}>{p}</Text>
                <Feather name="x" size={12} color={colors.black} />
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
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${p}`}
                  style={styles.placeOption}
                >
                  <Feather name="plus" size={12} color={colors.darkGreen} />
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
          <Text style={styles.saved} accessibilityLiveRegion="polite">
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
  avatar: { width: 160, height: 160, borderRadius: 80, backgroundColor: colors.avatar, alignSelf: "center" },
  name: { fontFamily: fonts.bold, fontSize: 26, color: colors.black, textAlign: "center", marginTop: spacing.lg },
  handle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.lightGrey, textAlign: "center", marginTop: 2 },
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
    height: 34,
    fontFamily: fonts.regular,
    fontSize: 16,
  },
  radiusRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginTop: spacing.md },
  slider: { flex: 1, height: 32 },
  milesBox: {
    borderWidth: 1,
    borderColor: colors.black,
    borderRadius: 4,
    backgroundColor: colors.pill,
    minWidth: 34,
    paddingHorizontal: 4,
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
    width: 20,
    height: 20,
    borderRadius: 10,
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
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  placeText: { fontFamily: fonts.regular, fontSize: 15, color: colors.black },
  placeHint: { fontFamily: fonts.regular, fontSize: 14, color: "rgba(255,255,255,0.75)" },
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
  footer: { marginTop: spacing.xxl, alignItems: "center", minHeight: 44 },
  saved: { ...type.body, color: colors.green },
});
