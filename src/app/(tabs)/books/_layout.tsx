/** Books tab stack: Your Shelf → To Be Read (View All) / Search (Add). */
import { Stack } from "expo-router/stack";

export const unstable_settings = { anchor: "index" };

export default function BooksLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
