/**
 * Details for a reading buddy match or request (peer feedback: tap a match or
 * a request to see more about it, and be able to cancel).
 *
 * One sheet covers three cases:
 * - an upcoming match (accepted)            → Cancel Meetup
 * - a request someone sent you (pending)    → Accept / Decline
 * - a request you sent (pending, outgoing)  → Cancel Request
 */
import { Feather } from "@expo/vector-icons";
import type { ComponentProps } from "react";
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppData } from "../data/AppDataContext";
import { formatProposedAt } from "../data/time";
import { MEET_LABELS, type BuddyRequest } from "../data/types";
import { announce } from "../lib/a11y";
import { colors, fonts, radius, spacing, type } from "../theme";
import { BookCover } from "./Books";
import { Button } from "./Button";
import { IconButton } from "./Controls";

type FeatherName = ComponentProps<typeof Feather>["name"];

/** One labeled line of details, e.g. the calendar icon + "When" + "4 PM on 12/3/2026". */
function DetailRow({ icon, label, value }: { icon: FeatherName; label: string; value: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <Feather name={icon} size={18} color={colors.darkGreen} style={styles.rowIcon} />
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{value}</Text>
      </View>
    </View>
  );
}

export function BuddySheet({ request, onClose }: { request: BuddyRequest | null; onClose: () => void }) {
  const { respond, cancelRequest, shelf } = useAppData();
  if (!request) return null;
  const r = request;

  const kind = r.status === "accepted" ? "match" : r.direction === "incoming" ? "incoming" : "outgoing";
  const statusLabel = kind === "match" ? "Upcoming meetup" : kind === "incoming" ? "Request for you" : "Waiting for a buddy";
  const buddy = r.otherName ? `${r.otherName}${r.otherHandle ? `  @${r.otherHandle}` : ""}` : "Not matched yet";
  const where = r.meetPreference === "virtual" ? "Video call" : r.location || "To be decided";
  // Use the cover from your shelf if the request doesn't carry one.
  const coverId = r.coverId ?? shelf.find((b) => b.key === r.bookKey)?.coverId ?? null;

  const confirmCancel = () => {
    const isMatch = kind === "match";
    Alert.alert(
      isMatch ? "Cancel this meetup?" : "Cancel this request?",
      isMatch
        ? `${r.otherName ?? "Your buddy"} will no longer be meeting you to read “${r.bookTitle}”.`
        : `Your request to read “${r.bookTitle}” will be withdrawn.`,
      [
        { text: "Keep It", style: "cancel" },
        {
          text: isMatch ? "Cancel Meetup" : "Cancel Request",
          style: "destructive",
          onPress: async () => {
            const ok = await cancelRequest(r.id);
            if (ok) {
              announce(isMatch ? "Meetup cancelled" : "Request cancelled");
              onClose();
            }
          },
        },
      ],
    );
  };

  const answer = async (status: "accepted" | "declined") => {
    const ok = await respond(r.id, status);
    if (ok) {
      announce(status === "accepted" ? `Accepted. Reading with ${r.otherName ?? "your buddy"}.` : "Request declined");
      onClose();
    }
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close details" />
      <SafeAreaView edges={["bottom"]} style={styles.sheet} accessibilityViewIsModal>
        <View style={styles.handle} importantForAccessibility="no" />
        <View style={styles.closeRow}>
          <IconButton icon="x" label="Close details" onPress={onClose} size={24} />
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.top}>
            <BookCover book={{ title: r.bookTitle, coverId }} width={84} />
            <View style={styles.meta}>
              <Text style={styles.status}>{statusLabel}</Text>
              <Text style={styles.title} accessibilityRole="header">
                “{r.bookTitle}”
              </Text>
              {r.otherName ? <Text style={styles.with}>with {r.otherName}</Text> : null}
            </View>
          </View>

          <View style={styles.details}>
            <DetailRow icon="user" label="Reading buddy" value={buddy} />
            <DetailRow
              icon="calendar"
              label="When"
              value={r.proposedAt ? formatProposedAt(r.proposedAt) : "Set once a buddy is matched"}
            />
            <DetailRow icon="map-pin" label="Where" value={where} />
            <DetailRow icon="users" label="Meeting" value={MEET_LABELS[r.meetPreference]} />
            {kind === "outgoing" && r.availabilitySummary ? (
              <DetailRow icon="clock" label="Free time you shared" value={r.availabilitySummary.split("; ").join("\n")} />
            ) : null}
            {kind === "outgoing" ? (
              <DetailRow icon="send" label="Sent" value={new Date(r.createdAt).toLocaleDateString()} />
            ) : null}
          </View>
        </ScrollView>

        <View style={styles.actions}>
          {kind === "incoming" ? (
            <View style={styles.actionRow}>
              <Button label="Accept" onPress={() => void answer("accepted")} style={styles.flex} />
              <Button label="Decline" variant="outline" onPress={() => void answer("declined")} style={styles.flex} />
            </View>
          ) : (
            <Button
              label={kind === "match" ? "Cancel Meetup" : "Cancel Request"}
              variant="danger"
              icon="x-circle"
              onPress={confirmCancel}
              style={styles.wide}
            />
          )}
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
  status: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.sm,
    backgroundColor: colors.cream,
    color: colors.darkBrown,
    fontFamily: fonts.medium,
    fontSize: 13,
    overflow: "hidden",
  },
  title: { fontFamily: fonts.bold, fontSize: 20, lineHeight: 26, color: colors.darkGreen },
  with: { fontFamily: fonts.medium, fontSize: 16, color: colors.black },
  details: { marginTop: spacing.xl, gap: spacing.lg },
  row: { flexDirection: "row", gap: spacing.md, alignItems: "flex-start" },
  rowIcon: { marginTop: 2 },
  rowText: { flex: 1 },
  rowLabel: { ...type.caption, color: colors.grey },
  rowValue: { ...type.body },
  actions: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  actionRow: { flexDirection: "row", gap: spacing.md },
  flex: { flex: 1, alignSelf: "stretch" },
  wide: { alignSelf: "stretch" },
});
