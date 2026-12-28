import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { Screen } from "../../components/Screen";
import { GlassCard } from "../../components/GlassCard";
import { ImageCard } from "../../components/Content";
import { Button } from "../../components/Button";
import { FadeInView, ScalePressable } from "../../components/Motion";
import { destinations, fleetVehicles, outstations, popularPickup, reviews, services, vehicleOptions } from "../../data/site";
import { getOutstationPricing } from "../../lib/outstation";
import { useT, type Key } from "../../lib/i18n";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

type Icon = keyof typeof Ionicons.glyphMap;
const QUICK_BOOK: {
  titleKey: Key;
  subtitleKey: Key;
  icon: Icon;
  type: "local" | "airport" | "outstation" | "tour";
  bg: string;
  border: string;
  iconColor: string;
}[] = [
  { titleKey: "city_ride", subtitleKey: "city_trips_hint", icon: "car-sport", type: "local", bg: "#EBF3FF", border: "#D6E5FC", iconColor: colors.royalBlue },
  { titleKey: "airport_taxi", subtitleKey: "airport_pickup_hint", icon: "airplane", type: "airport", bg: "#FFF4DB", border: "#FCE5AE", iconColor: "#E89600" },
  { titleKey: "svc_outstation", subtitleKey: "one_round_hint", icon: "git-branch-outline", type: "outstation", bg: "#E8F8F0", border: "#CEF0DF", iconColor: colors.success },
  { titleKey: "tour_packages", subtitleKey: "local_driver_hint", icon: "map", type: "tour", bg: "#F1EEFF", border: "#E0DAFC", iconColor: "#5E4AE3" },
];

const HUB: { title: string; sub: string; icon: Icon; href: string; count: number }[] = [
  { title: "All taxi services", sub: "Local, outstation, airport and more", icon: "briefcase-outline", href: "/services", count: services.length },
  { title: "Outstation routes", sub: "Popular trips and route information", icon: "navigate-outline", href: "/outstation", count: outstations.length },
  { title: "Tour destinations", sub: "Places around Andhra Pradesh", icon: "map-outline", href: "/destinations", count: destinations.length },
  { title: "Our taxi fleet", sub: "Compare cars, seats and luggage space", icon: "car-sport-outline", href: "/fleet", count: fleetVehicles.length },
  { title: "Reviews and FAQs", sub: "Traveller feedback and booking help", icon: "star-outline", href: "/reviews", count: reviews.length },
  { title: "About BSH Taxi", sub: "Know more about our service", icon: "information-circle-outline", href: "/about", count: 0 },
  { title: "Contact and support", sub: "Call or WhatsApp our team", icon: "call-outline", href: "/contact", count: 0 },
];

function SectionHeading({ icon, title, action, onPress }: { icon: Icon; title: string; action?: string; onPress?: () => void }) {
  return (
    <View style={s.sectionHead}>
      <View style={s.sectionLeft}>
        <View style={s.sectionIcon}><Ionicons name={icon} size={17} color={colors.royalBlue} /></View>
        <Text style={s.sectionTitle}>{title}</Text>
      </View>
      {action && onPress ? (
        <Pressable accessibilityRole="button" onPress={onPress} style={s.moreBtn}>
          <Text style={s.more}>{action}</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.royalBlue} />
        </Pressable>
      ) : null}
    </View>
  );
}

export default function Explore() {
  const { t } = useT();
  return (
    <Screen>
      <FadeInView duration={340} distance={10}>
        <LinearGradient colors={[colors.deepNavy, "#0B3A75"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
          <View pointerEvents="none" style={s.heroGlow} />
          <View style={s.eyebrowPill}>
            <Text style={s.eyebrow}>{t("explore_eyebrow")}</Text>
          </View>
          <Text style={s.title}>{t("tab_explore")}</Text>
          <Text style={s.intro}>{t("explore_intro")}</Text>
          <View style={s.heroActionCard}>
            <View style={s.heroTop}>
              <View style={s.heroIcon}><Ionicons name="car-sport" size={22} color={colors.royalBlue} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.heroTitle}>{t("where_go")}</Text>
                <Text style={s.heroSub}>{t("start_booking_hint")}</Text>
              </View>
            </View>
            <Button label={t("book_ride")} variant="gold" onPress={() => router.push("/book?type=local")} />
          </View>
        </LinearGradient>
      </FadeInView>

      <SectionHeading icon="flash-outline" title={t("quick_booking")} />
      <View style={s.quickGrid}>
        {QUICK_BOOK.map((item, idx) => (
          <FadeInView key={item.type} delay={80 + idx * 55} distance={12} style={s.quickWrap}>
            <ScalePressable accessibilityLabel={`Book ${t(item.titleKey)}`} onPress={() => router.push(`/book?type=${item.type}`)}>
              <View style={[s.quickCard, { backgroundColor: item.bg, borderColor: item.border }]}>
                <Ionicons name={item.icon} size={24} color={item.iconColor} />
                <Text style={s.quickTitle}>{t(item.titleKey)}</Text>
                <Text style={s.quickSub}>{t(item.subtitleKey)}</Text>
                <View style={s.quickFooter}>
                  <Text style={s.quickAction}>{t("book_now")}</Text>
                  <Ionicons name="arrow-forward" size={14} color={colors.deepNavy} />
                </View>
              </View>
            </ScalePressable>
          </FadeInView>
        ))}
      </View>

      <SectionHeading icon="location-outline" title={t("popular_locations")} action={t("all_locations")} onPress={() => router.push("/book?type=local")} />
      <Text style={s.helper}>{t("choose_destination_hint")}</Text>
      <View style={s.locationGrid}>
        {popularPickup.slice(0, 8).map((place, index) => (
          <Pressable
            key={place.primary}
            accessibilityRole="button"
            onPress={() => router.push(`/book?type=local&drop=${encodeURIComponent(place.fullLabel)}`)}
            style={[s.locationItem, index === 7 && { borderBottomWidth: 0 }]}
          >
            <View style={s.locationIcon}><Ionicons name="location-outline" size={17} color={colors.royalBlue} /></View>
            <View style={{ flex: 1 }}>
              <Text style={s.locationName}>{place.primary}</Text>
              <Text style={s.locationSub} numberOfLines={1}>{place.secondary}</Text>
            </View>
            <Ionicons name="arrow-forward" size={16} color={colors.deepNavy} />
          </Pressable>
        ))}
      </View>

      <SectionHeading icon="navigate-outline" title="Popular outstation routes" action="See all" onPress={() => router.push("/outstation")} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.horizontal}>
        {outstations.slice(0, 8).map((route) => {
          const fixed = vehicleOptions
            .map((v) => ({ vehicle: v, pricing: getOutstationPricing(route.slug, v.slug) }))
            .filter((x) => x.pricing.mode === "fixed" && x.pricing.price > 0)
            .sort((a, b) => (a.pricing.mode === "fixed" ? a.pricing.price : 0) - (b.pricing.mode === "fixed" ? b.pricing.price : 0));
          const cheapest = fixed[0];
          const drop = route.name.replace(/^Vizag to /i, "");
          return (
            <Pressable key={route.slug} accessibilityRole="button" accessibilityLabel={`Book ${route.name}`} onPress={() => router.push(`/book?type=outstation&drop=${encodeURIComponent(drop)}`)} style={{ width: 222 }}>
              <GlassCard r={18} style={s.routeCard}>
                <View style={s.routeIcon}><Ionicons name="navigate" size={19} color={colors.royalBlue} /></View>
                <Text style={s.routeName}>{route.name}</Text>
                <Text style={s.routeSub}>{route.distanceKm ? `${route.distanceKm} km` : "Outstation route"}{route.driveTime ? ` · ${route.driveTime}` : ""}</Text>
                <View style={s.routeFooter}>
                  <View style={s.routePricePill}>
                    <Text style={s.cardActionText}>
                      {cheapest && cheapest.pricing.mode === "fixed"
                        ? `From ₹${cheapest.pricing.price.toLocaleString("en-IN")}`
                        : route.costPerDay
                        ? `From ₹${route.costPerDay.toLocaleString("en-IN")}/day`
                        : "Book route"}
                    </Text>
                  </View>
                  <View style={s.circleArrow}><Ionicons name="arrow-forward" size={14} color={colors.deepNavy} /></View>
                </View>
              </GlassCard>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionHeading icon="trail-sign-outline" title="Tour destinations" action="Explore all" onPress={() => router.push("/destinations")} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.horizontal}>
        {destinations.slice(0, 6).map((destination) => (
          <View key={destination.slug} style={{ width: 232 }}>
            <ImageCard title={destination.name} subtitle={[destination.category, destination.distanceKm ? `${destination.distanceKm} km from Vizag` : null].filter(Boolean).join(" · ")} image={destination.image} height={148} onPress={() => router.push(`/destinations/${destination.slug}`)} />
            <Pressable accessibilityRole="button" onPress={() => router.push(`/book?type=outstation&drop=${encodeURIComponent(destination.name)}`)} style={s.underCardAction}>
              <Text style={s.underCardText}>Book a cab to {destination.name}</Text>
              <Ionicons name="arrow-forward" size={14} color={colors.royalBlue} />
            </Pressable>
          </View>
        ))}
      </ScrollView>

      <SectionHeading icon="car-sport-outline" title="Choose your taxi" action="View fleet" onPress={() => router.push("/fleet")} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.horizontal}>
        {fleetVehicles.slice(0, 6).map((vehicle) => (
          <Pressable key={vehicle.slug} accessibilityRole="button" onPress={() => router.push("/fleet")} style={{ width: 205 }}>
            <GlassCard r={18} style={s.vehicleCard}>
              <Text style={s.vehicleName}>{vehicle.name}</Text>
              <Text style={s.vehicleMeta}>{vehicle.seats} seats · {vehicle.bags} bags · {vehicle.hasAC ? "AC" : "Non-AC"}</Text>
              <Text style={s.vehicleUse} numberOfLines={2}>{vehicle.description}</Text>
              <View style={s.vehicleActionRow}>
                <Text style={s.vehicleAction}>View details</Text>
                <Ionicons name="arrow-forward" size={13} color={colors.royalBlue} />
              </View>
            </GlassCard>
          </Pressable>
        ))}
      </ScrollView>

      <SectionHeading icon="layers-outline" title="Our services" action="All services" onPress={() => router.push("/services")} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.horizontal}>
        {services.slice(0, 8).map((service) => (
          <View key={service.slug} style={{ width: 232 }}>
            <ImageCard title={service.title} subtitle="View details · Book this service" image={service.image} height={150} onPress={() => router.push(`/services/${service.slug}`)} />
          </View>
        ))}
      </ScrollView>

      <SectionHeading icon="grid-outline" title="More from BSH" />
      <View style={s.list}>
        {HUB.map((item) => (
          <Pressable key={item.title} accessibilityRole="button" onPress={() => router.push(item.href as never)}>
            <GlassCard r={16} style={s.hubRow}>
              <View style={s.hubIcon}><Ionicons name={item.icon} size={20} color={colors.royalBlue} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.hubTitle}>{item.title}</Text>
                <Text style={s.hubSub}>{item.sub}</Text>
              </View>
              {item.count > 0 ? <View style={s.countPill}><Text style={s.count}>{item.count}</Text></View> : null}
              <Ionicons name="chevron-forward" size={17} color={colors.textMuted} />
            </GlassCard>
          </Pressable>
        ))}
      </View>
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
  heroGlow: { position: "absolute", width: 160, height: 160, borderRadius: 80, backgroundColor: "rgba(33,165,232,0.18)", right: -45, top: -45 },
  eyebrowPill: { alignSelf: "flex-start", backgroundColor: "rgba(255,184,0,0.16)", borderWidth: 1, borderColor: "rgba(255,184,0,0.4)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.4, color: colors.gold },
  title: { marginTop: 10, fontFamily: fonts.heading, fontSize: 29, color: "#FFFFFF" },
  intro: { marginTop: 4, marginBottom: 14, fontFamily: fonts.body, fontSize: 12.5, lineHeight: 19, color: "#D4E3FA" },
  heroActionCard: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 14, gap: 12 },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  heroIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
  heroTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.deepNavy },
  heroSub: { marginTop: 2, fontFamily: fonts.body, fontSize: 12, color: colors.textMuted },

  sectionHead: { marginTop: 20, marginBottom: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  sectionLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  sectionIcon: { width: 28, height: 28, borderRadius: 9, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.deepNavy, flex: 1 },
  moreBtn: { flexDirection: "row", alignItems: "center", gap: 2 },
  more: { fontFamily: fonts.semibold, fontSize: 12.5, color: colors.royalBlue },

  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  quickWrap: { width: "48%", flexGrow: 1 },
  quickCard: { minHeight: 142, borderRadius: 18, borderWidth: 1, padding: 13, gap: 5 },
  quickTitle: { marginTop: 4, fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  quickSub: { minHeight: 30, fontFamily: fonts.body, fontSize: 11.5, lineHeight: 16, color: colors.textMuted },
  quickFooter: { marginTop: "auto", paddingTop: 8, borderTopWidth: 1, borderTopColor: "rgba(8,43,89,0.08)", flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  quickAction: { fontFamily: fonts.bold, fontSize: 12, color: colors.deepNavy },

  helper: { marginTop: -4, marginBottom: 10, fontFamily: fonts.body, fontSize: 11.5, lineHeight: 17, color: colors.textMuted },
  locationGrid: { borderRadius: 18, borderWidth: 1, borderColor: colors.glassBorder, backgroundColor: "#FFFFFF", paddingHorizontal: 13 },
  locationItem: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 11, borderBottomWidth: 1, borderBottomColor: colors.divider },
  locationIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
  locationName: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  locationSub: { marginTop: 1, fontFamily: fonts.body, fontSize: 11, color: colors.textMuted },

  horizontal: { gap: 11, paddingRight: 4, paddingBottom: 4 },
  routeCard: { minHeight: 148, padding: 14, gap: 6 },
  routeIcon: { width: 36, height: 36, borderRadius: 12, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
  routeName: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  routeSub: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textMuted },
  routeFooter: { marginTop: "auto", paddingTop: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  routePricePill: { flex: 1, backgroundColor: "#EBF3FF", borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5 },
  cardActionText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.royalBlue },
  circleArrow: { width: 28, height: 28, borderRadius: 14, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: colors.glassBorder, alignItems: "center", justifyContent: "center" },
  underCardAction: { marginTop: 7, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 4 },
  underCardText: { fontFamily: fonts.bold, fontSize: 12, color: colors.royalBlue },

  vehicleCard: { minHeight: 134, padding: 14, gap: 6 },
  vehicleName: { fontFamily: fonts.bold, fontSize: 15.5, color: colors.deepNavy },
  vehicleMeta: { fontFamily: fonts.semibold, fontSize: 11, color: colors.royalBlue },
  vehicleUse: { fontFamily: fonts.body, fontSize: 11.5, lineHeight: 16, color: colors.textMuted },
  vehicleActionRow: { marginTop: "auto", flexDirection: "row", alignItems: "center", gap: 4 },
  vehicleAction: { fontFamily: fonts.bold, fontSize: 12, color: colors.royalBlue },

  list: { gap: 9, marginBottom: 15 },
  hubRow: { flexDirection: "row", alignItems: "center", gap: 11, padding: 12 },
  hubIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
  hubTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy },
  hubSub: { marginTop: 2, fontFamily: fonts.body, fontSize: 11, color: colors.textMuted },
  countPill: { backgroundColor: "#EBF3FF", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  count: { fontFamily: fonts.bold, fontSize: 11, color: colors.royalBlue },
});
