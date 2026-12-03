/** Shelf tab stack: Your Shelf → a section's full list (To Be Read, Currently Reading, Finished) / Search (Add). */
import { Stack } from "expo-router/stack";

export const unstable_settings = { anchor: "index" };

export default function BooksLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
