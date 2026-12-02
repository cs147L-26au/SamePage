/** Reading Buddies tab stack: hub → request form (→ book search, → edit availability) → sent confirmation, plus How It Works. */
import { Stack } from "expo-router/stack";

export const unstable_settings = { anchor: "index" };

export default function BuddiesLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="request" />
      <Stack.Screen name="search" />
      <Stack.Screen name="availability" />
      <Stack.Screen name="chat/[id]" />
      <Stack.Screen name="sent" options={{ gestureEnabled: false }} />
      <Stack.Screen name="how-it-works" options={{ presentation: "modal" }} />
    </Stack>
  );
}
