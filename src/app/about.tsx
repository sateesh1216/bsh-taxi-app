import { Image, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { GlassCard } from "../components/GlassCard";
import { FadeInView } from "../components/Motion";
import { Bullets } from "../components/Content";
import { img } from "../data/images";
import { about } from "../data/site";
import { callSupport, whatsappSupport } from "../lib/contact";
import { useLightStatusBar } from "../lib/statusBar";
import { colors } from "../theme/colors";
import { fonts } from "../theme/fonts";

const VALUE_STYLE = [
  { icon: "shield-checkmark" as const, bg: "#EBF3FF", color: colors.royalBlue },
  { icon: "heart" as const, bg: "#E8F8F0", color: colors.success },
  { icon: "time" as const, bg: "#FFF4DB", color: "#E89600" },
  { icon: "pricetag" as const, bg: "#F1EEFF", color: "#5E4AE3" },
];

const HERO_IMAGE = require("../../assets/site/Destinations-Vizag-local-taxi-services-bshtaxiservices.webp");

export default function About() {
  const insets = useSafeAreaInsets();
  useLightStatusBar();
  const aboutBanner = img(about.image);

  return (
    <View style={s.root}>
      <ScrollView contentContainerStyle={s.scrollContent} showsVerticalScrollIndicator={false}>
        {/* ---------- Deep Navy Scenic Hero ---------- */}
        <View style={s.heroContainer}>
          <ImageBackground source={HERO_IMAGE} style={s.heroBg} resizeMode="cover">
            <LinearGradient
              colors={["rgba(8,43,89,0.96)", "rgba(8,43,89,0.84)", "rgba(8,43,89,0.52)"]}
              start={{ x: 0, y: 0.2 }}
              end={{ x: 1, y: 0.8 }}
              style={StyleSheet.absoluteFill}
            />
            <View style={[s.heroInner, { paddingTop: insets.top + 10 }]}>
              <View style={s.topRow}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Back"
                  onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
                  style={s.backBtn}
                >
                  <Ionicons name="chevron-back" size={21} color="#FFFFFF" />
                </Pressable>
                <Image
                  source={require("../../assets/images/logo-on-dark.webp")}
                  style={s.logo}
                  resizeMode="contain"
                  accessibilityLabel="BSH Taxi Services"
                />
                <View style={s.eyebrowPill}>
                  <Text style={s.eyebrow}>WHO WE ARE</Text>
                </View>
              </View>

              <FadeInView delay={40} distance={10}>
                <Text style={s.heroTitle}>
                  {"About "}
                  <Text style={s.heroTitleGold}>BSH Taxi</Text>
                </Text>
                <Text style={s.heroSub}>Trusted local, airport, outstation & tour taxi partner across Visakhapatnam.</Text>
              </FadeInView>
            </View>
          </ImageBackground>

          {/* ---------- Floating Stats Card ---------- */}
          <FadeInView delay={110} distance={16}>
            <View style={s.statsCard}>
              <View style={s.statsGrid}>
                {about.stats.map((x) => (
                  <View key={x.label} style={s.statCell}>
                    <Text style={s.statValue}>{x.value}</Text>
                    <Text style={s.statLabel}>{x.label}</Text>
                  </View>
                ))}
              </View>
            </View>
          </FadeInView>
        </View>

        {/* ---------- Clean Showcase Banner + Intro Story ---------- */}
        <GlassCard style={s.storyCard}>
          {aboutBanner ? (
            <Image source={aboutBanner} style={s.bannerImg} resizeMode="cover" accessibilityLabel="BSH Taxi Services" />
          ) : null}
          <View style={s.storyBody}>
            <View style={s.sectionRow}>
              <View style={s.sectionIcon}><Ionicons name="business-outline" size={18} color={colors.royalBlue} /></View>
              <Text style={s.cardHeading}>{about.heading}</Text>
            </View>
            <Text style={s.body}>{about.intro}</Text>
          </View>
        </GlassCard>

        {/* ---------- Highlights ---------- */}
        <GlassCard style={s.card}>
          <View style={s.sectionRow}>
            <View style={[s.sectionIcon, { backgroundColor: "#E8F8F0" }]}>
              <Ionicons name="checkmark-done-outline" size={18} color={colors.success} />
            </View>
            <Text style={s.cardHeading}>{about.whoWeAre}</Text>
          </View>
          <Bullets items={about.highlights} />
        </GlassCard>

        {/* ---------- Mission & Vision ---------- */}
        <View style={s.mvRow}>
          <GlassCard style={s.mvCard}>
            <View style={[s.sectionIcon, { backgroundColor: "#EBF3FF" }]}>
              <Ionicons name="compass-outline" size={18} color={colors.royalBlue} />
            </View>
            <Text style={s.mvTitle}>Our Mission</Text>
            <Text style={s.mvBody}>{about.mission}</Text>
          </GlassCard>
          <GlassCard style={s.mvCard}>
            <View style={[s.sectionIcon, { backgroundColor: "#FFF4DB" }]}>
              <Ionicons name="eye-outline" size={18} color="#E89600" />
            </View>
            <Text style={s.mvTitle}>Our Vision</Text>
            <Text style={s.mvBody}>{about.vision}</Text>
          </GlassCard>
        </View>

        {/* ---------- Core Values ---------- */}
        <View style={s.sectionHead}>
          <View style={s.sectionIcon}><Ionicons name="sparkles-outline" size={17} color={colors.royalBlue} /></View>
          <Text style={s.sectionTitle}>Our Values</Text>
        </View>
        <View style={s.valuesGrid}>
          {about.values.map((v, i) => {
            const st = VALUE_STYLE[i % VALUE_STYLE.length];
            return (
              <View key={v.title} style={[s.valueTile, { backgroundColor: st.bg }]}>
                <View style={s.valueIconWrap}>
                  <Ionicons name={st.icon} size={20} color={st.color} />
                </View>
                <Text style={s.vTitle}>{v.title}</Text>
                <Text style={s.vDesc}>{v.desc}</Text>
              </View>
            );
          })}
        </View>

        {/* ---------- Bottom Booking & Support Card ---------- */}
        <LinearGradient colors={["#FFFFFF", "#EAF2FF"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={s.ctaCard}>
          <Text style={s.ctaTitle}>Ready to travel with BSH?</Text>
          <Text style={s.ctaSub}>Book online in 30 seconds or speak directly with our 24/7 Vizag team.</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push("/book?type=local")} style={s.goldBtn}>
            <Ionicons name="car-sport" size={18} color={colors.deepNavy} />
            <Text style={s.goldBtnText}>Book a Ride</Text>
            <Ionicons name="arrow-forward" size={17} color={colors.deepNavy} />
          </Pressable>
          <View style={s.supportRow}>
            <Pressable accessibilityRole="button" onPress={callSupport} style={s.callPill}>
              <Ionicons name="call" size={15} color={colors.royalBlue} />
              <Text style={s.callPillText}>Call Us</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => whatsappSupport()} style={s.waPill}>
              <Ionicons name="logo-whatsapp" size={16} color="#FFFFFF" />
              <Text style={s.waPillText}>WhatsApp</Text>
            </Pressable>
          </View>
        </LinearGradient>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  scrollContent: { paddingBottom: 32 },

  heroContainer: { marginBottom: 14 },
  heroBg: { minHeight: 220, backgroundColor: colors.deepNavy },
  heroInner: { paddingHorizontal: 16, paddingBottom: 52 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.24)",
    alignItems: "center",
    justifyContent: "center",
  },
  logo: { width: 130, height: 34, flexShrink: 1 },
  eyebrowPill: {
    backgroundColor: "rgba(255,184,0,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,184,0,0.4)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.2, color: colors.gold },
  heroTitle: { marginTop: 14, fontFamily: fonts.heading, fontSize: 30, lineHeight: 35, color: "#FFFFFF" },
  heroTitleGold: { color: colors.gold },
  heroSub: { marginTop: 4, fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: "#D4E3FA" },

  statsCard: {
    marginTop: -34,
    marginHorizontal: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E3ECF7",
    padding: 12,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.11,
    shadowRadius: 14,
    elevation: 5,
  },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "space-between" },
  statCell: {
    width: "31.5%",
    backgroundColor: "#F6F9FE",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#E4ECF7",
    paddingVertical: 11,
    paddingHorizontal: 4,
    alignItems: "center",
  },
  statValue: { fontFamily: fonts.heading, fontSize: 18, color: colors.royalBlue },
  statLabel: { marginTop: 2, fontFamily: fonts.semibold, fontSize: 10, color: colors.deepNavy, textAlign: "center" },

  card: { marginHorizontal: 14, marginBottom: 14, padding: 16, gap: 10 },
  storyCard: { marginHorizontal: 14, marginBottom: 14, overflow: "hidden" },
  bannerImg: { width: "100%", height: undefined, aspectRatio: 1.5 },
  storyBody: { padding: 16, gap: 10 },
  sectionRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  sectionIcon: { width: 32, height: 32, borderRadius: 10, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
  cardHeading: { flex: 1, fontFamily: fonts.bold, fontSize: 16.5, color: colors.deepNavy },
  body: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 21, color: colors.textMuted },

  mvRow: { flexDirection: "row", gap: 10, paddingHorizontal: 14, marginBottom: 16 },
  mvCard: { flex: 1, padding: 14, gap: 7 },
  mvTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  mvBody: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18, color: colors.textMuted },

  sectionHead: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, marginBottom: 10 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 17.5, color: colors.deepNavy },
  valuesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingHorizontal: 14, marginBottom: 16 },
  valueTile: {
    width: "48.5%",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "rgba(8,43,89,0.06)",
    padding: 13,
    gap: 5,
  },
  valueIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  vTitle: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.deepNavy },
  vDesc: { fontFamily: fonts.body, fontSize: 11.5, lineHeight: 17, color: colors.textMuted },

  ctaCard: {
    marginHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#DCE6F5",
    padding: 16,
    gap: 10,
  },
  ctaTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.deepNavy },
  ctaSub: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: colors.textMuted },
  goldBtn: {
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.gold,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 2,
  },
  goldBtnText: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  supportRow: { flexDirection: "row", gap: 10 },
  callPill: {
    flex: 1,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D6E5FC",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  callPillText: { fontFamily: fonts.bold, fontSize: 13, color: colors.royalBlue },
  waPill: {
    flex: 1,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.success,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  waPillText: { fontFamily: fonts.bold, fontSize: 13, color: "#FFFFFF" },
});
