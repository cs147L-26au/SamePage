/**
 * Reading Buddies hub (Figma "Requests").
 *
 * Feedback applied: info button that opens "How SamePage Works" (Severity 4).
 */
import { useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "../../../components/Button";
import { Card, IconButton } from "../../../components/Controls";
import { Screen } from "../../../components/Screen";
import { Header, SubHeading } from "../../../components/Text";
import { useAppData, usePendingIncoming, useUpcomingMatches } from "../../../data/AppDataContext";
import { formatProposedAt } from "../../../data/time";
import { MEET_LABELS, type BuddyRequest } from "../../../data/types";
import { colors, fonts, radius, spacing, type } from "../../../theme";

/** "Maria wants to read “Fruit Fly” @ 4 PM on 10/28/2026 near Coupa Cafe, Stanford, CA" */
function describeIncoming(r: BuddyRequest): string {
  const where = r.meetPreference === "virtual" ? "over video call" : r.location ? `near ${r.location}` : "";
  return `${r.otherName ?? "A reader"} wants to read “${r.bookTitle}” @ ${formatProposedAt(r.proposedAt)} ${where}`.trim();
}

/** Accept / Decline halves of a request card. */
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
      style={({ pressed }) => [styles.action, { backgroundColor: color }, divider && styles.actionRight, pressed && { opacity: 0.7 }]}
    >
      <Text style={styles.actionText}>{label}</Text>
    </Pressable>
  );
}

export default function BuddiesScreen() {
  const router = useRouter();
  const { requests, respond } = useAppData();
  const incoming = usePendingIncoming();
  const matches = useUpcomingMatches();
  const outgoing = requests.filter((r) => r.direction === "outgoing" && r.status === "pending");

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
            <View key={m.id} style={[i > 0 && styles.divider]} accessible>
              <Text style={styles.cardTitle}>
                “{m.bookTitle}” with {m.otherName ?? "your buddy"}
              </Text>
              <Text style={styles.cardBody}>
                {formatProposedAt(m.proposedAt)} · {m.location || MEET_LABELS[m.meetPreference]}
              </Text>
            </View>
          ))
        ) : (
          <Text style={styles.cardTitle}>No Upcoming Matches</Text>
        )}
      </Card>

      <SubHeading style={styles.section}>Requests</SubHeading>
      <View accessibilityLiveRegion="polite">
      {incoming.length ? (
        incoming.map((r, i) => (
          <View key={r.id} style={styles.requestWrap}>
            <View style={styles.request}>
              <Text style={styles.requestText}>{describeIncoming(r)}</Text>
              <View style={styles.requestActions}>
                <ResponseButton
                  label="Accept"
                  color={colors.acceptBg}
                  hint={`Accept ${r.otherName ?? "this reader"}'s request`}
                  onPress={() => void respond(r.id, "accepted")}
                />
                <ResponseButton
                  label="Decline"
                  color={colors.declineBg}
                  hint={`Decline ${r.otherName ?? "this reader"}'s request`}
                  onPress={() => void respond(r.id, "declined")}
                  divider
                />
              </View>
            </View>
            {i === 0 ? (
              <View style={styles.badge} accessible accessibilityLabel={`${incoming.length} new request${incoming.length === 1 ? "" : "s"}`}>
                <Text style={styles.badgeText}>{incoming.length}</Text>
              </View>
            ) : null}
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
            <View key={r.id} style={styles.outgoing} accessible>
              <Text style={styles.cardTitle}>“{r.bookTitle}”</Text>
              <Text style={styles.cardBody}>
                {MEET_LABELS[r.meetPreference]}
                {r.meetPreference !== "virtual" && r.location ? ` · ${r.location}` : ""} · Waiting for a buddy
              </Text>
            </View>
          ))}
        </>
      ) : null}

      <Button label="Request a Buddy" onPress={() => router.push("/buddies/request")} style={styles.cta} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: "row", justifyContent: "flex-end", paddingHorizontal: spacing.screen - 8, paddingTop: spacing.sm },
  content: { paddingTop: spacing.sm },
  header: { marginBottom: spacing.xl },
  card: { marginTop: spacing.sm, minHeight: 80 },
  divider: { borderTopWidth: 1, borderTopColor: colors.hairline, marginTop: spacing.md, paddingTop: spacing.md },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.black },
  cardBody: { ...type.bodySmall, color: colors.grey, marginTop: 2 },
  section: { marginTop: spacing.xl, marginBottom: spacing.sm },
  requestWrap: { marginBottom: spacing.lg },
  request: { borderWidth: 1, borderColor: colors.black, borderRadius: radius.md, overflow: "hidden" },
  requestText: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.black, padding: spacing.md },
  requestActions: { flexDirection: "row", borderTopWidth: 1, borderTopColor: colors.black },
  action: { flex: 1, minHeight: 44, paddingVertical: 8, alignItems: "center", justifyContent: "center" },
  actionText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.black },
  actionRight: { borderLeftWidth: 1, borderLeftColor: colors.black },
  badge: {
    position: "absolute",
    top: -9,
    left: -9,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.red,
    borderWidth: 1.5,
    borderColor: colors.black,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { color: colors.white, fontFamily: fonts.semibold, fontSize: 12 },
  empty: { ...type.body, color: colors.grey },
  outgoing: { borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm },
  cta: { alignSelf: "center", marginTop: spacing.xxl },
});
