/**
 * Small accessibility helpers.
 *
 * Changes a sighted user sees instantly (a book being added, availability being
 * saved) have to be spoken too, otherwise a screen-reader user gets no
 * confirmation that anything happened (WCAG 4.1.3 Status Messages). Where the
 * status text stays on screen we use `accessibilityLiveRegion`; for changes that
 * only alter a control's label, we announce them with this helper.
 */
import { AccessibilityInfo, Platform } from "react-native";

/** Speak a short status message through VoiceOver / TalkBack. */
export function announce(message: string): void {
  if (!message) return;
  // iOS queues announcements made right after a state change more reliably
  // when they're deferred to the next tick.
  if (Platform.OS === "ios") {
    setTimeout(() => AccessibilityInfo.announceForAccessibility(message), 150);
  } else {
    AccessibilityInfo.announceForAccessibility(message);
  }
}
