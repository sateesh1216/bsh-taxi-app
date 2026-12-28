import type { ReactNode } from "react";
import { Image, ImageBackground, Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { GlassCard } from "./GlassCard";
import { img } from "../data/images";
import type { Fact, Place } from "../data/site";
import { colors } from "../theme/colors";
import { fonts } from "../theme/fonts";

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ marginTop: 24 }}>
      <Text style={s.h2}>{title}</Text>
      {children}
    </View>
  );
}

export const Body = ({ children }: { children: string }) => <Text style={s.body}>{children}</Text>;

export function Bullets({ items }: { items: string[] }) {
  return (
    <View style={{ gap: 9 }}>
      {items.map((t, i) => (
        <View key={i} style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
          <Ionicons name="checkmark-circle" size={17} color={colors.success} style={{ marginTop: 2 }} />
          <Text style={[s.body, { flex: 1 }]}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

export function FactGrid({ facts }: { facts: Fact[] }) {
  return (
    <View style={s.grid}>
      {facts.map((f) => (
        <GlassCard key={f.label} r={14} style={{ width: "48.5%", padding: 13 }}>
          <Text style={s.factLabel}>{f.label.toUpperCase()}</Text>
          <Text style={s.factValue}>{f.value}</Text>
        </GlassCard>
      ))}
    </View>
  );
}

export function PlaceRow({ p }: { p: Place }) {
  const src = img(p.image);
  return (
    <GlassCard r={18}>
      {src ? <Image source={src} style={s.placeImg} accessibilityLabel={p.imageAlt ?? p.name} /> : null}
      <View style={{ padding: 14, gap: 5 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <Text style={[s.placeName, { flex: 1 }]}>{p.name}</Text>
          {p.tag ? <Text style={s.tag}>{p.tag}</Text> : null}
        </View>
        {p.description ? <Text style={s.body}>{p.description}</Text> : null}
      </View>
    </GlassCard>
  );
}

type CardProps = { title: string; subtitle?: string; image?: string; onPress: () => void; height?: number };

/** Photo card with Deep Navy overlay and circular action arrow matching the Home screen. */
export function ImageCard({ title, subtitle, image, onPress, height = 160 }: CardProps) {
  const src = img(image);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={[s.card, { height }]}>
      {src ? <ImageBackground source={src} style={StyleSheet.absoluteFill} resizeMode="cover" /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.deepNavy }]} />}
      <LinearGradient
        colors={["rgba(8,43,89,0.06)", "rgba(8,43,89,0.34)", "rgba(8,43,89,0.92)"]}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={s.cardRow}>
        <View style={s.cardText}>
          <Text style={s.cardTitle} accessibilityRole="header">{title}</Text>
          {subtitle ? <Text style={s.cardSub} numberOfLines={2}>{subtitle}</Text> : null}
        </View>
        <View style={s.arrowCircle}>
          <Ionicons name="arrow-forward" size={14} color={colors.deepNavy} />
        </View>
      </View>
    </Pressable>
  );
}

export function Pill({ children }: { children: string }) {
  return <Text style={s.pill}>{children}</Text>;
}

const s = StyleSheet.create({
  h2: { fontFamily: fonts.bold, fontSize: 19, color: colors.deepNavy, marginBottom: 10 },
  body: { fontFamily: fonts.body, fontSize: 14, lineHeight: 21, color: colors.textMuted },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, justifyContent: "space-between" },
  factLabel: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.3, color: colors.royalBlue },
  factValue: { marginTop: 4, fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy },
  placeImg: { width: "100%", height: 150 },
  placeName: { fontFamily: fonts.bold, fontSize: 16.5, color: colors.deepNavy },
  tag: { fontFamily: fonts.bold, fontSize: 11, color: colors.deepNavy, backgroundColor: colors.gold, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10, overflow: "hidden" },
  card: { borderRadius: 18, overflow: "hidden", borderWidth: 1, borderColor: colors.glassBorder, justifyContent: "flex-end" },
  cardRow: { padding: 14, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 10 },
  cardText: { flex: 1 },
  cardTitle: {
    fontFamily: fonts.bold,
    fontSize: 17,
    lineHeight: 22,
    color: "#FFFFFF",
    textShadowColor: "rgba(8,43,89,0.55)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  cardSub: {
    marginTop: 3,
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: "#DCE8FF",
  },
  arrowCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  pill: { alignSelf: "flex-start", fontFamily: fonts.bold, fontSize: 12, color: colors.royalBlue, borderWidth: 1, borderColor: colors.royalBlue, backgroundColor: "#EBF3FF", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, overflow: "hidden" },
});
