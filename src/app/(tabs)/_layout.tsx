/**
 * Bottom navigation bar (Figma "Navigation Bar").
 * Order matches the design: Profile, Calendar, Home, Books, Reading Buddies.
 *
 * Severity 3 feedback: every icon now has a text label underneath.
 * Books and Buddies are their own stacks (nested navigation).
 */
import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router/js-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePendingIncoming } from "../../data/AppDataContext";
import { colors, fonts } from "../../theme";

const ICON_SIZE = 26;

export default function TabsLayout() {
  const pending = usePendingIncoming().length;
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: colors.darkGreen,
          borderTopWidth: 0,
          // Taller than the default so the labels fit under the icons.
          height: 64 + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom + 6,
        },
        tabBarActiveTintColor: colors.white,
        tabBarInactiveTintColor: "rgba(255,255,255,0.72)",
        tabBarLabelStyle: {
          fontFamily: fonts.medium,
          fontSize: 11,
          marginTop: 2,
        },
        tabBarBadgeStyle: {
          backgroundColor: colors.red,
          color: colors.white,
          fontFamily: fonts.semibold,
          fontSize: 11,
        },
      }}
    >
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color }) => (
            <MaterialCommunityIcons
              name="account-circle-outline"
              size={ICON_SIZE + 2}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="availability"
        options={{
          title: "Calendar",
          tabBarAccessibilityLabel: "Calendar, set your free time this week",
          tabBarIcon: ({ color }) => (
            <Feather name="calendar" size={ICON_SIZE} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => (
            <Feather name="home" size={ICON_SIZE} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="books"
        options={{
          title: "Books",
          tabBarIcon: ({ color }) => (
            <Feather
              name="book-open"
              size={ICON_SIZE}
              color={color as string}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="buddies"
        options={{
          title: "Buddies",
          tabBarAccessibilityLabel: pending
            ? `Reading Buddies, ${pending} new request${pending === 1 ? "" : "s"}`
            : "Reading Buddies",
          tabBarBadge: pending || undefined,
          tabBarIcon: ({ color }) => (
            <Feather name="users" size={ICON_SIZE} color={color as string} />
          ),
        }}
      />
    </Tabs>
  );
}
