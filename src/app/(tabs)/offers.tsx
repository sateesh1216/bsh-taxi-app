import { Share, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { Screen } from "../../components/Screen";
import { GlassCard } from "../../components/GlassCard";
import { Button } from "../../components/Button";
import { FadeInView } from "../../components/Motion";
import { whatsappSupport } from "../../lib/contact";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

const OFFER_CATEGORIES = [
  { icon: "car-sport" as const, title: "Local rides", detail: "Ask our team about current local taxi packages.", type: "local", bg: "#EBF3FF", iconColor: colors.royalBlue },
  { icon: "airplane" as const, title: "Airport transfers", detail: "Check availability and current airport transfer pricing.", type: "airport", bg: "#FFF4DB", iconColor: "#E89600" },
  { icon: "git-branch-outline" as const, title: "Outstation trips", detail: "Request a one-way or round-trip quote for your route.", type: "outstation", bg: "#E8F8F0", iconColor: colors.success },
  { icon: "map" as const, title: "Tour packages", detail: "Ask about sightseeing packages and vehicle options.", type: "tour", bg: "#F1EEFF", iconColor: "#5E4AE3" },
];

export default function Offers() {
  return (
    <Screen>
      <FadeInView duration={340} distance={10}>
        <LinearGradient colors={[colors.deepNavy, "#0B3A75"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
          <View pointerEvents="none" style={s.heroGlow} />
          <View style={s.eyebrowPill}>
            <Text style={s.eyebrow}>BSH TAXI SERVICES</Text>
          </View>
          <Text style={s.title}>Offers & trip ideas</Text>
          <Text style={s.intro}>Looking for a good deal? Contact our team for the latest available prices and offers. Any discount will be confirmed by BSH Taxi before booking.</Text>
          <View style={s.featureBox}>
            <View style={s.featureHead}>
              <View style={s.featureIcon}><Ionicons name="pricetag" size={20} color={colors.deepNavy} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.featureTitle}>Ask about current offers</Text>
                <Text style={s.featureCopy}>Share your route, date and vehicle for today's best fare.</Text>
              </View>
            </View>
            <Button
              label="Check offers on WhatsApp"
              variant="success"
              onPress={() => whatsappSupport("Hi BSH Taxi Services! Please share the current offers and best available fare for my trip.")}
            />
          </View>
        </LinearGradient>
      </FadeInView>

      <Text style={s.sectionTitle}>Explore booking options</Text>
      <View style={{ gap: 10 }}>
        {OFFER_CATEGORIES.map((item, idx) => (
          <FadeInView key={item.type} delay={80 + idx * 55} distance={12}>
            <GlassCard style={s.item}>
              <View style={[s.icon, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon} size={21} color={item.iconColor} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.itemTitle}>{item.title}</Text>
                <Text style={s.copy}>{item.detail}</Text>
              </View>
              <Button label="Book" variant="primary" onPress={() => router.push(`/book?type=${item.type}`)} style={{ minHeight: 40, paddingHorizontal: 16 }} />
            </GlassCard>
          </FadeInView>
        ))}
      </View>

      <GlassCard style={s.share}>
        <View style={s.shareHead}>
          <View style={s.shareIcon}><Ionicons name="share-social-outline" size={20} color={colors.royalBlue} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.itemTitle}>Share BSH Taxi</Text>
            <Text style={s.copy}>Recommend our taxi service to friends and family.</Text>
          </View>
        </View>
        <Button label="Share app" variant="gold" onPress={() => Share.share({ message: "Need a taxi in Vizag? Contact BSH Taxi Services for local, airport, outstation and tour bookings." })} />
      </GlassCard>
    </Screen>
  );
}

const s = StyleSheet.create({
  hero: {
    borderRadius: 22,
    padding: 18,
    marginBottom: 8,
    overflow: "hidden",
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 5,
  },
  heroGlow: { position: "absolute", width: 150, height: 150, borderRadius: 75, backgroundColor: "rgba(33,165,232,0.18)", right: -45, top: -45 },
  eyebrowPill: { alignSelf: "flex-start", backgroundColor: "rgba(255,184,0,0.16)", borderWidth: 1, borderColor: "rgba(255,184,0,0.4)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.4, color: colors.gold },
  title: { marginTop: 10, fontFamily: fonts.heading, fontSize: 28, color: "#FFFFFF" },
  intro: { marginTop: 5, marginBottom: 14, fontFamily: fonts.body, fontSize: 12.5, lineHeight: 19, color: "#D4E3FA" },
  featureBox: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 14, gap: 12 },
  featureHead: { flexDirection: "row", alignItems: "center", gap: 11 },
  featureIcon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: "#FFF4DB" },
  featureTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.deepNavy },
  featureCopy: { marginTop: 2, fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.textMuted },
  copy: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18, color: colors.textMuted },
  sectionTitle: { marginTop: 16, marginBottom: 10, fontFamily: fonts.bold, fontSize: 18, color: colors.deepNavy },
  item: { padding: 12, flexDirection: "row", alignItems: "center", gap: 11 },
  icon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  itemTitle: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.deepNavy },
  share: { padding: 16, marginTop: 16, gap: 12 },
  shareHead: { flexDirection: "row", alignItems: "center", gap: 11 },
  shareIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
});
