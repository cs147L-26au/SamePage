/**
 * Confirmation after sending a request (Figma "Confirmed Request").
 *
 * The matching algorithm runs as soon as a request is sent
 * (src/lib/matching.ts). Both readers have to accept a match, so this screen
 * walks through it:
 *   1. "We found a match!"  → Accept / Decline (Decline looks for someone else)
 *   2. "Almost there!"      → you accepted; waiting for the other reader
 *   3. "You're matched!"    → you both accepted; Message button opens the chat
 *   or "Buddy on the way!"  → no one fits yet; we keep looking
 *
 * The illustration was cropped from a Figma screenshot. For a sharper image,
 * export the paper plane group from Figma at 3x and replace
 * assets/images/paper-plane.png.
 */
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "../../../components/Button";
import { Screen } from "../../../components/Screen";
import { Header } from "../../../components/Text";
import { useAppData } from "../../../data/AppDataContext";
import { formatProposedAt } from "../../../data/time";
import { colors, fonts, spacing, type } from "../../../theme";

export default function SentScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const { requests, respond } = useAppData();
  const [busy, setBusy] = useState<"accepted" | "declined" | null>(null);
  const request = requests.find((r) => r.id === id);
  const matched = request?.status === "accepted" && request.otherName;
  const proposed = request?.status === "pending" && request.otherId !== null;
  const step = matched ? "matched" : proposed ? (request.myAccepted ? "waiting" : "answer") : "looking";
  const them = request?.otherName ?? "your buddy";

  const answer = async (status: "accepted" | "declined") => {
    if (!request) return;
    setBusy(status);
    await respond(request.id, status);
    setBusy(null);
  };

  return (
    <Screen scroll={false} contentStyle={styles.content}>
      <Header>
        {{ matched: "You're matched!", answer: "We found a match!", waiting: "Almost there!", looking: "Buddy on the way!" }[step]}
      </Header>
      <Image
        source={require("../../../../assets/images/paper-plane.png")}
        style={styles.art}
        contentFit="contain"
        accessibilityLabel="Paper airplane flying away with hearts"
      />
      {matched ? (
        <Text style={styles.body} accessibilityLiveRegion="polite">
          You're reading <Text style={styles.strong}>“{request.bookTitle}”</Text> with{" "}
          <Text style={styles.strong}>{request.otherName}</Text> at {formatProposedAt(request.proposedAt)}.
          {"\n"}Say hi in the chat to plan the details.
        </Text>
      ) : proposed ? (
        <Text style={styles.body} accessibilityLiveRegion="polite">
          Read <Text style={styles.strong}>“{request.bookTitle}”</Text> with <Text style={styles.strong}>{them}</Text>{" "}
          at {formatProposedAt(request.proposedAt)}?
          {"\n"}
          {step === "answer"
            ? request.theirAccepted
              ? `${them} already accepted. Accept to set up the meetup.`
              : `You'll meet once you both accept.`
            : `You accepted. Waiting for ${them} to accept.`}
        </Text>
      ) : (
        <Text style={styles.body} accessibilityLiveRegion="polite">
          No one with this book is free at the same time nearby yet. We'll check again each time you open SamePage,
          or add more free time to widen your chances.
        </Text>
      )}
      <View style={styles.footer}>
        {step === "answer" ? (
          <View style={styles.answerRow}>
            <Button
              label="Accept"
              loading={busy === "accepted"}
              disabled={busy !== null}
              onPress={() => void answer("accepted")}
              style={styles.flex}
            />
            <Button
              label="Decline"
              variant="outline"
              loading={busy === "declined"}
              disabled={busy !== null}
              accessibilityHint="Pass, and look for a different reader"
              onPress={() => void answer("declined")}
              style={styles.flex}
            />
          </View>
        ) : null}
        {matched ? (
          <Button
            label={`Message ${request.otherName}`}
            icon="message-circle"
            onPress={() => router.replace({ pathname: "/buddies/chat/[id]", params: { id: request.id } })}
            style={{ alignSelf: "center" }}
          />
        ) : null}
        <Button
          label="Your Requests"
          variant={step === "looking" || step === "waiting" ? "primary" : "outline"}
          onPress={() => router.dismissTo("/buddies")}
          style={{ alignSelf: "center" }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 72, alignItems: "stretch" },
  art: { width: 214, height: 164, alignSelf: "center", marginTop: 56 },
  body: { ...type.body, color: colors.grey, textAlign: "center", marginTop: spacing.xl },
  strong: { fontFamily: fonts.semibold, color: colors.black },
  footer: { marginTop: 40, gap: spacing.md },
  answerRow: { flexDirection: "row", gap: spacing.md },
  flex: { flex: 1 },
});
