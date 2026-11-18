/**
 * Add a book (Figma "Adding Book" + "Search Results").
 * Searches the Open Library API as you type.
 *
 * Feedback applied:
 * - Button says "Add to To Be Read" instead of "Add to TBR" (Severity 3)
 * - The button is a toggle: tap it again to take the book back off the shelf
 */
import { Feather } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BookCover, StarRating } from "../../../components/Books";
import { Button } from "../../../components/Button";
import { BackButton } from "../../../components/Controls";
import { FilterMenu, type FilterOption } from "../../../components/FilterMenu";
import { useAppData } from "../../../data/AppDataContext";
import { announce } from "../../../lib/a11y";
import type { Book, ShelfStatus } from "../../../data/types";
import { searchBooks } from "../../../lib/openLibrary";
import { colors, fonts, radius, spacing, type } from "../../../theme";

type Sort = "rating" | "newest" | "oldest";
const SORTS: FilterOption<Sort>[] = [
  { value: "rating", label: "Ratings" },
  { value: "newest", label: "Release Date (Newest to Old)" },
  { value: "oldest", label: "Release Date (Old to Newest)" },
];

type Status = "idle" | "loading" | "done" | "error";

export default function SearchScreen() {
  const { shelf, addBook, removeBook } = useAppData();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Book[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [sort, setSort] = useState<Sort | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Debounced search; cancels the previous request when the query changes.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setStatus("idle");
      return;
    }
    const controller = new AbortController();
    setStatus("loading");
    const timer = setTimeout(() => {
      searchBooks(q, controller.signal)
        .then((books) => {
          setResults(books);
          setStatus("done");
        })
        .catch((e: unknown) => {
          if (e instanceof Error && e.name === "AbortError") return;
          setStatus("error");
        });
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, attempt]);

  const sorted = useMemo(() => {
    const val = (n: number | null, fallback: number) => n ?? fallback;
    switch (sort) {
      case "rating":
        return [...results].sort((a, b) => val(b.rating, -1) - val(a.rating, -1));
      case "newest":
        return [...results].sort((a, b) => val(b.year, -1) - val(a.year, -1));
      case "oldest":
        return [...results].sort((a, b) => val(a.year, 9999) - val(b.year, 9999));
      default:
        return results;
    }
  }, [results, sort]);

  /** book key -> which shelf it's on, so the button can show the right state. */
  const onShelf = useMemo(() => {
    const m = new Map<string, ShelfStatus>();
    shelf.forEach((b) => m.set(b.key, b.status));
    return m;
  }, [shelf]);

  /** The button is a toggle: add the book, or take it back off the shelf. */
  const toggleShelf = async (book: Book, status: ShelfStatus | undefined) => {
    if (status === undefined) {
      const ok = await addBook(book, "tbr");
      if (ok) announce(`${book.title} added to your To Be Read shelf`);
      return;
    }
    const ok = await removeBook(book.key);
    if (ok) announce(`${book.title} removed from your shelf`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <Text style={styles.srOnly} accessibilityRole="header">
        Add a book
      </Text>

      <View style={styles.searchRow}>
        <BackButton label="Go back to your shelf" />
        <View style={styles.searchField}>
          <Feather name="search" size={20} color={colors.black} importantForAccessibility="no" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search by title or author"
            placeholderTextColor={colors.grey}
            style={styles.input}
            autoFocus
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Search books"
            clearButtonMode="while-editing"
          />
        </View>
      </View>

      <View style={styles.filterRow}>
        <FilterMenu options={SORTS} value={sort} onChange={setSort} />
      </View>

      <FlatList
        data={status === "done" ? sorted : []}
        keyExtractor={(b) => b.key}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={() => <View style={{ height: 28 }} />}
        ListEmptyComponent={
          <View style={styles.message} accessibilityLiveRegion="polite">
            {status === "loading" ? (
              <ActivityIndicator color={colors.darkGreen} accessibilityLabel="Searching" />
            ) : status === "error" ? (
              <>
                <Text style={styles.messageText}>Couldn't reach Open Library. Check your connection.</Text>
                <Button label="Try Again" size="md" onPress={() => setAttempt((n) => n + 1)} style={{ alignSelf: "center" }} />
              </>
            ) : status === "done" ? (
              <Text style={styles.messageText}>No books found for “{query.trim()}”. Try a different title or author.</Text>
            ) : (
              <Text style={styles.messageText}>Search for a book to add to your To Be Read shelf.</Text>
            )}
          </View>
        }
        renderItem={({ item }) => {
          const shelfStatus = onShelf.get(item.key);
          const added = shelfStatus !== undefined;
          const label =
            shelfStatus === "reading" ? "On Your Shelf" : added ? "Added to To Be Read" : "Add to To Be Read";
          return (
            <View style={styles.result}>
              <BookCover book={item} width={86} />
              <View style={styles.info}>
                <Text style={styles.title}>{item.title}</Text>
                <Text style={styles.author}>
                  {item.author}
                  {item.year ? ` · ${item.year}` : ""}
                </Text>
                <StarRating rating={item.rating} />
                <Button
                  label={label}
                  icon={added ? "check" : "plus"}
                  variant="dark"
                  size="sm"
                  selected={added}
                  onPress={() => void toggleShelf(item, shelfStatus)}
                  accessibilityLabel={`${label}: ${item.title}`}
                  accessibilityHint={
                    added
                      ? `Removes ${item.title} from your shelf`
                      : `Adds ${item.title} to your To Be Read shelf`
                  }
                  style={{ marginTop: 8 }}
                />
              </View>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.screen,
    paddingTop: spacing.xl,
  },
  searchField: {
    flex: 1,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.pill,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
  },
  input: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.black, paddingVertical: 0 },
  // Off-screen heading: names the screen for screen readers without changing the design.
  srOnly: { position: "absolute", width: 1, height: 1, overflow: "hidden", opacity: 0 },
  filterRow: { paddingHorizontal: spacing.screen + 16, paddingTop: spacing.lg, zIndex: 2 },
  list: { paddingHorizontal: spacing.screen + 16, paddingTop: spacing.xl, paddingBottom: spacing.xxl, flexGrow: 1 },
  result: { flexDirection: "row", gap: spacing.xl, alignItems: "flex-start" },
  info: { flex: 1, gap: 2, paddingTop: 8 },
  title: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 22, color: colors.black },
  author: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.black, marginBottom: 2 },
  message: { alignItems: "center", gap: spacing.lg, paddingTop: 48 },
  messageText: { ...type.body, color: colors.grey, textAlign: "center" },
});
