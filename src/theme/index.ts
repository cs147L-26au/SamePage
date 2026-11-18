/**
 * Design tokens taken from the "Same Page Design System" Figma file
 * (Colors + Typography frames). Use these instead of hard-coded values so a
 * change in the design system only needs to happen here.
 */

/**
 * Every foreground/background pair below meets WCAG 2.2 AA contrast (4.5:1 for
 * body text, 3:1 for UI components and graphics). The ratio is noted where a
 * value was darkened from the original Figma swatch so it would pass.
 */
export const colors = {
  // Primary colors
  darkGreen: "#06402B", // headings, nav bar, primary buttons (11.8:1 with white)
  cream: "#F1E1CF",
  darkBrown: "#4A3633", // 8.8:1 on cream

  // Success / danger
  // Was #009262, which gave white text only 3.97:1. #00754F is 5.74:1.
  green: "#00754F", // selected chips ("In Person" when chosen)
  red: "#E02B1D", // notification badge / destructive text (4.63:1 with white)

  // Neutrals
  black: "#212121",
  grey: "#717171", // 4.88:1 on white
  // Was #89939E (3.12:1 on white, below AA). #636C78 is 5.32:1.
  lightGrey: "#636C78",
  white: "#FFFFFF",

  // Surface colors sampled from the screens
  pill: "#D9D9D9", // unselected time blocks, selected weekday
  // Text drawn on top of `pill`: #717171 was only 3.46:1 there, #555555 is 5.28:1.
  onPill: "#555555",
  avatar: "#C4C4C4",
  sage: "#A3B9B1", // "Currently reading" box on Profile (7.8:1 with black)
  border: "#767676", // card outlines (3.6:1 with white, passes AA for UI parts)
  hairline: "#E6E6E6",
  acceptBg: "#C9ECC9",
  declineBg: "#FED4D4",
  searchButton: "#2C2C2C", // "Add to To Be Read" on search results
  focus: "#06402B", // focus ring
} as const;

/**
 * Font families. These names must match the keys passed to `useFonts` in
 * src/app/_layout.tsx.
 *
 * NOTE: The Figma file uses "ITC Century Std Book Condensed" for headers.
 * That font is commercial and can't be bundled without a license, so the
 * stand-in is Instrument Serif (free, Google Fonts). To use a licensed copy,
 * drop the .otf into assets/fonts and point `display` at it.
 */
export const fonts = {
  display: "InstrumentSerif_400Regular",
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
} as const;

export const type = {
  // "Header" component: 64px, -3.2 tracking
  header: {
    fontFamily: fonts.display,
    fontSize: 64,
    lineHeight: 76,
    letterSpacing: -1.6,
    color: colors.darkGreen,
  },
  // Smaller display heading ("Choose a Book", "Your Availability")
  displaySmall: {
    fontFamily: fonts.display,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.8,
    color: colors.darkGreen,
  },
  // "Sub Heading": Inter Bold 18/28
  subHeading: {
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 28,
    color: colors.black,
  },
  // "Text": Inter Regular 18/28
  body: {
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.black,
  },
  bodySmall: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.black,
  },
  // "Button Text": Inter Regular 18/24
  button: {
    fontFamily: fonts.regular,
    fontSize: 16,
    lineHeight: 22,
    color: colors.white,
  },
  caption: {
    fontFamily: fonts.regular,
    fontSize: 12,
    lineHeight: 16,
    color: colors.grey,
  },
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  screen: 36, // horizontal screen margin used across the mockups
} as const;

/**
 * Minimum size of anything you can tap. WCAG 2.2 Success Criterion 2.5.8
 * (Target Size, Minimum) asks for 24x24 CSS pixels; the iOS and Android
 * guidelines both ask for 44/48, so this is the stricter 44 used throughout.
 * Where a control has to look smaller than this, it is given `hitSlop` so the
 * touchable area still reaches `tapTarget`.
 */
export const a11y = {
  tapTarget: 44,
  /** hitSlop needed on each side so a control of `height` reaches 44. */
  slopFor: (height: number) => Math.max(0, Math.ceil((44 - height) / 2)),
} as const;

export const radius = {
  sm: 6,
  md: 8,
  lg: 12,
  pill: 999,
} as const;
