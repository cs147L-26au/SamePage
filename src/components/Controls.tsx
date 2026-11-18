/** Small shared controls: chips, back button, icon buttons, cards and notes. */
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import type { ComponentProps, ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, fonts, radius, spacing, type } from "../theme";

type FeatherName = ComponentProps<typeof Feather>["name"];

/** Toggle chip ("In Person" / "Virtual" / "Either"). Selected = green, else dark green. */
export function Chip({
  label,
  selected,
  onPress,
  style,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, checked: selected }}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && { opacity: 0.85 }, style]}
    >
      <Text style={styles.chipText}>{label}</Text>
    </Pressable>
  );
}

/** Dark green circular back arrow (top-left of sub-screens). */
export function BackButton({ onPress }: { onPress?: () => void }) {
  const router = useRouter();
  return (
    <Pressable
      onPress={onPress ?? (() => router.back())}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      hitSlop={10}
      style={({ pressed }) => [styles.back, pressed && { opacity: 0.8 }]}
    >
      <Feather name="chevron-left" size={20} color={colors.white} />
    </Pressable>
  );
}

/** Icon-only button with a required accessibility label. */
export function IconButton({
  icon,
  label,
  onPress,
  size = 32,
  color = colors.black,
  style,
}: {
  icon: FeatherName;
  label: string;
  onPress: () => void;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [{ padding: 2 }, pressed && { opacity: 0.6 }, style]}
    >
      <Feather name={icon} size={size} color={color} />
    </Pressable>
  );
}

/** Outlined rounded box used for the "Reading Buddies" and request cards. */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Cream callout with an info icon. */
export function InfoNote({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.note, style]} accessibilityRole="text">
      <Feather name="info" size={18} color={colors.darkBrown} style={{ marginTop: 1 }} />
      <Text style={styles.noteText}>{children}</Text>
    </View>
  );
}

/** Row with the back button on the left and an optional title / right element. */
export function TopBar({ title, right }: { title?: string; right?: ReactNode }) {
  return (
    <View style={styles.topBar}>
      <BackButton />
      {title ? (
        <Text style={styles.topTitle} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
      ) : (
        <View style={{ flex: 1 }} />
      )}
      <View style={styles.topRight}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    backgroundColor: colors.darkGreen,
    borderRadius: radius.md,
    paddingVertical: 6,
    paddingHorizontal: 12,
    minWidth: 96,
    alignItems: "center",
  },
  chipSelected: { backgroundColor: colors.green },
  chipText: { color: colors.white, fontFamily: fonts.regular, fontSize: 15 },
  back: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.darkGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.lg,
    backgroundColor: colors.white,
  },
  note: {
    flexDirection: "row",
    gap: spacing.sm,
    backgroundColor: colors.cream,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  noteText: { ...type.bodySmall, color: colors.darkBrown, flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    gap: spacing.md,
  },
  topTitle: { ...type.subHeading, flex: 1, textAlign: "center", fontSize: 20 },
  topRight: { minWidth: 32, alignItems: "flex-end" },
});
