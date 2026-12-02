/**
 * Rules for match chats: a chat opens when two readers are matched and closes
 * (and its messages are deleted) 2 hours after the meetup time.
 */
import type { BuddyRequest } from "./types";

/** How long after the meetup starts the chat stays open. */
export const CHAT_HOURS_AFTER_MEETUP = 2;

/** When this match's chat closes, or null if it has no meetup time. */
export function chatClosesAt(r: BuddyRequest): Date | null {
  if (!r.proposedAt) return null;
  return new Date(new Date(r.proposedAt).getTime() + CHAT_HOURS_AFTER_MEETUP * 60 * 60 * 1000);
}

/** A chat is open for accepted matches until 2 hours after the meetup. */
export function isChatOpen(r: BuddyRequest, now: Date = new Date()): boolean {
  const closes = chatClosesAt(r);
  return r.status === "accepted" && closes !== null && now < closes;
}

/** Demo buddies' replies (Wizard of Oz), used in order. */
const CANNED_REPLIES = [
  "Hi! So glad we matched. I just started it too, so no spoilers please!",
  "That works for me. See you then!",
  "Sounds good! I'll bring my copy.",
  "Can't wait to talk about it!",
];

/** The demo buddy's reply to your nth message (0-based). */
export function cannedReply(n: number): string {
  return CANNED_REPLIES[Math.min(n, CANNED_REPLIES.length - 1)];
}
