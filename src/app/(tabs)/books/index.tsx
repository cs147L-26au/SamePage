/**
 * Your Shelf (Figma "Books Page").
 *
 * Feedback applied: titles under every cover (Severity 4).
 * Tap a book to see its summary and move or remove it (peer feedback).
 *
 * Each section (To Be Read, Currently Reading, Finished) is a sideways row with
 * its 3 most recently added books and a gray "+" tile that adds a book straight
 * to that section. The › next to each header opens all the books in it.
 */
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { BookSheet } from "../../../components/BookSheet";
import { AddBookTile, BookTile, useTileWidth } from "../../../components/Books";
import { Screen } from "../../../components/Screen";
import { Header, SubHeading } from "../../../components/Text";
import { useAppData } from "../../../data/AppDataContext";
import { SHELF_LABELS, type ShelfStatus } from "../../../data/types";
import { colors, spacing } from "../../../theme";

/** Sections in the order they appear on the screen, and the page each › opens. */
const SECTIONS: { status: ShelfStatus; viewAll: "/books/currently-reading" | "/books/to-be-read" | "/books/finished" }[] = [
  { status: "reading", viewAll: "/books/currently-reading" },
  { status: "tbr", viewAll: "/books/to-be-read" },
  { status: "finished", viewAll: "/books/finished" },
];

/** How many books each row shows before the "+" tile. */
const BOOKS_PER_ROW = 3;

export default function YourShelfScreen() {
  const router = useRouter();
  const { shelf } = useAppData();
  const tileWidth = useTileWidth(4);

  // The book whose details sheet is open (null = closed).
  const [openKey, setOpenKey] = useState<string | null>(null);
  const selected = shelf.find((b) => b.key === openKey) ?? null;

  return (
    <Screen contentStyle={styles.content}>
      <Header style={styles.header}>Your Shelf</Header>

      {SECTIONS.map(({ status, viewAll }, i) => {
        const label = SHELF_LABELS[status];
        const books = shelf.filter((b) => b.status === status);
        // Newest first, so a book you just added shows up in the row.
        const shown = books.slice(-BOOKS_PER_ROW).reverse();
        return (
          <View key={status} style={i > 0 && styles.section}>
            <Pressable
              onPress={() => router.push(viewAll)}
              style={({ pressed }) => [styles.headerRow, pressed && { opacity: 0.6 }]}
              accessibilityRole="button"
              accessibilityLabel={`${label}, ${books.length} ${books.length === 1 ? "book" : "books"}`}
              accessibilityHint={`Shows all the books in ${label}`}
              hitSlop={8}
            >
              <SubHeading>{label}</SubHeading>
              <Feather name="chevron-right" size={26} color={colors.darkGreen} style={styles.arrow} />
            </Pressable>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
              {shown.map((b) => (
                <BookTile
                  key={b.key}
                  book={b}
                  width={tileWidth}
                  onPress={() => setOpenKey(b.key)}
                  accessibilityHint="Shows the summary and options for this book"
                />
              ))}
              <AddBookTile
                width={tileWidth}
                onPress={() => router.push({ pathname: "/books/search", params: { section: status } })}
                accessibilityLabel={`Add a book to ${label}`}
              />
            </ScrollView>
          </View>
        );
      })}

      <BookSheet book={selected} onClose={() => setOpenKey(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 24 },
  header: { marginBottom: spacing.xxl },
  section: { marginTop: 36 },
  headerRow: { flexDirection: "row", alignItems: "center", alignSelf: "flex-start", gap: 2 },
  arrow: { marginTop: 2 },
  row: { gap: spacing.md, paddingTop: spacing.md },
});
