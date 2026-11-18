/**
 * Small shared controls: chips, back button, icon buttons, cards and notes.
 *
 * Accessibility: every control here has a 44pt touch target, a spoken name, a
 * role and a state, and selection is shown with a check mark as well as colour
 * so it doesn't depend on colour alone (WCAG 1.4.1, 2.5.8, 4.1.2).
 */
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import type { ComponentProps, ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { a11y, colors, fonts, radius, spacing, type } from "../theme";

type FeatherName = ComponentProps<typeof Feather>["name"];

/** Toggle chip ("In Person" / "Virtual" / "Either"). Selected = green + check mark. */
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
      accessible
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ selected, checked: selected }}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && { opacity: 0.85 }, style]}
    >
      {selected ? <Feather name="check" size={14} color={colors.white} /> : null}
      <Text style={styles.chipText}>{label}</Text>
    </Pressable>
  );
}

/** Dark green circular back arrow (top-left of sub-screens). */
export function BackButton({ onPress, label = "Go back" }: { onPress?: () => void; label?: string }) {
  const router = useRouter();
  return (
    <Pressable
      onPress={onPress ?? (() => router.back())}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={a11y.slopFor(36)}
      style={({ pressed }) => [styles.back, pressed && { opacity: 0.8 }]}
    >
      <Feather name="chevron-left" size={22} color={colors.white} />
    </Pressable>
  );
}

/** Icon-only button with a required accessibility label. */
export function IconButton({
  icon,
  label,
  hint,
  onPress,
  size = 32,
  color = colors.black,
  style,
}: {
  icon: FeatherName;
  label: string;
  hint?: string;
  onPress: () => void;
  size?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      hitSlop={a11y.slopFor(size)}
      style={({ pressed }) => [
        { minWidth: size + 8, minHeight: size + 8, alignItems: "center", justifyContent: "center" },
        pressed && { opacity: 0.6 },
        style,
      ]}
    >
      <Feather name={icon} size={size} color={color} />
    </Pressable>
  );
}

/** Outlined rounded box used for the "Reading Buddies" and request cards. */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/** Cream callout with an info icon. Read as one sentence by a screen reader. */
export function InfoNote({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.note, style]} accessible accessibilityRole="summary">
      <Feather name="info" size={18} color={colors.darkBrown} style={{ marginTop: 1 }} importantForAccessibility="no" />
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
        <Text style={styles.topTitle} accessibilityRole="header">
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
    flexDirection: "row",
    gap: 4,
    backgroundColor: colors.darkGreen,
    borderRadius: radius.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    minWidth: 96,
    minHeight: a11y.tapTarget,
    alignItems: "center",
    justifyContent: "center",
  },
  chipSelected: { backgroundColor: colors.green },
  chipText: { color: colors.white, fontFamily: fonts.regular, fontSize: 15, flexShrink: 1, textAlign: "center" },
  back: {
    width: 36,
    height: 36,
    borderRadius: 18,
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
  topRight: { minWidth: 36, alignItems: "flex-end" },
});
