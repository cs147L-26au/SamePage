/**
 * Profile picture.
 *
 * Shows the reader's photo, or their initials on the grey circle from the
 * Figma "Profile" frames until they add one. When `onPress` is given the whole
 * circle is one large button, so the touch target is far bigger than the small
 * camera badge drawn in its corner (the badge is decoration only).
 */
import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, fonts, radius } from "../theme";

/** "Katie H." -> "KH", "ada" -> "A". */
export function initialsOf(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .filter((c) => /\p{L}/u.test(c));
  return letters.slice(0, 2).join("").toUpperCase();
}

export function Avatar({
  uri,
  name,
  size = 160,
  onPress,
  hint,
}: {
  uri: string | null;
  name: string;
  size?: number;
  /** Omit to render a plain, non-interactive picture. */
  onPress?: () => void;
  hint?: string;
}) {
  const initials = initialsOf(name);
  const circle = { width: size, height: size, borderRadius: size / 2 };

  const picture = (
    <View style={[circle, styles.circle]}>
      {uri ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          // The surrounding button already names this for screen readers.
          accessible={false}
        />
      ) : (
        <Text style={[styles.initials, { fontSize: Math.round(size * 0.34) }]} allowFontScaling={false}>
          {initials}
        </Text>
      )}
    </View>
  );

  if (!onPress) {
    return (
      <View
        style={styles.wrap}
        accessible
        accessibilityRole="image"
        accessibilityLabel={uri ? `Profile picture of ${name}` : `${name}, no profile picture yet`}
      >
        {picture}
      </View>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      accessible
      accessibilityRole="button"
      accessibilityLabel={uri ? `Profile picture of ${name}. Change it` : "Add a profile picture"}
      accessibilityHint={hint ?? "Opens options to take a photo or choose one from your library"}
      style={({ pressed }) => [styles.wrap, pressed && { opacity: 0.85 }]}
    >
      {picture}
      <View style={styles.badge} importantForAccessibility="no-hide-descendants">
        <Feather name="camera" size={20} color={colors.white} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { alignSelf: "center" },
  circle: {
    backgroundColor: colors.avatar,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  // colors.darkGreen on colors.avatar is 7.1:1.
  initials: { fontFamily: fonts.bold, color: colors.darkGreen, letterSpacing: 1 },
  badge: {
    position: "absolute",
    right: 0,
    bottom: 4,
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.darkGreen,
    borderWidth: 3,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
});
