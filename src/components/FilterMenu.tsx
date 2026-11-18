/**
 * "Filter ▾" dropdown from the Books Page 3 / Search Results mockups.
 * Opens a small card of options; tapping outside closes it.
 */
import { Feather } from "@expo/vector-icons";
import { useRef, useState, type ComponentRef } from "react";
import { Modal, Pressable, StyleSheet, Text, View, type LayoutRectangle } from "react-native";
import { colors, fonts, radius, spacing } from "../theme";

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
          accessibilityRole="button"
          accessibilityLabel={current ? `Filter: ${current.label}` : "Filter"}
          accessibilityHint="Opens sorting options"
          accessibilityState={{ expanded: open }}
          style={({ pressed }) => [styles.button, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.buttonText}>Filter</Text>
          <Feather name={open ? "chevron-up" : "chevron-down"} size={16} color={colors.white} />
        </Pressable>
      </View>

      <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Close menu" />
        {anchor && (
          <View style={[styles.menu, { top: anchor.y + anchor.height + 6, left: anchor.x }]} accessibilityRole="menu">
            <Text style={styles.menuTitle}>{title}</Text>
            {options.map((o) => {
              const selected = o.value === value;
              return (
                <Pressable
                  key={o.value}
                  onPress={() => {
                    onChange(selected ? null : o.value);
                    setOpen(false);
                  }}
                  accessibilityRole="menuitem"
                  accessibilityState={{ selected }}
                  style={({ pressed }) => [styles.option, pressed && { backgroundColor: "#F3F3F3" }]}
                >
                  <Text style={[styles.optionText, selected && { fontFamily: fonts.semibold }]}>{o.label}</Text>
                  {selected ? <Feather name="check" size={16} color={colors.darkGreen} /> : null}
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
    gap: 4,
    backgroundColor: colors.darkGreen,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    height: 30,
  },
  buttonText: { color: colors.white, fontFamily: fonts.regular, fontSize: 16 },
  menu: {
    position: "absolute",
    width: 250,
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  menuTitle: { fontFamily: fonts.regular, fontSize: 12, color: colors.grey, paddingHorizontal: 16, paddingVertical: 6 },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  optionText: { fontFamily: fonts.regular, fontSize: 14, color: colors.black },
});
