/**
 * Buttons from the design system's "Buttons" frame.
 * - primary: dark green, white text (most buttons)
 * - dark: near-black (the "Add to To Be Read" buttons on search results)
 * - outline: white with dark green border (secondary actions)
 */
import { Feather } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, fonts, radius } from "../theme";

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
  accessibilityHint?: string;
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
  accessibilityHint,
  style,
}: Props) {
  const fg = variant === "outline" ? colors.darkGreen : variant === "danger" ? colors.red : colors.white;
  const iconEl = icon ? <Feather name={icon} size={sizes[size].font} color={fg} /> : null;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      hitSlop={size === "sm" ? 8 : 0}
      style={({ pressed }) => [
        styles.base,
        variantStyles[variant],
        { minHeight: sizes[size].height, paddingHorizontal: sizes[size].padX },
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
          <Text style={[styles.label, { color: fg, fontSize: sizes[size].font }]} numberOfLines={1}>
            {label}
          </Text>
          {iconPosition === "end" && iconEl}
        </View>
      )}
    </Pressable>
  );
}

const sizes: Record<Size, { height: number; padX: number; font: number }> = {
  sm: { height: 26, padX: 10, font: 13 },
  md: { height: 40, padX: 20, font: 16 },
  lg: { height: 44, padX: 24, font: 18 },
};

const variantStyles: Record<Variant, ViewStyle> = {
  primary: { backgroundColor: colors.darkGreen },
  dark: { backgroundColor: colors.searchButton },
  outline: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.darkGreen },
  danger: { backgroundColor: colors.white, borderWidth: 1.5, borderColor: colors.red },
};

const styles = StyleSheet.create({
  base: { borderRadius: radius.md, alignItems: "center", justifyContent: "center", alignSelf: "flex-start" },
  row: { flexDirection: "row", alignItems: "center", gap: 6 },
  label: { fontFamily: fonts.regular },
  pressed: { opacity: 0.8 },
  disabled: { opacity: 0.45 },
});
