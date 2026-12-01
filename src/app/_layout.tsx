/**
 * Root layout: loads fonts, keeps the splash screen up until they're ready,
 * shows Log In / Sign Up when no one is signed in, provides app data for the
 * signed-in reader, and shows a retry screen if the first load fails.
 */
import { InstrumentSerif_400Regular } from "@expo-google-fonts/instrument-serif";
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from "@expo-google-fonts/inter";
import { useFonts } from "expo-font";
import { Stack } from "expo-router/stack";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, type ReactNode } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthScreen } from "../components/AuthScreen";
import { Button } from "../components/Button";
import { AppDataProvider, useAppData } from "../data/AppDataContext";
import { AuthProvider, useAuth } from "../data/AuthContext";
import { colors, type } from "../theme";

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    InstrumentSerif_400Regular,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const ready = fontsLoaded || fontError !== null;

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <AuthProvider>
        <AuthGate />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

/** Log In / Sign Up until someone is signed in; then the app, loaded fresh for that reader. */
function AuthGate() {
  const auth = useAuth();
  if (!auth.ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.darkGreen} accessibilityLabel="Loading" />
      </View>
    );
  }
  if (auth.needsLogin) return <AuthScreen />;
  return (
    // key: switching accounts starts the app data over for the new reader.
    <AppDataProvider key={auth.userId}>
      <DataGate>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
        </Stack>
      </DataGate>
    </AppDataProvider>
  );
}

/** Spinner on first load; friendly retry if the database can't be reached. */
function DataGate({ children }: { children: ReactNode }) {
  const { loadState, loadError, reload, profile } = useAppData();
  const { email, logOut } = useAuth();
  const firstLoad = profile.id === "";

  if (firstLoad && loadState === "loading") {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.darkGreen} accessibilityLabel="Loading your shelf" />
      </View>
    );
  }
  if (firstLoad && loadState === "error") {
    return (
      <View style={styles.center}>
        <Text style={[type.subHeading, styles.text]} accessibilityRole="header">
          We couldn't load SamePage
        </Text>
        <Text style={[type.body, styles.text, { color: colors.grey }]}>
          Check your internet connection and try again.
          {loadError ? `\n\n(${loadError})` : ""}
        </Text>
        <Button label="Try Again" onPress={() => void reload()} style={{ alignSelf: "center" }} />
        {email ? (
          <Button label="Log Out" variant="outline" onPress={() => void logOut()} style={{ alignSelf: "center" }} />
        ) : null}
      </View>
    );
  }
  return <>{children}</>;
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: 36, gap: 16, backgroundColor: colors.white },
  text: { textAlign: "center" },
});
