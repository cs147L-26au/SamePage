/**
 * Book details sheet (peer feedback: tap a book on the shelf to read its summary).
 *
 * Slides up over Your Shelf / To Be Read with the cover, author, rating, the
 * summary from Open Library, and the same actions the shelf offered before
 * (Start Reading / Move to To Be Read, Remove).
 */
import { Feather } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppData } from "../data/AppDataContext";
import type { ShelfBook } from "../data/types";
import { announce } from "../lib/a11y";
import { fetchSummary } from "../lib/openLibrary";
import { colors, fonts, radius, spacing, type } from "../theme";
import { BookCover, StarRating } from "./Books";
import { Button } from "./Button";
import { IconButton } from "./Controls";

type SummaryState = { status: "loading" } | { status: "done"; text: string | null } | { status: "error" };

export function BookSheet({ book, onClose }: { book: ShelfBook | null; onClose: () => void }) {
  const { moveBook, removeBook } = useAppData();
  const [summary, setSummary] = useState<SummaryState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  // Load the summary whenever a different book is opened (or "Try again" is tapped).
  useEffect(() => {
    if (!book) return;
    const controller = new AbortController();
    setSummary({ status: "loading" });
    fetchSummary(book, controller.signal)
      .then((text) => setSummary({ status: "done", text }))
      .catch((e: unknown) => {
        if (e instanceof Error && e.name === "AbortError") return;
        setSummary({ status: "error" });
      });
    return () => controller.abort();
  }, [book?.key, attempt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!book) return null;
  const isReading = book.status === "reading";

  const move = async () => {
    const ok = await moveBook(book.key, isReading ? "tbr" : "reading");
    if (ok) {
      announce(`${book.title} moved to ${isReading ? "To Be Read" : "Currently Reading"}`);
      onClose();
    }
  };

  const remove = () => {
    Alert.alert("Remove from your shelf?", `“${book.title}” will be taken off your shelf.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: async () => {
          const ok = await removeBook(book.key);
          if (ok) {
            announce(`${book.title} removed`);
            onClose();
          }
        },
      },
    ]);
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close book details" />
      <SafeAreaView edges={["bottom"]} style={styles.sheet} accessibilityViewIsModal>
        <View style={styles.handle} importantForAccessibility="no" />
        <View style={styles.closeRow}>
          <IconButton icon="x" label="Close book details" onPress={onClose} size={24} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.top}>
            <BookCover book={book} width={104} />
            <View style={styles.meta}>
              <Text style={styles.title} accessibilityRole="header">
                {book.title}
              </Text>
              <Text style={styles.author}>{book.author}</Text>
              {book.year ? <Text style={styles.small}>First published {book.year}</Text> : null}
              <StarRating rating={book.rating} />
              <Text style={styles.shelfLabel}>{isReading ? "Currently Reading" : "To Be Read"}</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle} accessibilityRole="header">
            Summary
          </Text>
          <View accessibilityLiveRegion="polite">
            {summary.status === "loading" ? (
              <ActivityIndicator color={colors.darkGreen} style={styles.loading} accessibilityLabel="Loading summary" />
            ) : summary.status === "error" ? (
              <View style={styles.errorRow}>
                <Text style={styles.muted}>Couldn't load the summary. Check your connection.</Text>
                <Button label="Try Again" size="sm" variant="outline" onPress={() => setAttempt((n) => n + 1)} />
              </View>
            ) : summary.text ? (
              <>
                <Text style={styles.summary}>{summary.text}</Text>
                <Text style={styles.source}>Summary from Open Library</Text>
              </>
            ) : (
              <Text style={styles.muted}>Open Library doesn't have a summary for this book yet.</Text>
            )}
          </View>
        </ScrollView>

        <View style={styles.actions}>
          <Button
            label={isReading ? "Move to To Be Read" : "Start Reading"}
            onPress={() => void move()}
            style={styles.actionMain}
          />
          <Button label="Remove" variant="danger" icon="trash-2" onPress={remove} accessibilityLabel={`Remove ${book.title} from your shelf`} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)" },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    maxHeight: "85%",
  },
  handle: {
    alignSelf: "center",
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.pill,
    marginTop: spacing.sm,
  },
  closeRow: { flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: spacing.md },
  content: { paddingHorizontal: spacing.xl, paddingBottom: spacing.lg },
  top: { flexDirection: "row", gap: spacing.lg, alignItems: "flex-start" },
  meta: { flex: 1, gap: 4 },
  title: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: colors.darkGreen },
  author: { fontFamily: fonts.medium, fontSize: 16, color: colors.black },
  small: { ...type.bodySmall, color: colors.grey },
  shelfLabel: {
    alignSelf: "flex-start",
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.cream,
    color: colors.darkBrown,
    fontFamily: fonts.medium,
    fontSize: 13,
    overflow: "hidden",
  },
  sectionTitle: { ...type.subHeading, marginTop: spacing.xl, marginBottom: spacing.sm },
  loading: { alignSelf: "flex-start", marginVertical: spacing.md },
  summary: { ...type.body },
  source: { ...type.caption, marginTop: spacing.sm },
  muted: { ...type.body, color: colors.grey },
  errorRow: { gap: spacing.sm, alignItems: "flex-start" },
  actions: {
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  actionMain: { flex: 1, alignSelf: "stretch" },
});
