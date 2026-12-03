/**
 * All the books in one Shelf section (To Be Read, Currently Reading or Finished).
 * Opened from the › arrow next to each section header on Your Shelf.
 * Layout from Figma "Books Page 2/3" ("Want to Read").
 *
 * Feedback applied:
 * - Title is "To Be Read" instead of "Want to Read"/"TBR" (Severity 3)
 * - "Remove" button next to "Add" (Severity 4)
 * - Titles under each cover (Severity 4)
 */
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { BookSheet } from "./BookSheet";
import { BookGrid } from "./Books";
import { Button } from "./Button";
import { TopBar } from "./Controls";
import { FilterMenu, type FilterOption } from "./FilterMenu";
import { Screen } from "./Screen";
import { useAppData } from "../data/AppDataContext";
import { SHELF_LABELS, type ShelfBook, type ShelfStatus } from "../data/types";
import { colors, spacing, type } from "../theme";

type Sort = "rating" | "newest" | "oldest" | "buddies";

const SORTS: FilterOption<Sort>[] = [
  { value: "rating", label: "Ratings" },
  { value: "newest", label: "Release Date (Newest to Old)" },
  { value: "oldest", label: "Release Date (Old to Newest)" },
  { value: "buddies", label: "Read by Most Reading Buddies" },
];

export function ShelfSectionScreen({ section }: { section: ShelfStatus }) {
  const label = SHELF_LABELS[section];
  const router = useRouter();
  const { shelf, buddyCounts, removeBook } = useAppData();
  const [sort, setSort] = useState<Sort | null>(null);
  const [removing, setRemoving] = useState(false);
  // The book whose details sheet is open (null = closed).
  const [openKey, setOpenKey] = useState<string | null>(null);
  const selected = shelf.find((b) => b.key === openKey) ?? null;

  const books = useMemo(() => {
    const list = shelf.filter((b) => b.status === section);
    // Unknown values sort last.
    const by = (f: (b: ShelfBook) => number | null, dir: 1 | -1) => (a: ShelfBook, b: ShelfBook) =>
      ((f(a) ?? (dir === 1 ? Infinity : -Infinity)) - (f(b) ?? (dir === 1 ? Infinity : -Infinity))) * dir;
    switch (sort) {
      case "rating":
        return [...list].sort(by((b) => b.rating, -1));
      case "newest":
        return [...list].sort(by((b) => b.year, -1));
      case "oldest":
        return [...list].sort(by((b) => b.year, 1));
      case "buddies":
        return [...list].sort(by((b) => buddyCounts[b.key] ?? 0, -1));
      default:
        return list;
    }
  }, [shelf, sort, buddyCounts, section]);

  const confirmRemove = (b: { key: string; title: string }) => {
    Alert.alert(`Remove from ${label}?`, `“${b.title}” will be taken off your shelf.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Remove", style: "destructive", onPress: () => void removeBook(b.key) },
    ]);
  };

  return (
    <Screen top={<TopBar title={label} />} contentStyle={styles.content}>
      <View style={styles.controls}>
        <FilterMenu options={SORTS} value={sort} onChange={setSort} />
        <View style={styles.actions}>
          <Button
            label="Add"
            onPress={() => router.push({ pathname: "/books/search", params: { section } })}
            disabled={removing}
            accessibilityHint={`Search for a book to add to ${label}`}
          />
          <Button
            label={removing ? "Done" : "Remove"}
            variant={removing ? "primary" : "outline"}
            onPress={() => setRemoving((r) => !r)}
            disabled={!books.length && !removing}
            accessibilityHint={removing ? "Stop removing books" : "Choose books to remove"}
          />
        </View>
      </View>

      {removing ? (
        <Text style={styles.hint} accessibilityLiveRegion="polite" accessibilityRole="alert">
          Tap a book to remove it.
        </Text>
      ) : null}

      {books.length ? (
        <BookGrid
          books={books}
          style={styles.grid}
          onPressBook={removing ? confirmRemove : (b) => setOpenKey(b.key)}
          accessibilityHint={removing ? "Removes this book after you confirm" : "Shows the summary and options for this book"}
          renderBadge={
            removing
              ? () => (
                  <View style={styles.removeBadge} importantForAccessibility="no-hide-descendants">
                    <Feather name="minus" size={14} color={colors.white} />
                  </View>
                )
              : undefined
          }
        />
      ) : (
        <Text style={styles.empty}>Your {label} shelf is empty. Tap Add to find a book.</Text>
      )}
      <BookSheet book={selected} onClose={() => setOpenKey(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.lg },
  controls: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", zIndex: 2 },
  actions: { flexDirection: "row", gap: spacing.sm },
  hint: { ...type.bodySmall, color: colors.grey, marginTop: spacing.md },
  grid: { marginTop: spacing.xl },
  empty: { ...type.body, color: colors.grey, marginTop: spacing.xl },
  removeBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.red,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.white,
  },
});
