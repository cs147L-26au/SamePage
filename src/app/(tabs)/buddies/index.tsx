/**
 * Reading Buddies hub (Figma "Requests").
 *
 * Feedback applied: info button that opens "How SamePage Works" (Severity 4).
 *
 * Both readers accept a match before it becomes a meetup:
 * - Requests: matches waiting for YOUR answer (Accept / Decline)
 * - Your Requests: still looking for a buddy, or waiting for the other reader to accept
 * - Reading Buddies: meetups you've both accepted
 */
import { Feather } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { BuddySheet } from "../../../components/BuddySheet";
import { Button } from "../../../components/Button";
import { Card, IconButton } from "../../../components/Controls";
import { Screen } from "../../../components/Screen";
import { Header, SubHeading } from "../../../components/Text";
import { useAppData, usePendingIncoming, useUpcomingMatches, useWaitingRequests } from "../../../data/AppDataContext";
import { formatMeetupShort, formatProposedAt } from "../../../data/time";
import { MEET_LABELS, type BuddyRequest } from "../../../data/types";
import { colors, fonts, radius, spacing, type } from "../../../theme";

/**
 * "Maria wants to read “Fruit Fly” @ 4 PM on 10/28/2026 near Coupa Cafe, Stanford, CA", or for a
 * match found for your own request: "Match for your request: read “Fruit Fly” with Maria @ ..."
 */
function describeIncoming(r: BuddyRequest): string {
  const where = r.meetPreference === "virtual" ? "over video call" : r.location ? `near ${r.location}` : "";
  const when = formatProposedAt(r.proposedAt);
  return r.direction === "outgoing"
    ? `Match for your request: read “${r.bookTitle}” with ${r.otherName ?? "a reader"} @ ${when} ${where}`.trim()
    : `${r.otherName ?? "A reader"} wants to read “${r.bookTitle}” @ ${when} ${where}`.trim();
}

/** Status line for a request that's waiting on someone else. */
function waitingFor(r: BuddyRequest): string {
  return r.otherId ? `Waiting for ${r.otherName ?? "your buddy"} to accept` : "Looking for a buddy";
}

/** Accept / Decline halves of a request card: colored text on white. */
function ResponseButton({
  label,
  color,
  hint,
  onPress,
  divider = false,
}: {
  label: string;
  color: string;
  hint: string;
  onPress: () => void;
  divider?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      style={({ pressed }) => [styles.action, divider && styles.actionRight, pressed && { backgroundColor: colors.hairline }]}
    >
      <Text style={[styles.actionText, { color }]}>{label}</Text>
    </Pressable>
  );
}

export default function BuddiesScreen() {
  const router = useRouter();
  const { requests, respond, refreshRequests } = useAppData();
  const incoming = usePendingIncoming();
  const matches = useUpcomingMatches();
  const outgoing = useWaitingRequests();
  // Check for new matches and answers each time this screen opens.
  useFocusEffect(
    useCallback(() => {
      void refreshRequests();
    }, [refreshRequests]),
  );
  // Peer feedback: tap a match or request to see its details (and cancel it).
  const [openId, setOpenId] = useState<string | null>(null);
  const opened = requests.find((r) => r.id === openId) ?? null;

  return (
    <Screen
      contentStyle={styles.content}
      top={
        <View style={styles.topRow}>
          <IconButton
            icon="help-circle"
            label="How SamePage works"
            hint="Explains matching, requests and meetups"
            onPress={() => router.push("/buddies/how-it-works")}
            size={28}
            color={colors.darkGreen}
          />
        </View>
      }
    >
      <Header style={styles.header}>Request a Buddy</Header>

      <SubHeading>Reading Buddies</SubHeading>
      <Card style={styles.card}>
        {matches.length ? (
          matches.map((m, i) => (
            <Pressable
              key={m.id}
              onPress={() => setOpenId(m.id)}
              accessibilityRole="button"
              accessibilityLabel={`“${m.bookTitle}” with ${m.otherName ?? "your buddy"}, ${formatProposedAt(m.proposedAt)}`}
              accessibilityHint="Shows details for this meetup"
              style={({ pressed }) => [styles.tapRow, i > 0 && styles.divider, pressed && styles.pressed]}
            >
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>
                  “{m.bookTitle}” with {m.otherName ?? "your buddy"}
                </Text>
                <Text style={styles.cardBody}>
                  {formatProposedAt(m.proposedAt)} · {m.location || MEET_LABELS[m.meetPreference]}
                </Text>
              </View>
              <Feather name="chevron-right" size={20} color={colors.grey} importantForAccessibility="no" />
            </Pressable>
          ))
        ) : (
          <Text style={styles.cardTitle}>No Upcoming Matches</Text>
        )}
      </Card>

      <SubHeading style={styles.section}>Requests</SubHeading>
      <View accessibilityLiveRegion="polite">
      {incoming.length ? (
        incoming.map((r) => (
          // Peer feedback: white card, dark green book title, grey details.
          // (The red count badge was removed; the Buddies tab still shows the count.)
          <View key={r.id} style={styles.request}>
            <Pressable
              onPress={() => setOpenId(r.id)}
              accessibilityRole="button"
              accessibilityLabel={describeIncoming(r)}
              accessibilityHint="Shows details for this request"
              style={({ pressed }) => [styles.requestBody, styles.tapRow, pressed && styles.pressed]}
            >
              <View style={styles.flex}>
              <Text style={styles.requestTitle}>“{r.bookTitle}”</Text>
              <Text style={styles.requestFrom}>
                {r.direction === "outgoing" ? `Match found: ${r.otherName ?? "a reader"}` : `from ${r.otherName ?? "a reader"}`}
              </Text>
              <Text style={styles.requestDetails}>
                {formatMeetupShort(r.proposedAt)} · {r.meetPreference === "virtual" ? "Video call" : r.location || MEET_LABELS[r.meetPreference]}
              </Text>
              </View>
              <Feather name="chevron-right" size={20} color={colors.grey} importantForAccessibility="no" />
            </Pressable>
            <View style={styles.requestActions}>
              <ResponseButton
                label="Accept"
                color={colors.darkGreen}
                hint={r.direction === "outgoing" ? `Meet ${r.otherName ?? "this reader"}` : `Accept ${r.otherName ?? "this reader"}'s request`}
                onPress={() => void respond(r.id, "accepted")}
              />
              <ResponseButton
                label="Decline"
                color={colors.grey}
                hint={r.direction === "outgoing" ? "Pass, and look for a different reader" : `Decline ${r.otherName ?? "this reader"}'s request`}
                onPress={() => void respond(r.id, "declined")}
                divider
              />
            </View>
          </View>
        ))
      ) : (
        <Text style={styles.empty}>No new requests right now.</Text>
      )}
      </View>

      {outgoing.length ? (
        <>
          <SubHeading style={styles.section}>Your Requests</SubHeading>
          {outgoing.map((r) => (
            <Pressable
              key={r.id}
              onPress={() => setOpenId(r.id)}
              accessibilityRole="button"
              accessibilityLabel={`“${r.bookTitle}”, ${waitingFor(r)}`}
              accessibilityHint="Shows details, with an option to cancel"
              style={({ pressed }) => [styles.outgoing, styles.tapRow, pressed && styles.pressed]}
            >
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>“{r.bookTitle}”</Text>
                <Text style={styles.cardBody}>
                  {r.otherId
                    ? `${formatMeetupShort(r.proposedAt)} · ${r.meetPreference === "virtual" ? "Video call" : r.location || MEET_LABELS[r.meetPreference]}`
                    : `${MEET_LABELS[r.meetPreference]}${r.meetPreference !== "virtual" && r.location ? ` · ${r.location}` : ""}`}
                </Text>
                <Text style={styles.waiting}>{waitingFor(r)}</Text>
              </View>
              <Feather name="chevron-right" size={20} color={colors.grey} importantForAccessibility="no" />
            </Pressable>
          ))}
        </>
      ) : null}

      <Button label="Request a Buddy" onPress={() => router.push("/buddies/request")} style={styles.cta} />

      <BuddySheet request={opened} onClose={() => setOpenId(null)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: spacing.screen - 8, paddingTop: spacing.sm },
  content: { paddingTop: spacing.sm },
  header: { marginBottom: spacing.xl },
  card: { marginTop: spacing.sm, minHeight: 80 },
  tapRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  flex: { flex: 1 },
  pressed: { backgroundColor: colors.hairline },
  divider: { borderTopWidth: 1, borderTopColor: colors.hairline, marginTop: spacing.md, paddingTop: spacing.md },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.black },
  cardBody: { ...type.bodySmall, color: colors.grey, marginTop: 2 },
  section: { marginTop: spacing.xl, marginBottom: spacing.sm },
  request: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    overflow: "hidden",
    marginBottom: spacing.lg,
  },
  requestBody: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.md, gap: 2 },
  requestTitle: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 24, color: colors.darkGreen },
  requestFrom: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.black },
  requestDetails: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 20, color: colors.grey },
  requestActions: { flexDirection: "row", borderTopWidth: 1, borderTopColor: colors.hairline },
  action: { flex: 1, minHeight: 44, paddingVertical: 8, alignItems: "center", justifyContent: "center" },
  actionText: { fontFamily: fonts.semibold, fontSize: 16 },
  actionRight: { borderLeftWidth: 1, borderLeftColor: colors.hairline },
  empty: { ...type.body, color: colors.grey },
  waiting: { ...type.bodySmall, fontFamily: fonts.medium, color: colors.darkBrown, marginTop: 2 },
  outgoing: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm },
  cta: { alignSelf: "center", marginTop: spacing.xxl },
});
