/**
 * Buttons from the design system's "Buttons" frame.
 * - primary: dark green, white text (most buttons)
 * - dark: near-black (the "Add to To Be Read" buttons on search results)
 * - outline: white with dark green border (secondary actions)
 *
 * Accessibility:
 * - Every size reaches a 44pt touch target: the small sizes keep their compact
 *   look but get `hitSlop` so the touchable area is still 44pt tall (WCAG 2.5.8).
 * - Heights are minimums, and labels wrap rather than truncate, so the button
 *   still shows its full text at 200% font size (WCAG 1.4.4).
 */
import { Feather } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { a11y, colors, fonts, radius } from "../theme";

type Variant = "primary" | "dark" | "outline" | "danger";
type Size = "sm" | "md" | "lg";

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  disabled?: boolean;
  loading?: boolean;
  icon?: ComponentProps<typeof Feather>["name"];
  iconPosition?: "start" | "end";
  /** Spoken instead of `label` when the visible text alone isn't clear enough. */
  accessibilityLabel?: string;
  accessibilityHint?: string;
  /** For buttons that turn something on and off (e.g. "Added to To Be Read"). */
  selected?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({
  label,
  onPress,
  variant = "primary",
  size = "md",
  disabled = false,
  loading = false,
  icon,
  iconPosition = "start",
  accessibilityLabel,
  accessibilityHint,
  selected,
  style,
}: Props) {
  const fg = variant === "outline" ? colors.darkGreen : variant === "danger" ? colors.red : colors.white;
  const iconEl = icon ? <Feather name={icon} size={sizes[size].font} color={fg} /> : null;
  const slop = a11y.slopFor(sizes[size].height);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading, selected }}
      hitSlop={{ top: slop, bottom: slop, left: 4, right: 4 }}
      style={({ pressed }) => [
        styles.base,
        variantStyles[variant],
        { minHeight: sizes[size].height, paddingHorizontal: sizes[size].padX, paddingVertical: 4 },
        pressed && styles.pressed,
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          {iconPosition === "start" && iconEl}
          <Text style={[styles.label, { color: fg, fontSize: sizes[size].font }]}>{label}</Text>
          {iconPosition === "end" && iconEl}
        </View>
      )}
    </Pressable>
  );
}

/**
 * Visible heights. `sm` stays compact to match the mockups but is given
 * hitSlop above, so its real touch target is 44pt.
 */
const sizes: Record<Size, { height: number; padX: number; font: number }> = {
  sm: { height: 32, padX: 12, font: 14 },
  md: { height: 44, padX: 20, font: 16 },
  lg: { height: 48, padX: 24, font: 18 },
};

const variantStyles: Record<Variant, ViewStyle> = {
  primary: { backgroundColor: colors.darkGreen },
  dark: { backgroundColor: colors.searchButton },
  outline: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.darkGreen },
  danger: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.red },
};

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, alignItems: "center", justifyContent: "center", alignSelf: "flex-start" },
  row: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  label: { fontFamily: fonts.regular, flexShrink: 1, textAlign: "center" },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.5 },
});
