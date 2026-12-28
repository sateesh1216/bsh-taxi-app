import { Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { FadeInView } from "./Motion";
import { colors } from "../theme/colors";
import { fonts } from "../theme/fonts";

export function Header({ title, eyebrow, subtitle }: { title: string; eyebrow?: string; subtitle?: string }) {
  return (
    <FadeInView duration={320} distance={10}>
      <LinearGradient
        colors={[colors.deepNavy, "#0B3A75"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.banner}
      >
        <View pointerEvents="none" style={s.glow} />
        <View style={s.topRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
            style={s.back}
          >
            <Ionicons name="chevron-back" size={21} color="#FFFFFF" />
          </Pressable>
          {eyebrow ? (
            <View style={s.eyebrowPill}>
              <Text style={s.eyebrow}>{eyebrow}</Text>
            </View>
          ) : null}
        </View>
        <Text style={s.title}>{title}</Text>
        {subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}
      </LinearGradient>
    </FadeInView>
  );
}

const s = StyleSheet.create({
  banner: {
    borderRadius: 22,
    padding: 18,
    marginBottom: 18,
    overflow: "hidden",
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 5,
  },
  glow: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(33,165,232,0.18)",
    right: -40,
    top: -45,
  },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  back: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.24)",
  },
  eyebrowPill: {
    backgroundColor: "rgba(255,184,0,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,184,0,0.4)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 1.4, color: colors.gold },
  title: { marginTop: 14, fontFamily: fonts.heading, fontSize: 28, lineHeight: 33, color: "#FFFFFF" },
  subtitle: { marginTop: 5, fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: "#D4E3FA" },
});
