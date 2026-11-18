/**
 * "Filter" dropdown from the Books Page 3 / Search Results mockups.
 * Opens a small card of options; tapping outside closes it.
 *
 * Accessibility: the trigger reports its expanded state and the current
 * selection, the menu is a real modal (so the rest of the screen is not
 * reachable while it's open), every option is 44pt tall, and the selected
 * option is marked with a check mark as well as bold text.
 */
import { Feather } from "@expo/vector-icons";
import { useRef, useState, type ComponentRef } from "react";
import { Modal, Pressable, StyleSheet, Text, View, type LayoutRectangle } from "react-native";
import { a11y, colors, fonts, radius, spacing } from "../theme";

export type FilterOption<T extends string> = { value: T; label: string };

export function FilterMenu<T extends string>({
  options,
  value,
  onChange,
  title = "Filter By",
}: {
  options: FilterOption<T>[];
  value: T | null;
  onChange: (v: T | null) => void;
  title?: string;
}) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<LayoutRectangle | null>(null);
  const anchorRef = useRef<ComponentRef<typeof View>>(null);
  const current = options.find((o) => o.value === value);

  const openMenu = () => {
    anchorRef.current?.measureInWindow((x: number, y: number, width: number, height: number) => {
      setAnchor({ x, y, width, height });
      setOpen(true);
    });
  };

  return (
    <>
      <View ref={anchorRef} collapsable={false}>
        <Pressable
          onPress={openMenu}
          accessible
          accessibilityRole="button"
          accessibilityLabel={current ? `Filter, sorted by ${current.label}` : "Filter"}
          accessibilityHint="Opens sorting options"
          accessibilityState={{ expanded: open }}
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.buttonText}>Filter</Text>
          <Feather name={open ? "chevron-up" : "chevron-down"} size={16} color={colors.white} importantForAccessibility="no" />
        </Pressable>
      </View>

      <Modal
        transparent
        visible={open}
        animationType="fade"
        onRequestClose={() => setOpen(false)}
        accessibilityViewIsModal
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setOpen(false)}
          accessibilityRole="button"
          accessibilityLabel="Close sorting options"
        />
        {anchor && (
          <View style={[styles.menu, { top: anchor.y + anchor.height + 6, left: anchor.x }]} accessibilityRole="menu">
            <Text style={styles.menuTitle} accessibilityRole="header">
              {title}
            </Text>
            {options.map((o) => {
              const selected = o.value === value;
              return (
                <Pressable
                  key={o.value}
                  onPress={() => {
                    onChange(selected ? null : o.value);
                    setOpen(false);
                  }}
                  accessible
                  accessibilityRole="menuitem"
                  accessibilityLabel={o.label}
                  accessibilityHint={selected ? "Turns this sorting off" : undefined}
                  accessibilityState={{ selected }}
                  style={({ pressed }) => [styles.option, pressed && { backgroundColor: "#EDEDED" }]}
                >
                  <Text style={[styles.optionText, selected && { fontFamily: fonts.semibold }]}>{o.label}</Text>
                  {selected ? <Feather name="check" size={16} color={colors.darkGreen} importantForAccessibility="no" /> : null}
                </Pressable>
              );
            })}
          </View>
        )}
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: colors.darkGreen,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: a11y.tapTarget,
  },
  buttonText: { color: colors.white, fontFamily: fonts.regular, fontSize: 16 },
  menu: {
    position: "absolute",
    width: 260,
    maxWidth: "92%",
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  menuTitle: { fontFamily: fonts.regular, fontSize: 13, color: colors.grey, paddingHorizontal: 16, paddingVertical: 6 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    paddingHorizontal: 16,
    paddingVertical: 12,
    minHeight: a11y.tapTarget,
  },
  optionText: { fontFamily: fonts.regular, fontSize: 15, color: colors.black, flexShrink: 1 },
});
