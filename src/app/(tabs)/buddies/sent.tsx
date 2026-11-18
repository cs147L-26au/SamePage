/**
 * Confirmation after sending a request (Figma "Confirmed Request").
 *
 * The illustration was cropped from a Figma screenshot. For a sharper image,
 * export the paper plane group from Figma at 3x and replace
 * assets/images/paper-plane.png.
 */
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "../../../components/Button";
import { Screen } from "../../../components/Screen";
import { Header } from "../../../components/Text";
import { colors, spacing, type } from "../../../theme";

export default function SentScreen() {
  const router = useRouter();
  return (
    <Screen scroll={false} contentStyle={styles.content}>
      <Header>Buddy on the way!</Header>
      <Image
        source={require("../../../../assets/images/paper-plane.png")}
        style={styles.art}
        contentFit="contain"
        accessibilityLabel="Paper airplane flying away with hearts"
      />
      <Text style={styles.body}>We'll let you know when a reader with matching free time accepts.</Text>
      <View style={styles.footer}>
        <Button label="Your Requests" onPress={() => router.dismissTo("/buddies")} style={{ alignSelf: "center" }} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 72, alignItems: "stretch" },
  art: { width: 214, height: 164, alignSelf: "center", marginTop: 56 },
  body: { ...type.body, color: colors.grey, textAlign: "center", marginTop: spacing.xl },
  footer: { marginTop: 48 },
});
