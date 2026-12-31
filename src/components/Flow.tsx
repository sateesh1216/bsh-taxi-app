import { useEffect, useState, type ReactNode } from "react";
import { Keyboard, Platform, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../theme/colors";
import { fonts } from "../theme/fonts";

/** Three-step progress: Trip, Car, Confirm. */
export function Stepper({ step, labels, dark = false }: { step: number; labels: string[]; dark?: boolean }) {
  return (
    <View style={s.stepper} accessibilityLabel={`Step ${step} of ${labels.length}: ${labels[step - 1]}`}>
      {labels.map((l, i) => {
        const n = i + 1;
        const done = n < step;
        const on = n === step;
        return (
          <View key={l} style={s.stepItem}>
            <View
              style={[
                s.bar,
                dark && { backgroundColor: "rgba(255,255,255,0.22)" },
                (done || on) && { backgroundColor: colors.gold },
              ]}
            />
            <Text
              style={[
                s.stepLabel,
                dark && { color: "#BBD0EF" },
                on && { color: dark ? "#FFFFFF" : colors.deepNavy, fontFamily: fonts.bold },
              ]}
            >
              {n}. {l}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** Clean elevated action bar at the bottom of the booking flow. */
export function BottomBar({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [kbOpen, setKbOpen] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const s1 = Keyboard.addListener(showEvent, () => setKbOpen(true));
    const s2 = Keyboard.addListener(hideEvent, () => setKbOpen(false));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  if (kbOpen) return null;

  return (
    <View style={[s.bar2, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={s.row}>{children}</View>
    </View>
  );
}

const s = StyleSheet.create({
  stepper: { flexDirection: "row", gap: 8, marginTop: 14 },
  stepItem: { flex: 1, gap: 6 },
  bar: { height: 4, borderRadius: 2, backgroundColor: "#DCE6F5" },
  stepLabel: { fontFamily: fonts.semibold, fontSize: 12, color: colors.textMuted },
  bar2: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: colors.glassBorder,
    paddingTop: 12,
    paddingHorizontal: 18,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 10,
  },
  row: { flexDirection: "row", gap: 10, alignItems: "center" },
});
