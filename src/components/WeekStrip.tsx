/**
 * Mon–Sun table from the "Select Your Free Time" mockups.
 *
 * Severity 3 feedback: each column now shows the blocks you've picked for
 * that day as soon as you tap them, so the week view updates immediately.
 *
 * Accessibility: the strip is a tab list. Each column announces its day and
 * the times picked for it, the selected column is shown in bold as well as
 * with a background colour, and every column is a full-height touch target.
 */
import { Pressable, StyleSheet, Text, View } from "react-native";
import { DAYS, SLOT_COUNT, slotRuns, formatRun } from "../data/time";
import type { DayIndex } from "../data/types";
import { a11y, colors, fonts } from "../theme";

const SLOT_H = 3;

export function WeekStrip({
  slots,
  selectedDay,
  onSelectDay,
}: {
  slots: Record<DayIndex, number[]>;
  selectedDay: DayIndex;
  onSelectDay: (d: DayIndex) => void;
}) {
  return (
    <View style={styles.table} accessibilityRole="tablist">
      {DAYS.map((d, i) => {
        const daySlots = new Set(slots[d.index] ?? []);
        const selected = d.index === selectedDay;
        const ranges = slotRuns([...daySlots]).map(formatRun);
        return (
          <Pressable
            key={d.index}
            onPress={() => onSelectDay(d.index)}
            accessible
            accessibilityRole="tab"
            accessibilityHint="Shows this day's time blocks below"
            accessibilityState={{ selected }}
            accessibilityLabel={`${d.long}${ranges.length ? `, free ${ranges.join(", ")}` : ", no free time yet"}`}
            style={[styles.col, i > 0 && styles.colBorder, selected && styles.colSelected]}
          >
            <Text style={[styles.dayLabel, selected && { fontFamily: fonts.semibold }]}>{d.short}</Text>
            <View style={styles.timeline}>
              {Array.from({ length: SLOT_COUNT }, (_, s) => (
                <View key={s} style={[styles.slot, daySlots.has(s) && styles.slotOn]} />
              ))}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  table: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: colors.black,
    backgroundColor: colors.white,
  },
  col: { flex: 1, alignItems: "stretch", paddingBottom: 6, minHeight: a11y.tapTarget },
  colBorder: { borderLeftWidth: 1, borderLeftColor: colors.black },
  colSelected: { backgroundColor: colors.pill },
  dayLabel: { fontFamily: fonts.regular, fontSize: 15, color: colors.black, textAlign: "center", paddingVertical: 6 },
  timeline: { marginHorizontal: 5 },
  slot: { height: SLOT_H },
  slotOn: { backgroundColor: colors.darkGreen },
});
