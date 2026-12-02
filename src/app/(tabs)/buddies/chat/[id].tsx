/**
 * Chat with a matched reading buddy.
 *
 * - Opens once two readers are matched, to plan the meetup.
 * - Closes 2 hours after the meetup time; its messages are then deleted
 *   (src/data/chat.ts).
 * - Checks for new messages every few seconds while it's open.
 * - Demo buddies (Maria, Jordan, Priya) send a short canned reply a moment
 *   after you write (Wizard of Oz), so testers see a two-way conversation.
 */
import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { InfoNote, TopBar } from "../../../../components/Controls";
import { useAppData } from "../../../../data/AppDataContext";
import { cannedReply, chatClosesAt, isChatOpen } from "../../../../data/chat";
import * as repo from "../../../../data/repository";
import { DEMO_READER_IDS } from "../../../../data/seed";
import { formatProposedAt } from "../../../../data/time";
import type { ChatMessage } from "../../../../data/types";
import { announce } from "../../../../lib/a11y";
import { getCurrentUserId } from "../../../../lib/supabase";
import { colors, fonts, radius, spacing, type } from "../../../../theme";

const POLL_MS = 3000;
const REPLY_DELAY_MS = 2000;

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { requests } = useAppData();
  const match = requests.find((r) => r.id === id);
  const me = getCurrentUserId();
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<ComponentRef<typeof FlatList<ChatMessage>>>(null);
  const open = match ? isChatOpen(match) : false;

  const refresh = useCallback(async () => {
    if (!id) return;
    try {
      setMessages(await repo.listMessages(id));
      setError(null);
    } catch {
      setError("Couldn't load messages. Check your connection.");
    }
  }, [id]);

  // Load now, then check for new messages every few seconds while the chat is open.
  useEffect(() => {
    if (!open) return;
    void refresh();
    const timer = setInterval(() => void refresh(), POLL_MS);
    return () => clearInterval(timer);
  }, [open, refresh]);

  // A closed chat's messages are deleted.
  useEffect(() => {
    if (match && !open) void repo.deleteMessages([match.id]).catch(() => {});
  }, [match, open]);

  const send = async () => {
    const body = text.trim();
    if (!body || !match || sending) return;
    setSending(true);
    try {
      await repo.sendMessage(match.id, body);
      setText("");
      await refresh();
      // Wizard of Oz: demo buddies answer with a canned reply.
      if (match.otherId && DEMO_READER_IDS.has(match.otherId)) {
        const mine = (messages ?? []).filter((m) => m.sender === me).length; // messages before this one
        const buddyId = match.otherId;
        setTimeout(() => {
          void repo
            .sendMessage(match.id, cannedReply(mine), buddyId)
            .then(refresh)
            .then(() => announce(`New message from ${match.otherName ?? "your buddy"}`))
            .catch(() => {});
        }, REPLY_DELAY_MS);
      }
    } catch {
      setError("Couldn't send. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  };

  const name = match?.otherName ?? "your buddy";
  const closes = match ? chatClosesAt(match) : null;

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right", "bottom"]}>
      <TopBar title={`Chat with ${name}`} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 8 : 0}
      >
        {!match ? (
          <Text style={styles.closed}>This chat isn't available.</Text>
        ) : !open ? (
          <View style={styles.closedBox}>
            <Feather name="check-circle" size={28} color={colors.darkGreen} />
            <Text style={styles.closed} accessibilityRole="header">
              This chat has closed
            </Text>
            <Text style={styles.closedBody}>
              Chats disappear 2 hours after your meetup. We hope you enjoyed reading “{match.bookTitle}” with {name}!
            </Text>
          </View>
        ) : (
          <>
            <InfoNote style={styles.banner}>
              {`Plan your meetup for “${match.bookTitle}”: ${formatProposedAt(match.proposedAt)}, ${
                match.meetPreference === "virtual" ? "video call" : match.location || "place to be decided"
              }. This chat disappears ${closes ? `at ${timeLabel(closes.toISOString())} on ${closes.getMonth() + 1}/${closes.getDate()}` : "after your meetup"}.`}
            </InfoNote>

            {messages === null ? (
              <ActivityIndicator style={styles.flex} color={colors.darkGreen} accessibilityLabel="Loading messages" />
            ) : (
              <FlatList
                ref={listRef}
                data={messages}
                keyExtractor={(m) => m.id}
                style={styles.flex}
                contentContainerStyle={styles.list}
                onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
                ListEmptyComponent={<Text style={styles.empty}>Say hi to {name} and plan the details!</Text>}
                renderItem={({ item }) => {
                  const mine = item.sender === me;
                  return (
                    <View
                      style={[styles.bubbleRow, mine ? styles.rowMine : styles.rowTheirs]}
                      accessible
                      accessibilityLabel={`${mine ? "You" : name}, ${timeLabel(item.createdAt)}: ${item.body}`}
                    >
                      <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                        <Text style={[styles.bubbleText, mine && { color: colors.white }]}>{item.body}</Text>
                      </View>
                      <Text style={styles.time}>{timeLabel(item.createdAt)}</Text>
                    </View>
                  );
                }}
              />
            )}

            {error ? (
              <Text style={styles.error} accessibilityRole="alert">
                {error}
              </Text>
            ) : null}

            <View style={styles.inputRow}>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder={`Message ${name}`}
                placeholderTextColor={colors.grey}
                style={styles.input}
                multiline
                maxLength={1000}
                accessibilityLabel={`Message ${name}`}
              />
              <Pressable
                onPress={() => void send()}
                disabled={!text.trim() || sending}
                accessibilityRole="button"
                accessibilityLabel="Send message"
                accessibilityState={{ disabled: !text.trim() || sending }}
                hitSlop={6}
                style={[styles.send, (!text.trim() || sending) && { opacity: 0.4 }]}
              >
                <Feather name="send" size={20} color={colors.white} />
              </Pressable>
            </View>
          </>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.white },
  flex: { flex: 1 },
  banner: { marginHorizontal: spacing.screen, marginBottom: spacing.sm },
  list: { paddingHorizontal: spacing.screen, paddingVertical: spacing.md, gap: spacing.sm, flexGrow: 1 },
  empty: { ...type.body, color: colors.grey, textAlign: "center", marginTop: spacing.xxl },
  bubbleRow: { maxWidth: "80%" },
  rowMine: { alignSelf: "flex-end", alignItems: "flex-end" },
  rowTheirs: { alignSelf: "flex-start", alignItems: "flex-start" },
  bubble: { borderRadius: 16, paddingHorizontal: 14, paddingVertical: 9 },
  bubbleMine: { backgroundColor: colors.darkGreen, borderBottomRightRadius: 4 },
  bubbleTheirs: { backgroundColor: colors.pill, borderBottomLeftRadius: 4 },
  bubbleText: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 22, color: colors.black },
  time: { ...type.caption, marginTop: 2 },
  error: { ...type.bodySmall, color: colors.red, paddingHorizontal: spacing.screen },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.hairline,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    borderRadius: radius.lg,
    backgroundColor: colors.pill,
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 11,
    fontFamily: fonts.regular,
    fontSize: 16,
    color: colors.black,
  },
  send: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.darkGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  closedBox: { alignItems: "center", gap: spacing.sm, padding: spacing.screen, marginTop: spacing.xxl },
  closed: { ...type.subHeading, textAlign: "center" },
  closedBody: { ...type.body, color: colors.grey, textAlign: "center" },
});
