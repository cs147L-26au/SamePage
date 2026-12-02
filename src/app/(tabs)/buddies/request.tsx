/**
 * Request a Buddy form (Figma "Confirm Requests").
 *
 * Feedback applied:
 * - Short summary of your weekly availability instead of the dense grid,
 *   with an Edit button (Severity 3)
 * - "Where to Meet" section for meeting location preference (Severity 4)
 * - Book titles under covers (Severity 4)
 */
import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { BookTile, useTileWidth } from "../../../components/Books";
import { Button } from "../../../components/Button";
import { Chip, IconButton, InfoNote, TopBar } from "../../../components/Controls";
import { Screen } from "../../../components/Screen";
import { DisplayHeading, Header } from "../../../components/Text";
import { useAppData } from "../../../data/AppDataContext";
import { availabilitySummaryText, summarizeAvailability, timeZoneLabel } from "../../../data/time";
import { MEET_LABELS, type MeetPreference } from "../../../data/types";
import { colors, fonts, radius, spacing, type } from "../../../theme";

export default function RequestScreen() {
  const router = useRouter();
  const { shelf, availability, profile, sendRequest, saveProfile } = useAppData();
  const reading = shelf.filter((b) => b.status === "reading");
  const toBeRead = shelf.filter((b) => b.status === "tbr");
  const books = [...reading, ...toBeRead];
  const [bookKey, setBookKey] = useState<string | null>(null);
  const [meet, setMeet] = useState<MeetPreference>(profile.meetPreference);
  // "Where" is shared with Profile (peer feedback): it starts as your profile's
  // Where, follows it if that changes, and anything typed here is saved back to it.
  const [location, setLocation] = useState(profile.neighborhood);
  const [locationEdited, setLocationEdited] = useState(false);
  useEffect(() => {
    if (!locationEdited) setLocation(profile.neighborhood);
  }, [profile.neighborhood, locationEdited]);
  const syncLocationToProfile = () => {
    const where = location.trim();
    if (where && where !== profile.neighborhood) void saveProfile({ ...profile, neighborhood: where });
  };
  const [sending, setSending] = useState(false);
  const tileWidth = useTileWidth(4);

  const summary = summarizeAvailability(availability);
  const book = books.find((b) => b.key === bookKey) ?? null;
  const needsLocation = meet !== "virtual";
  const missing = !book
    ? "Choose a book to read together."
    : summary.length === 0
      ? "Add your free time for this week first."
      : needsLocation && !location.trim()
        ? "Add where you'd like to meet."
        : null;

  const submit = async () => {
    if (!book || missing) return;
    if (needsLocation) syncLocationToProfile();
    setSending(true);
    const created = await sendRequest({
      book: { key: book.key, title: book.title, coverId: book.coverId },
      meetPreference: meet,
      location: needsLocation ? location.trim() : "Video call",
      availabilitySummary: availabilitySummaryText(availability),
    });
    setSending(false);
    if (created) router.replace({ pathname: "/buddies/sent", params: { id: created.id } });
  };

  return (
    <Screen
      top={
        <TopBar
          right={
            <IconButton
              icon="help-circle"
              label="How SamePage works"
              hint="Explains matching, requests and meetups"
              onPress={() => router.push("/buddies/how-it-works")}
              size={28}
              color={colors.darkGreen}
            />
          }
        />
      }
      contentStyle={styles.content}
    >
      <Header>Request a Buddy</Header>

      {/* Choose a Book */}
      <DisplayHeading style={styles.section}>Choose a Book</DisplayHeading>
      {/* Peer feedback: testers only noticed the first few books, so the shelf is
          split into two labeled rows. Each row scrolls sideways and runs to the
          screen edge, so a cut-off cover shows there's more to see. */}
      {[
        { label: "Currently Reading", items: reading },
        { label: "To Be Read", items: toBeRead },
      ].map((row) => (
        <View key={row.label} style={styles.shelfRow}>
          <Text style={styles.rowLabel} accessibilityRole="header">
            {row.label}
            <Text style={styles.rowCount}>{`  ${row.items.length} book${row.items.length === 1 ? "" : "s"}`}</Text>
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.bleed}
            contentContainerStyle={styles.bookRow}
          >
            {row.items.length === 0 ? (
              <Text style={styles.rowEmpty}>No books here yet.</Text>
            ) : (
              row.items.map((b) => (
                <BookTile
                  key={b.key}
                  book={b}
                  width={tileWidth}
                  selected={bookKey === b.key}
                  onPress={() => setBookKey(bookKey === b.key ? null : b.key)}
                  accessibilityHint="Choose this book for your request"
                />
              ))
            )}
            {row.label === "To Be Read" ? (
              <View style={[styles.addBook, { height: tileWidth * 1.5 }]}>
                <IconButton
                  icon="plus-circle"
                  label="Add another book"
                  hint="Search for a book to add to your shelf"
                  onPress={() => router.push("/buddies/search")}
                />
              </View>
            ) : null}
          </ScrollView>
        </View>
      ))}
      {book ? (
        <Text style={styles.chosen} accessibilityLiveRegion="polite">
          Chosen: <Text style={styles.chosenTitle}>{book.title}</Text>
        </Text>
      ) : null}

      {/* Your Availability (summary) */}
      <View style={[styles.rowBetween, styles.section]}>
        <DisplayHeading>Your Availability</DisplayHeading>
        <Button
          label="Edit"
          icon="chevron-right"
          iconPosition="end"
          size="sm"
          onPress={() => router.push({ pathname: "/buddies/availability", params: { returnTo: "request" } })}
          accessibilityHint="Opens the calendar to change your free time, then brings you back here"
        />
      </View>
      {summary.length ? (
        <View style={styles.summary} accessible accessibilityLabel={`Your free time this week: ${availabilitySummaryText(availability)}`}>
          {summary.map((row) => (
            <View key={row.day} style={styles.summaryRow}>
              <Text style={styles.summaryDay}>{row.day}</Text>
              <Text style={styles.summaryText}>{row.ranges}</Text>
            </View>
          ))}
          {availability ? <Text style={styles.tz}>Times in {timeZoneLabel(availability.timeZone)}</Text> : null}
        </View>
      ) : (
        <InfoNote>You haven't added your free time for this week yet. Tap Edit to choose when you can read.</InfoNote>
      )}

      {/* Where to Meet */}
      <DisplayHeading style={styles.section}>Where to Meet</DisplayHeading>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel="Where to meet">
        {(Object.keys(MEET_LABELS) as MeetPreference[]).map((m) => (
          <Chip key={m} label={MEET_LABELS[m]} selected={meet === m} onPress={() => setMeet(m)} style={styles.chip} />
        ))}
      </View>
      {needsLocation ? (
        <View style={styles.locationField}>
          <Feather name="map-pin" size={18} color={colors.darkGreen} importantForAccessibility="no" />
          <TextInput
            value={location}
            onChangeText={(t) => {
              setLocation(t);
              setLocationEdited(true);
            }}
            onBlur={syncLocationToProfile}
            placeholder="Neighborhood or place, e.g. Coupa Cafe"
            placeholderTextColor={colors.grey}
            style={styles.locationInput}
            accessibilityLabel="Where you'd like to meet"
            accessibilityHint="Also updates the Where on your profile"
            returnKeyType="done"
          />
        </View>
      ) : null}
      {needsLocation ? (
        <Text style={styles.syncNote}>Same as the Where on your profile. Changing it here updates both.</Text>
      ) : (
        <Text style={styles.virtualNote}>You'll get a video call link once a buddy accepts.</Text>
      )}

      <View style={styles.footer}>
        {missing ? (
          <Text style={styles.missing} accessibilityLiveRegion="polite" accessibilityRole="alert">
            {missing}
          </Text>
        ) : null}
        <Button
          label="Request a Buddy"
          size="lg"
          onPress={() => void submit()}
          disabled={missing !== null}
          loading={sending}
          style={{ alignSelf: "center" }}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 0 },
  section: { marginTop: spacing.xl, marginBottom: spacing.md },
  shelfRow: { marginBottom: spacing.md },
  rowLabel: { fontFamily: fonts.semibold, fontSize: 16, color: colors.black, marginBottom: spacing.sm },
  rowCount: { fontFamily: fonts.regular, fontSize: 14, color: colors.grey },
  // Cancel the screen's side margin so the row scrolls edge to edge.
  bleed: { marginHorizontal: -spacing.screen },
  bookRow: { gap: spacing.md, alignItems: "flex-start", paddingTop: 4, paddingHorizontal: spacing.screen },
  rowEmpty: { ...type.bodySmall, color: colors.grey, paddingVertical: spacing.sm },
  chosen: { ...type.bodySmall, color: colors.grey, marginTop: spacing.xs },
  chosenTitle: { fontFamily: fonts.semibold, color: colors.darkGreen },
  addBook: { justifyContent: "center", paddingHorizontal: spacing.sm },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  summary: {
    borderWidth: 1,
    borderColor: colors.black,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  summaryRow: { flexDirection: "row", gap: spacing.md },
  summaryDay: { fontFamily: fonts.bold, fontSize: 16, color: colors.darkGreen, width: 40 },
  summaryText: { fontFamily: fonts.regular, fontSize: 16, color: colors.black, flex: 1 },
  tz: { ...type.bodySmall, color: colors.grey, marginTop: 2 },
  chips: { flexDirection: "row", gap: spacing.sm },
  chip: { flex: 1, minWidth: 0 },
  locationField: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.darkGreen,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
    minHeight: 44,
    paddingVertical: 4,
  },
  locationInput: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.black, paddingVertical: 0 },
  syncNote: { ...type.caption, color: colors.grey, marginTop: 6 },
  virtualNote: { ...type.bodySmall, color: colors.grey, marginTop: spacing.md },
  footer: { marginTop: spacing.xxl, gap: spacing.sm },
  missing: { ...type.bodySmall, color: colors.grey, textAlign: "center" },
});
