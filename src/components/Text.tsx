/** Text styles from the design system's Typography frame. */
import type { ReactNode } from "react";
import { StyleSheet, Text, useWindowDimensions, type StyleProp, type TextStyle } from "react-native";
import { colors, spacing, type } from "../theme";

type Props = { children: ReactNode; style?: StyleProp<TextStyle> };

/** Average glyph width of the display font as a fraction of font size (measured). */
const DISPLAY_CHAR_WIDTH = 0.37;

/** Big display header ("SamePage", "Your Shelf", "Profile"). Shrinks to fit narrow phones. */
export function Header({ children, style }: Props) {
  const { width } = useWindowDimensions();
  // Keep long headers ("Buddy on the way!") on one line on every screen size.
  const available = Math.min(width, 520) - spacing.screen * 2;
  const chars = typeof children === "string" ? children.length : 10;
  const fontSize = Math.min(type.header.fontSize, Math.floor(available / (chars * DISPLAY_CHAR_WIDTH)));
  return (
    <Text
      accessibilityRole="header"
      style={[type.header, styles.center, { fontSize, lineHeight: Math.round(fontSize * 1.19) }, style]}
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.6}
    >
      {children}
    </Text>
  );
}

/** Smaller display heading ("Choose a Book", "Your Availability"). */
export function DisplayHeading({ children, style }: Props) {
  return (
    <Text accessibilityRole="header" style={[type.displaySmall, style]}>
      {children}
    </Text>
  );
}

/** Inter Bold 18 section heading ("Reading Buddies", "To Be Read"). */
export function SubHeading({ children, style }: Props) {
  return (
    <Text accessibilityRole="header" style={[type.subHeading, style]}>
      {children}
    </Text>
  );
}

export function Body({ children, style }: Props) {
  return <Text style={[type.body, style]}>{children}</Text>;
}

export function Caption({ children, style }: Props) {
  return <Text style={[type.caption, style]}>{children}</Text>;
}

const styles = StyleSheet.create({
  center: { textAlign: "center", color: colors.darkGreen },
});
