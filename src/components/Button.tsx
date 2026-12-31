import { useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View, type ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { ShimmerOverlay } from "./Motion";
import { colors, radius } from "../theme/colors";
import { fonts } from "../theme/fonts";

type Props = {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "gold" | "success" | "glass" | "outline" | "fleet";
  style?: ViewStyle;
  disabled?: boolean;
};

/** 50px high pill button with bouncy spring press feedback and subtle shimmer sweep. */
export function Button({ label, onPress, variant = "primary", style, disabled }: Props) {
  const [scale] = useState(() => new Animated.Value(1));
  const primary = variant === "primary";
  const gold = variant === "gold";
  const success = variant === "success";
  const fleet = variant === "fleet";
  const textColor =
    primary || success
      ? "#FFFFFF"
      : gold
      ? colors.deepNavy
      : fleet
      ? colors.royalBlue
      : variant === "outline"
      ? colors.royalBlue
      : colors.deepNavy;

  const animate = (to: number, bouncy = false) => {
    Animated.spring(scale, {
      toValue: to,
      friction: bouncy ? 5 : 7,
      tension: bouncy ? 210 : 200,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View style={[{ transform: [{ scale }] }, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: !!disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => !disabled && animate(0.945)}
        onPressOut={() => animate(1, true)}
        style={({ pressed }) => [
          styles.base,
          variant === "glass" && styles.glass,
          variant === "outline" && styles.outline,
          fleet && styles.fleet,
          gold && styles.gold,
          success && styles.success,
          { opacity: disabled ? 0.5 : pressed ? 0.92 : 1 },
        ]}
      >
        {primary && <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.royalBlue }]} />}
        {primary && !disabled && <ShimmerOverlay interval={4200} />}
        {gold && <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.gold }]} />}
        {gold && !disabled && <ShimmerOverlay interval={3000} />}
        {success && <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.success }]} />}
        {success && !disabled && <ShimmerOverlay interval={4600} />}
        {fleet && <LinearGradient colors={["#EBF3FF", "#DCEAFF"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />}
        <Text style={[styles.text, { color: textColor }]}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 50, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: 14, paddingVertical: 8, overflow: "hidden" },
  glass: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: colors.glassBorder },
  outline: { backgroundColor: "#FFFFFF", borderWidth: 1.5, borderColor: colors.royalBlue },
  fleet: { borderWidth: 1, borderColor: "#C7DAFF" },
  gold: { shadowColor: colors.gold, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.25, shadowRadius: 8, elevation: 3 },
  success: { shadowColor: colors.success, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 6, elevation: 2 },
  text: { fontFamily: fonts.bold, fontSize: 14.5, textAlign: "center" },
});
