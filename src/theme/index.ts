/**
 * Design tokens taken from the "Same Page Design System" Figma file
 * (Colors + Typography frames). Use these instead of hard-coded values so a
 * change in the design system only needs to happen here.
 */

export const colors = {
  // Primary colors
  darkGreen: "#06402B", // headings, nav bar, primary buttons
  cream: "#F1E1CF",
  darkBrown: "#4A3633",

  // Success / danger
  green: "#009262", // selected chips ("In Person" when chosen)
  red: "#E02B1D", // notification badge

  // Neutrals
  black: "#212121",
  grey: "#717171",
  lightGrey: "#89939E",
  white: "#FFFFFF",

  // Surface colors sampled from the screens
  pill: "#D9D9D9", // unselected time blocks, selected weekday
  avatar: "#C4C4C4",
  sage: "#A3B9B1", // "Currently reading" box on Profile
  border: "#767676", // card outlines
  hairline: "#E6E6E6",
  acceptBg: "#C9ECC9",
  declineBg: "#FED4D4",
  searchButton: "#2C2C2C", // "Add to To Be Read" on search results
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

export const radius = {
  sm: 6,
  md: 8,
  lg: 12,
  pill: 999,
} as const;
