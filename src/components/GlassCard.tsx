import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, radius } from "../theme/colors";

type Props = { children: ReactNode; style?: StyleProp<ViewStyle>; strong?: boolean; r?: number };

/** Crisp white elevated card matching the BSH Home screen style. */
export function GlassCard({ children, style, strong, r = radius.lg }: Props) {
  return (
    <View style={[styles.wrap, { borderRadius: r, backgroundColor: strong ? colors.glassStrong : colors.glass }, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.glassBorder,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
});
