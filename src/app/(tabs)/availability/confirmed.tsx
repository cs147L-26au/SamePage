/**
 * "Availability saved" confirmation (the dialog in the Figma hand-off, plus a
 * way back to Home).
 *
 * Shown after Confirm on the availability screen, whether this was the first
 * time the reader set their free time this week or an edit to it. It reads back
 * what was saved so there's no doubt it took, then offers the two things
 * someone wants next: go back and keep editing, or go Home.
 */
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "../../../components/Button";
import { BackButton, Card } from "../../../components/Controls";
import { Screen } from "../../../components/Screen";
import { useAppData } from "../../../data/AppDataContext";
import { summarizeAvailability, timeZoneLabel, totalFreeMinutes } from "../../../data/time";
import { colors, fonts, spacing, type } from "../../../theme";

export default function AvailabilityConfirmedScreen() {
  const router = useRouter();
  const { availability } = useAppData();
  const days = summarizeAvailability(availability);
  const hours = Math.round((totalFreeMinutes(availability) / 60) * 10) / 10;

  /** Leave the Calendar tab where it started and switch to Home. */
  const goHome = () => {
    if (router.canDismiss()) router.dismissAll();
    router.navigate("/");
  };

  const spoken = days.length
    ? `You selected the following free times this week: ${days.map((d) => `${d.day} ${d.ranges}`).join(", ")}`
    : "You haven't selected any free time this week yet.";

  return (
    <Screen top={<View style={styles.topBar}><BackButton label="Go back to editing your availability" /></View>} contentStyle={styles.content}>
      <Card style={styles.card}>
        <Text style={styles.heading} accessibilityRole="header">
          {days.length ? "You selected the following free times this week:" : "No free time selected yet"}
        </Text>

        <View style={styles.list} accessible accessibilityLabel={spoken}>
          {days.length ? (
            days.map((d) => (
              <Text key={d.day} style={styles.line}>
                <Text style={styles.day}>{d.day}</Text> {d.ranges}
              </Text>
            ))
          ) : (
            <Text style={styles.line}>Go back and tap the time blocks you're free to read.</Text>
          )}
        </View>

        {availability && days.length ? (
          <Text style={styles.meta}>
            {hours} hour{hours === 1 ? "" : "s"} in total · times shown in {timeZoneLabel(availability.timeZone)}
          </Text>
        ) : null}

        <Button
          label="OK"
          size="lg"
          onPress={() => router.back()}
          accessibilityLabel="OK, go back to editing your availability"
          style={styles.ok}
        />
      </Card>

      <Button
        label="Go to Home"
        icon="home"
        variant="outline"
        size="lg"
        onPress={goHome}
        accessibilityHint="Leaves your availability saved and opens the home screen"
        style={styles.home}
      />

      <Text style={styles.footnote}>
        Your availability resets every Monday, so come back next week to set it again.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topBar: { paddingHorizontal: spacing.screen, paddingTop: spacing.md },
  content: { paddingTop: spacing.xxl },
  card: { gap: spacing.md },
  heading: { ...type.subHeading },
  list: { gap: 4 },
  line: { ...type.body },
  day: { fontFamily: fonts.semibold },
  meta: { ...type.bodySmall, color: colors.grey },
  ok: { alignSelf: "stretch", marginTop: spacing.sm },
  home: { alignSelf: "stretch", marginTop: spacing.xl },
  footnote: { ...type.bodySmall, color: colors.grey, textAlign: "center", marginTop: spacing.xl },
});
