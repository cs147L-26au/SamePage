/**
 * Your Shelf (Figma "Books Page").
 *
 * Feedback applied: titles under every cover (Severity 4).
 * Tap a book to move it between Currently Reading and To Be Read.
 */
import { useRouter } from "expo-router";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { BookGrid, BookTile, useTileWidth } from "../../../components/Books";
import { Button } from "../../../components/Button";
import { Screen } from "../../../components/Screen";
import { Header, SubHeading } from "../../../components/Text";
import { useAppData } from "../../../data/AppDataContext";
import type { ShelfBook } from "../../../data/types";
import { colors, spacing, type } from "../../../theme";

export default function YourShelfScreen() {
  const router = useRouter();
  const { shelf, moveBook, removeBook } = useAppData();
  const reading = shelf.filter((b) => b.status === "reading");
  const tbr = shelf.filter((b) => b.status === "tbr");
  const tileWidth = useTileWidth(4);

  const openBook = (b: ShelfBook) => {
    const isReading = b.status === "reading";
    Alert.alert(b.title, b.author, [
      {
        text: isReading ? "Move to To Be Read" : "Start Reading",
        onPress: () => void moveBook(b.key, isReading ? "tbr" : "reading"),
      },
      { text: "Remove from Shelf", style: "destructive", onPress: () => void removeBook(b.key) },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  return (
    <Screen contentStyle={styles.content}>
      <Header style={styles.header}>Your Shelf</Header>

      <SubHeading>Currently Reading</SubHeading>
      {reading.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.readingRow}>
          {reading.map((b) => (
            <BookTile key={b.key} book={b} width={tileWidth} onPress={() => openBook(b)} accessibilityHint="Shows options for this book" />
          ))}
        </ScrollView>
      ) : (
        <Text style={styles.empty}>Tap a book in To Be Read and choose “Start Reading”.</Text>
      )}

      <SubHeading style={styles.section}>To Be Read</SubHeading>
      {tbr.length ? (
        <BookGrid books={tbr.slice(0, 8)} onPressBook={(b) => openBook(b as ShelfBook)} accessibilityHint="Shows options for this book" style={styles.grid} />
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
