/** Time zone selector (Severity 4 feedback: let users input their time zone). */
import { Feather } from "@expo/vector-icons";
import { useMemo, useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COMMON_TIME_ZONES, deviceTimeZone, timeZoneLabel } from "../data/time";
import { a11y, colors, fonts, radius, spacing, type } from "../theme";

export function TimeZonePicker({ value, onChange }: { value: string; onChange: (tz: string) => void }) {
  const [open, setOpen] = useState(false);
  const zones = useMemo(() => {
    const device = deviceTimeZone();
    const list = [...COMMON_TIME_ZONES];
    if (!list.some((z) => z.id === device)) list.unshift({ id: device, label: device.replace(/_/g, " ") });
    if (!list.some((z) => z.id === value)) list.unshift({ id: value, label: value.replace(/_/g, " ") });
    return list;
  }, [value]);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`Time zone: ${timeZoneLabel(value)}`}
        accessibilityHint="Opens a list of time zones"
        accessible
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.field, pressed && { opacity: 0.8 }]}
      >
        <Feather name="globe" size={16} color={colors.darkGreen} importantForAccessibility="no" />
        <Text style={styles.fieldText}>
          Time zone: <Text style={{ fontFamily: fonts.semibold }}>{timeZoneLabel(value)}</Text>
        </Text>
        <Feather name="chevron-down" size={16} color={colors.darkGreen} importantForAccessibility="no" />
      </Pressable>

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)} accessibilityViewIsModal>
        <Pressable
          style={styles.backdrop}
          onPress={() => setOpen(false)}
          accessibilityRole="button"
          accessibilityLabel="Close the time zone list"
        />
        <SafeAreaView edges={["bottom"]} style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Text style={type.subHeading} accessibilityRole="header">
              Choose your time zone
            </Text>
            <Pressable
              onPress={() => setOpen(false)}
              accessible
              accessibilityRole="button"
              accessibilityLabel="Close the time zone list"
              hitSlop={a11y.slopFor(24)}
              style={styles.close}
            >
              <Feather name="x" size={24} color={colors.black} />
            </Pressable>
          </View>
          <FlatList
            data={zones}
            keyExtractor={(z) => z.id}
            renderItem={({ item }) => {
              const selected = item.id === value;
              return (
                <Pressable
                  onPress={() => {
                    onChange(item.id);
                    setOpen(false);
                  }}
                  accessible
                  accessibilityRole="radio"
                  accessibilityLabel={item.label}
                  accessibilityState={{ checked: selected, selected }}
                  style={({ pressed }) => [styles.row, pressed && { backgroundColor: "#EDEDED" }]}
                >
                  <Text style={[styles.rowText, selected && { fontFamily: fonts.semibold }]}>{item.label}</Text>
                  {selected ? <Feather name="check" size={18} color={colors.darkGreen} importantForAccessibility="no" /> : null}
                </Pressable>
              );
            }}
          />
        </SafeAreaView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: colors.darkGreen,
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: a11y.tapTarget,
  },
  close: { minWidth: a11y.tapTarget, minHeight: a11y.tapTarget, alignItems: "flex-end", justifyContent: "center" },
  fieldText: { fontFamily: fonts.regular, fontSize: 14, color: colors.black },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.3)" },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: "70%",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.xl,
    paddingBottom: spacing.md,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.xl,
    paddingVertical: 14,
    minHeight: a11y.tapTarget,
  },
  rowText: { fontFamily: fonts.regular, fontSize: 16, color: colors.black, flexShrink: 1 },
});
