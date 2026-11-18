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
    a: "When you request a buddy, we look for readers who have the same book on their shelf, whose free time overlaps with yours this week, and who want to meet the same way you do (in person, virtual or either).",
  },
  {
    q: "What happens after I send a request?",
    a: "Your request appears under Your Requests while we look for a match. When a reader accepts, the meetup shows up under Reading Buddies on this tab and on Home.",
  },
  {
    q: "How do I answer someone else's request?",
    a: "Requests from other readers show up under Requests. Tap Accept to add the meetup to your Reading Buddies, or Decline to remove it.",
  },
  {
    q: "Where do we meet?",
    a: "For in-person meetups you'll meet at the place in the request, like a cafe or library near you. For virtual meetups you'll get a video call link once both of you accept.",
  },
  {
    q: "Why do I update my availability every week?",
    a: "Schedules change week to week, so your free time resets every Monday. Set it on the Calendar tab so buddies only see times that still work for you.",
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
