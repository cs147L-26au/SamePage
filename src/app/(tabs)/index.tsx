/**
 * Home (Figma "Home Page").
 *
 * Feedback applied:
 * - "TBR" → "To Be Read" in the shelf heading (Severity 3)
 * - Book titles under each cover (Severity 4)
 * - "Request a Buddy" shortcut when you have no upcoming matches (Severity 4)
 */
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BuddySheet } from "../../components/BuddySheet";
import { BookTile, useTileWidth } from "../../components/Books";
import { Button } from "../../components/Button";
import { Card, IconButton } from "../../components/Controls";
import { Screen } from "../../components/Screen";
import { Header, SubHeading } from "../../components/Text";
import {
  useAppData,
  usePendingIncoming,
  useUpcomingMatches,
} from "../../data/AppDataContext";
import { formatProposedAt } from "../../data/time";
import { MEET_LABELS } from "../../data/types";
import { colors, fonts, spacing, type } from "../../theme";

export default function HomeScreen() {
  const router = useRouter();
  const { shelf } = useAppData();
  const matches = useUpcomingMatches();
  const pending = usePendingIncoming();
  const tbr = shelf.filter((b) => b.status === "tbr").slice(0, 4);
  const tileWidth = useTileWidth(4);
  const next = matches[0];
  const [showNext, setShowNext] = useState(false);

  return (
    <Screen contentStyle={styles.content}>
      <Header style={styles.header}>SamePage</Header>

      {/* Reading Buddies */}
      <SubHeading>Reading Buddies</SubHeading>
      <Card style={styles.card}>
        {next ? (
          <Pressable
            onPress={() => setShowNext(true)}
            accessibilityRole="button"
            accessibilityLabel={`Next: reading ${next.bookTitle} with ${next.otherName ?? "your buddy"}`}
            accessibilityHint="Shows details for this meetup"
            style={({ pressed }) => [styles.nextRow, pressed && { opacity: 0.7 }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>
                Reading “{next.bookTitle}” with {next.otherName ?? "your buddy"}
              </Text>
              <Text style={styles.cardBody}>
                {formatProposedAt(next.proposedAt)} ·{" "}
                {next.location || MEET_LABELS[next.meetPreference]}
              </Text>
            </View>
            <Feather name="chevron-right" size={20} color={colors.grey} importantForAccessibility="no" />
          </Pressable>
        ) : (
          <>
            <Text style={styles.cardTitle}>No Upcoming Matches</Text>
            <Text style={styles.cardBody}>
              {pending.length
                ? `You have ${pending.length} buddy request${pending.length === 1 ? "" : "s"} waiting.`
                : "Find someone to read with this week."}
            </Text>
            <Button
              label="Request a Buddy"
              size="sm"
              onPress={() =>
                router.push("/buddies/request", { withAnchor: true })
              }
              style={styles.cardButton}
            />
          </>
        )}
      </Card>

      {/* To Be Read shelf preview */}
      <View style={styles.shelfHeading}>
        <SubHeading style={{ flex: 1 }}>
          Add to your To Be Read Bookshelf
        </SubHeading>
        <IconButton
          icon="plus-circle"
          label="Add a book to To Be Read"
          hint="Opens book search"
          onPress={() => router.push("/books/search", { withAnchor: true })}
        />
      </View>
      <View style={styles.row}>
        {tbr.length ? (
          tbr.map((b) => (
            <BookTile
              key={b.key}
              book={b}
              width={tileWidth}
              onPress={() =>
                router.push("/books/to-be-read", { withAnchor: true })
              }
              accessibilityHint="Opens your To Be Read shelf"
            />
          ))
        ) : (
          <Text style={[type.bodySmall, { color: colors.grey }]}>
            Your To Be Read shelf is empty. Tap + to add a book.
          </Text>
        )}
      </View>

      <Button
        label="Edit Your Availability"
        onPress={() => router.push("/availability")}
        style={styles.availability}
      />
      <BuddySheet request={showNext && next ? next : null} onClose={() => setShowNext(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  nextRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  content: { paddingTop: 56 },
  header: { marginBottom: spacing.xxl },
  card: { marginTop: spacing.sm, minHeight: 80 },
  cardTitle: { fontFamily: fonts.medium, fontSize: 16, color: colors.black },
  cardBody: { ...type.bodySmall, color: colors.grey, marginTop: 4 },
  cardButton: { marginTop: spacing.md },
  shelfHeading: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 44,
    gap: spacing.sm,
  },
  row: { flexDirection: "row", gap: spacing.md, marginTop: spacing.lg },
  availability: { marginTop: 40 },
});
