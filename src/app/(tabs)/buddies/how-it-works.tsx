/**
 * "How SamePage Works" — info/FAQ page (Severity 4 feedback: explain the
 * matching and meeting process). Opened from the (?) button on the
 * Reading Buddies screens.
 *
 * DRAFT COPY: edit these answers so they match how your team wants
 * matching to work.
 */
import { StyleSheet, Text, View } from "react-native";
import { TopBar } from "../../../components/Controls";
import { Screen } from "../../../components/Screen";
import { colors, fonts, spacing, type } from "../../../theme";

const FAQ = [
  {
    q: "How does matching work?",
    a: "When you request a buddy, we look for a reader who has the same book on their shelf, is free at the same time as you on this week's Calendar, and is within your meeting distance from Profile (virtual meetups skip the distance check). If several readers fit, the earliest time wins.",
  },
  {
    q: "What happens after I send a request?",
    a: "If someone fits, you'll see who and when, and you both choose Accept or Decline. Once you've both accepted, the meetup shows up under Reading Buddies on this tab and on Home. If no one fits yet, your request waits under Your Requests and we keep looking.",
  },
  {
    q: "How do I answer a match?",
    a: "Matches waiting for your answer show up under Requests. Tap Accept, or Decline to pass. If you decline, we look for a different reader for that request.",
  },
  {
    q: "Where do we meet?",
    a: "Once you've both accepted, you can chat in the app to plan the details. The chat closes 2 hours after the meetup starts.",
  },
  {
    q: "Why do I update my availability every week?",
    a: "Schedules change week to week, so your free time resets every Monday. Matching only uses this week's Calendar, so set it on the Calendar tab to be matched.",
  },
];

export default function HowItWorksScreen() {
  return (
    <Screen top={<TopBar title="How SamePage Works" />} contentStyle={styles.content}>
      {FAQ.map((item) => (
        <View key={item.q} style={styles.item}>
          <Text style={styles.q} accessibilityRole="header">
            {item.q}
          </Text>
          <Text style={styles.a}>{item.a}</Text>
        </View>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: spacing.lg, gap: spacing.xl },
  item: { gap: spacing.xs },
  q: { fontFamily: fonts.bold, fontSize: 17, color: colors.darkGreen },
  a: { ...type.body },
});
