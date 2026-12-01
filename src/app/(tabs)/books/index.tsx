/**
 * Your Shelf (Figma "Books Page").
 *
 * Feedback applied: titles under every cover (Severity 4).
 * Tap a book to see its summary and move or remove it (peer feedback).
 */
import { useRouter } from "expo-router";
import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { BookSheet } from "../../../components/BookSheet";
import { BookGrid, BookTile, useTileWidth } from "../../../components/Books";
import { Button } from "../../../components/Button";
import { Screen } from "../../../components/Screen";
import { Header, SubHeading } from "../../../components/Text";
import { useAppData } from "../../../data/AppDataContext";
import type { ShelfBook } from "../../../data/types";
import { colors, spacing, type } from "../../../theme";

export default function YourShelfScreen() {
  const router = useRouter();
  const { shelf } = useAppData();
  const reading = shelf.filter((b) => b.status === "reading");
  const tbr = shelf.filter((b) => b.status === "tbr");
  const finished = shelf.filter((b) => b.status === "finished");
  const tileWidth = useTileWidth(4);

  // The book whose details sheet is open (null = closed).
  const [openKey, setOpenKey] = useState<string | null>(null);
  const openBook = (b: ShelfBook) => setOpenKey(b.key);
  const selected = shelf.find((b) => b.key === openKey) ?? null;

  return (
    <Screen contentStyle={styles.content}>
      <Header style={styles.header}>Your Shelf</Header>

      <SubHeading>Currently Reading</SubHeading>
      {reading.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.readingRow}>
          {reading.map((b) => (
            <BookTile key={b.key} book={b} width={tileWidth} onPress={() => openBook(b)} accessibilityHint="Shows the summary and options for this book" />
          ))}
        </ScrollView>
      ) : (
        <Text style={styles.empty}>Tap a book in To Be Read and choose “Start Reading”.</Text>
      )}

      <SubHeading style={styles.section}>To Be Read</SubHeading>
      {tbr.length ? (
        <BookGrid books={tbr.slice(0, 8)} onPressBook={(b) => openBook(b as ShelfBook)} accessibilityHint="Shows the summary and options for this book" style={styles.grid} />
      ) : (
        <Text style={styles.empty}>Nothing here yet. Tap Add to find a book.</Text>
      )}

      <View style={styles.buttons}>
        <Button
          label="View All"
          size="lg"
          onPress={() => router.push("/books/to-be-read")}
          accessibilityHint={`Shows all ${tbr.length} books you want to read`}
        />
        <Button label="Add" size="lg" onPress={() => router.push("/books/search")} accessibilityHint="Search for a book to add" />
      </View>

      {/* Finished (peer feedback): a sideways row at the bottom, like Currently Reading. */}
      <SubHeading style={styles.section}>Finished</SubHeading>
      {finished.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.readingRow}>
          {finished.map((b) => (
            <BookTile key={b.key} book={b} width={tileWidth} onPress={() => openBook(b)} accessibilityHint="Shows the summary and options for this book" />
          ))}
        </ScrollView>
      ) : (
        <Text style={styles.empty}>Books you finish show up here. Open a book and tap “Mark as Finished”.</Text>
      )}

      <BookSheet book={selected} onClose={() => setOpenKey(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 24 },
  header: { marginBottom: spacing.xxl },
  readingRow: { gap: spacing.md, paddingTop: spacing.md },
  section: { marginTop: 36 },
  grid: { marginTop: spacing.md },
  empty: { ...type.bodySmall, color: colors.grey, marginTop: spacing.sm },
  buttons: { flexDirection: "row", gap: spacing.lg, marginTop: 28 },
});
