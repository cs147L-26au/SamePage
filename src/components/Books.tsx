/**
 * Book covers, tiles (cover + title, per Severity 4 feedback) and grids.
 * Covers come from Open Library; until a cover loads, a grey placeholder with
 * the title is shown (matches the "Book Cover" placeholder in Figma).
 */
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from "react-native";
import { coverUrl } from "../lib/openLibrary";
import type { Book } from "../data/types";
import { colors, fonts, radius, spacing } from "../theme";

/** Cover proportions from the mockups (71 × 107). */
export const COVER_RATIO = 107 / 71;

export function BookCover({
  book,
  width,
  selected = false,
}: {
  book: Pick<Book, "title" | "coverId">;
  width: number;
  selected?: boolean;
}) {
  const uri = coverUrl(book.coverId, width > 120 ? "L" : "M");
  const height = Math.round(width * COVER_RATIO);
  return (
    <View
      style={[{ width, height }, styles.coverWrap, selected && styles.coverSelected]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.placeholder]}>
          <Text style={styles.placeholderText} numberOfLines={4}>
            {book.title}
          </Text>
        </View>
      )}
    </View>
  );
}

/** Cover with the title underneath. Tappable when `onPress` is given. */
export function BookTile({
  book,
  width,
  onPress,
  selected,
  badge,
  accessibilityHint,
}: {
  book: Book;
  width: number;
  onPress?: () => void;
  selected?: boolean;
  /** Small overlay in the corner, e.g. the remove "x" in edit mode. */
  badge?: ReactNode;
  accessibilityHint?: string;
}) {
  const content = (
    <>
      <View>
        <BookCover book={book} width={width} selected={selected} />
        {badge ? <View style={styles.badge}>{badge}</View> : null}
      </View>
      <Text style={[styles.title, { width }]} numberOfLines={2}>
        {book.title}
      </Text>
    </>
  );
  const label = `${book.title} by ${book.author}${selected ? ", selected" : ""}`;
  if (!onPress) {
    return (
      <View style={{ width }} accessible accessibilityLabel={label}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [{ width }, pressed && { opacity: 0.75 }]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={selected !== undefined ? { selected } : undefined}
    >
      {content}
    </Pressable>
  );
}

/** Gray cover-sized tile with a "+" that adds a book (end of each Shelf row). */
export function AddBookTile({
  width,
  onPress,
  accessibilityLabel,
}: {
  width: number;
  onPress: () => void;
  accessibilityLabel: string;
}) {
  const height = Math.round(width * COVER_RATIO);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.addTile, { width, height }, pressed && { opacity: 0.75 }]}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint="Search for a book to add"
    >
      <Feather name="plus" size={Math.round(width * 0.4)} color={colors.onPill} />
    </Pressable>
  );
}

/** Width of one tile so `columns` tiles fit across the screen with the standard margins. */
export function useTileWidth(columns = 4, gap: number = spacing.md, horizontalMargin: number = spacing.screen) {
  const { width } = useWindowDimensions();
  const available = Math.min(width, 520) - horizontalMargin * 2;
  return Math.floor((available - gap * (columns - 1)) / columns);
}

/** Wrapping grid of book tiles. */
export function BookGrid({
  books,
  columns = 4,
  onPressBook,
  renderBadge,
  selectedKey,
  accessibilityHint,
  style,
}: {
  books: Book[];
  columns?: number;
  onPressBook?: (b: Book) => void;
  renderBadge?: (b: Book) => ReactNode;
  selectedKey?: string | null;
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const gap = spacing.md;
  const tileWidth = useTileWidth(columns, gap);
  return (
    <View style={[styles.grid, { columnGap: gap, rowGap: spacing.lg }, style]}>
      {books.map((b) => (
        <BookTile
          key={b.key}
          book={b}
          width={tileWidth}
          onPress={onPressBook ? () => onPressBook(b) : undefined}
          badge={renderBadge?.(b)}
          selected={selectedKey === undefined ? undefined : selectedKey === b.key}
          accessibilityHint={accessibilityHint}
        />
      ))}
    </View>
  );
}

/** 5-star rating ("Unfilled Star" / "Filled Star" components). */
export function StarRating({ rating, size = 16 }: { rating: number | null; size?: number }) {
  if (rating === null) {
    return <Text style={styles.noRating}>No ratings yet</Text>;
  }
  const stars = [1, 2, 3, 4, 5].map((i) => {
    const name = rating >= i - 0.25 ? "star" : rating >= i - 0.75 ? "star-half-full" : "star-outline";
    return <MaterialCommunityIcons key={i} name={name} size={size} color={colors.black} importantForAccessibility="no" />;
  });
  return (
    <View style={styles.stars} accessible accessibilityLabel={`Rated ${rating} out of 5`}>
      {stars}
    </View>
  );
}

const styles = StyleSheet.create({
  coverWrap: { borderRadius: 2, overflow: "hidden", backgroundColor: colors.pill },
  coverSelected: { borderWidth: 4, borderColor: colors.black },
  addTile: { borderRadius: 2, backgroundColor: colors.pill, alignItems: "center", justifyContent: "center" },
  placeholder: { backgroundColor: colors.pill, padding: 6, justifyContent: "center" },
  // colors.grey on the grey placeholder was only 3.46:1; colors.onPill is 5.28:1.
  placeholderText: { fontFamily: fonts.medium, fontSize: 12, color: colors.onPill, textAlign: "center" },
  title: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 15, color: colors.black, marginTop: 6 },
  badge: { position: "absolute", top: -8, right: -8 },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  stars: { flexDirection: "row", gap: 1 },
  noRating: { fontFamily: fonts.regular, fontSize: 13, color: colors.grey },
});
