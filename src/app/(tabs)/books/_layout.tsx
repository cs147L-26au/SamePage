/** Books tab stack: Your Shelf → To Be Read (View All) / Search (Add). */
import { Stack } from "expo-router/stack";

export default function BooksLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
