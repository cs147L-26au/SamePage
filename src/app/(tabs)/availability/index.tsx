/**
 * Weekly availability (Figma "Monday"–"Sun" frames).
 *
 * Feedback applied:
 * - Week table updates the moment you tap a time block (Severity 3)
 * - Bigger time labels (Severity 3)
 * - Note explaining availability must be updated weekly (Severity 3)
 * - Choose 30-minute or 1-hour blocks, and set your time zone (Severity 4)
 * - Confirm takes you to a page that reads back what was saved, with a way
 *   straight back to Home (./confirmed.tsx)
 * - Opened from the Request a Buddy form (?returnTo=request), Confirm saves and
 *   goes straight back to the form instead (peer feedback)
 */
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "../../../components/Button";
import { BackButton, InfoNote } from "../../../components/Controls";
import { Screen } from "../../../components/Screen";
import { Header } from "../../../components/Text";
import { TimeZonePicker } from "../../../components/TimeZonePicker";
import { WeekStrip } from "../../../components/WeekStrip";
import { useAppData } from "../../../data/AppDataContext";
import { blankAvailability } from "../../../data/repository";
import {
  DAYS,
  formatClock,
  slotA11yLabel,
  todayIndex,
  totalFreeMinutes,
} from "../../../data/time";
import type { Availability, DayIndex } from "../../../data/types";
import { announce } from "../../../lib/a11y";
import { a11y, colors, fonts, radius, spacing, type } from "../../../theme";

/** The three columns of blocks: 7–11:30 AM, 12–4:30 PM, 5–9:30 PM (slot indices). */
const COLUMNS = [
  { label: "AM", start: 0 },
  { label: "PM", start: 10 },
  { label: "", start: 20 },
];

export default function AvailabilityScreen() {
  const router = useRouter();
  // Set when the Request a Buddy form opened this screen (see buddies/availability.tsx).
  const { returnTo } = useLocalSearchParams<{ returnTo?: string }>();
  const fromRequest = returnTo === "request";
  const { availability, saveAvailability } = useAppData();
  const saved = availability ?? blankAvailability();
  const [draft, setDraft] = useState<Availability>(saved);
  const [day, setDay] = useState<DayIndex>(todayIndex());
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(saved),
    [draft, saved],
  );

  // If data reloads while nothing is being edited, show the fresh copy.
  useEffect(() => {
    if (!dirty) setDraft(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availability]);

  const daySlots = new Set(draft.slots[day]);
  const step = draft.blockMinutes === 60 ? 2 : 1;

  const toggle = (slot: number) => {
    const covered = Array.from({ length: step }, (_, i) => slot + i);
    const isOn = covered.every((s) => daySlots.has(s));
    const next = new Set(daySlots);
    covered.forEach((s) => (isOn ? next.delete(s) : next.add(s)));
    setDraft({
      ...draft,
      slots: { ...draft.slots, [day]: [...next].sort((a, b) => a - b) },
    });
    setJustSaved(false);
    void Haptics.selectionAsync().catch(() => {});
  };

  const confirm = async () => {
    setSaving(true);
    const ok = await saveAvailability(draft);
    setSaving(false);
    if (!ok) return;
    setJustSaved(true);
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success,
    ).catch(() => {});
    if (fromRequest) {
      // Back to the request form, which now shows the updated summary.
      announce("Availability saved");
      router.back();
      return;
    }
    // Read the saved times back and offer a way home.
    router.push("/availability/confirmed");
  };

  const hours = Math.round((totalFreeMinutes(draft) / 60) * 10) / 10;

  return (
    <Screen
      contentStyle={styles.content}
      top={
        fromRequest ? (
          <View style={styles.topBar}>
            <BackButton label="Go back to your request" />
          </View>
        ) : undefined
      }
    >
      <Header style={styles.header}>Your Availability</Header>

      <InfoNote style={styles.note}>
        Your availability resets every Monday. Update it each week so reading
        buddies can find times that work for you.
      </InfoNote>

      <TimeZonePicker
        value={draft.timeZone}
        onChange={(tz) => {
          setDraft({ ...draft, timeZone: tz });
          setJustSaved(false);
        }}
      />

      <View style={styles.week}>
        <WeekStrip slots={draft.slots} selectedDay={day} onSelectDay={setDay} />
        <Text style={styles.total} accessibilityLiveRegion="polite">
          {hours > 0
            ? `${hours} hour${hours === 1 ? "" : "s"} free this week`
            : "No free time selected yet"}
        </Text>
      </View>

      <View style={styles.blockHeader}>
        <Text style={styles.blockTitle} accessibilityRole="header">
          {DAYS[day].long}: select{" "}
          {draft.blockMinutes === 60 ? "1 hour" : "30 minute"} blocks
        </Text>
        <View
          style={styles.segment}
          accessibilityRole="radiogroup"
          accessibilityLabel="Block length"
        >
          {([30, 60] as const).map((m) => {
            const selected = draft.blockMinutes === m;
            return (
              <Pressable
                key={m}
                onPress={() => {
                  setDraft({ ...draft, blockMinutes: m });
                  announce(
                    m === 30 ? "Using 30 minute blocks" : "Using 1 hour blocks",
                  );
                }}
                accessible
                accessibilityRole="radio"
                accessibilityState={{ checked: selected, selected }}
                accessibilityLabel={
                  m === 30 ? "30 minute blocks" : "1 hour blocks"
                }
                style={[styles.segmentItem, selected && styles.segmentOn]}
              >
                {selected ? (
                  <Feather
                    name="check"
                    size={13}
                    color={colors.white}
                    importantForAccessibility="no"
                  />
                ) : null}
                <Text
                  style={[
                    styles.segmentText,
                    selected && { color: colors.white },
                  ]}
                >
                  {m === 30 ? "30 min" : "1 hr"}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.columns}>
        {COLUMNS.map((col) => (
          <View key={col.start} style={styles.column}>
            <Text style={styles.colLabel}>{col.label}</Text>
            {Array.from(
              { length: 10 / step },
              (_, i) => col.start + i * step,
            ).map((slot) => {
              const on = Array.from({ length: step }, (_, k) => slot + k).every(
                (s) => daySlots.has(s),
              );
              return (
                <Pressable
                  key={slot}
                  onPress={() => toggle(slot)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${DAYS[day].long} ${slotA11yLabel(slot, draft.blockMinutes)}`}
                  accessibilityHint={
                    on
                      ? "Marks you as busy at this time"
                      : "Marks you as free at this time"
                  }
                  accessible
                  style={({ pressed }) => [
                    styles.block,
                    on && styles.blockOn,
                    pressed && { opacity: 0.8 },
                  ]}
                >
                  {on ? (
                    <Feather
                      name="check"
                      size={14}
                      color={colors.white}
                      importantForAccessibility="no"
                    />
                  ) : null}
                  <Text
                    style={[styles.blockText, on && { color: colors.white }]}
                  >
                    {formatClock((7 + slot / 2) * 60)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.footer}>
        <Button
          label={justSaved && !dirty ? "Saved" : "Confirm"}
          icon={justSaved && !dirty ? "check" : undefined}
          size="lg"
          onPress={() => void confirm()}
          accessibilityHint={
            fromRequest
              ? "Saves your free time and returns to your request"
              : undefined
          }
          loading={saving}
          disabled={
            !dirty && !(availability === null && totalFreeMinutes(draft) > 0)
          }
          style={{ alignSelf: "center", minWidth: 140 }}
        />
        {justSaved && !dirty ? (
          <Text
            style={styles.savedText}
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
          >
            Your availability for this week is saved.
          </Text>
        ) : null}
        {justSaved && !dirty && !fromRequest ? (
          <Button
            label="Go to Home"
            icon="home"
            variant="outline"
            onPress={() => {
              if (router.canDismiss()) router.dismissAll();
              router.navigate("/");
            }}
            accessibilityHint="Leaves your availability saved and opens the home screen"
            style={{ alignSelf: "center" }}
          />
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { paddingHorizontal: spacing.screen, paddingTop: spacing.md },
  header: { marginBottom: spacing.sm },
  content: { paddingTop: spacing.xl, gap: spacing.lg },
  title: {
    ...type.subHeading,
    textAlign: "center",
    paddingHorizontal: spacing.xl,
  },
  note: { marginTop: 0 },
  week: { gap: spacing.sm },
  total: { ...type.caption, textAlign: "right" },
  blockHeader: { gap: spacing.sm, marginTop: spacing.sm },
  blockTitle: { ...type.subHeading, fontSize: 17 },
  segment: {
    flexDirection: "row",
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: colors.darkGreen,
    borderRadius: radius.md,
    overflow: "hidden",
  },
  segmentItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: a11y.tapTarget,
  },
  segmentOn: { backgroundColor: colors.darkGreen },
  segmentText: {
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.darkGreen,
  },
  columns: { flexDirection: "row", gap: spacing.lg },
  column: { flex: 1, gap: 8 },
  colLabel: {
    fontFamily: fonts.bold,
    fontSize: 16,
    color: colors.black,
    height: 22,
    textAlign: "center",
  },
  block: {
    flexDirection: "row",
    gap: 3,
    backgroundColor: colors.pill,
    borderRadius: radius.md,
    // 44pt so the blocks are comfortable to hit (WCAG 2.5.8) and the labels
    // still fit when the system font is scaled up.
    minHeight: a11y.tapTarget,
    paddingVertical: 4,
    paddingHorizontal: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  blockOn: { backgroundColor: colors.darkGreen },
  blockText: { fontFamily: fonts.regular, fontSize: 16, color: colors.black },
  // colors.black on colors.pill is 11.4:1; white on colors.darkGreen is 11.8:1.
  footer: { alignItems: "center", gap: spacing.md, marginTop: spacing.sm },
  savedText: { ...type.bodySmall, color: colors.green, textAlign: "center" },
});
