import { useCallback, useMemo, useRef, useState, type ComponentRef } from "react";
import * as Location from "expo-location";
import DateTimePicker from "@react-native-community/datetimepicker";
import {
  Animated,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "../../components/Button";
import { HomeUpdatePrompt } from "../../components/HomeUpdatePrompt";
import { KeyboardSafeScrollView } from "../../components/KeyboardSafeView";
import { FadeInView, KenBurnsImage, LogoMotion, PopInView, RadarPulse, ScalePressable, ShimmerOverlay, TaxiRouteMotion } from "../../components/Motion";
import { callSupport, whatsappSupport } from "../../lib/contact";
import { LOCAL_FARES, TOUR_FARES, TOUR_PACKAGES, type TourId } from "../../data/catalog";
import { destinations, outstations, popularDrop, popularPickup, services, vehicleOptions } from "../../data/site";
import { img } from "../../data/images";
import { formatCurrency, newDraft, outstationPayQuote } from "../../lib/booking";
import { getOutstationPricing } from "../../lib/outstation";
import { useAuth } from "../../lib/auth";
import { useT, type Key } from "../../lib/i18n";
import { useLightStatusBar } from "../../lib/statusBar";
import { getSavedPlaces, type SavedPlaces } from "../../lib/prefs";
import { listEnquiries, type SavedEnquiry } from "../../lib/storage";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

type Icon = keyof typeof Ionicons.glyphMap;

const QUICK_BOOK: {
  type: "local" | "outstation" | "airport" | "tour";
  key: Key;
  noteKey: Key;
  icon: Icon;
  bg: string;
  border: string;
  iconColor: string;
}[] = [
    { type: "local", key: "svc_local", noteKey: "city_trips_hint", icon: "car-sport", bg: "#EBF3FF", border: "#D6E5FC", iconColor: colors.royalBlue },
    { type: "outstation", key: "svc_outstation", noteKey: "one_round_hint", icon: "git-branch-outline", bg: "#E8F8F0", border: "#CEF0DF", iconColor: colors.success },
    { type: "airport", key: "svc_airport", noteKey: "airport_pickup_hint", icon: "airplane", bg: "#FFF4DB", border: "#FCE5AE", iconColor: "#E89600" },
    { type: "tour", key: "svc_tours", noteKey: "local_driver_hint", icon: "map", bg: "#F1EEFF", border: "#E0DAFC", iconColor: "#5E4AE3" },
  ];

const OUTSTATION_IMAGES: Record<string, string> = {
  "vizag-to-araku-taxi": "/assets/Destinations/araku-taxi-services-bshtaxiservices.webp",
  "vizag-to-vijayawada-taxi": "/assets/Our Services car img's/outstation-bshtaxiservices.webp",
  "vizag-to-rajahmundry-taxi": "/assets/Destinations/Vanjangi-taxi-services-bshtaxiservices.webp",
  "vizag-to-vizianagaram-taxi": "/assets/Destinations/Simhachalam-Temple-taxi-services-bshtaxiservices.webp",
  "vizag-to-srikakulam-taxi": "/assets/Destinations/Arasavalli_Temple-taxi-services-bshtaxiservices.webp",
  "vizag-to-kakinada-taxi": "/assets/Destinations/Lambasingi-taxi-services-bshtaxiservices.webp",
  "vizag-to-annavaram-taxi": "/assets/Destinations/Annavaram_Temple-taxi-services-bshtaxiservices.webp",
  "vizag-to-arasavalli-taxi": "/assets/Destinations/Arasavalli_Temple-taxi-services-bshtaxiservices.webp",
  "vizag-to-lambasingi-taxi": "/assets/Destinations/Lambasingi-taxi-services-bshtaxiservices.webp",
  "vizag-to-tirupati-taxi": "/assets/Destinations/Tirupati-taxi-service-Packages-bshtaxiservices.webp",
};

const HERO_IMAGE = require("../../../assets/site/Destinations-Vizag-local-taxi-services-bshtaxiservices.webp");
const RESUME_IMAGE = require("../../../assets/site/Our-Services-car-img-s-outstation-bshtaxiservices.webp");

const SERVICE_FIXED: Record<string, { fare: number; href: (pickup: string, drop?: string) => string }> = {
  "local-taxi": {
    fare: LOCAL_FARES.sedan.pkg8_80,
    href: (pickup, drop) => {
      const qs = [
        "type=local",
        pickup ? `pickup=${encodeURIComponent(pickup)}` : "",
        drop ? `drop=${encodeURIComponent(drop)}` : "",
        pickup && drop ? "step=3" : "",
      ].filter(Boolean).join("&");
      return `/book?${qs}`;
    },
  },
  "tour-packages": {
    fare: TOUR_FARES.vizag_local_tour_package.sedan,
    href: (pickup, drop) => {
      const qs = [
        "type=tour",
        "tourId=vizag_local_tour_package",
        pickup ? `pickup=${encodeURIComponent(pickup)}` : "",
        drop ? `drop=${encodeURIComponent(drop)}` : "",
        pickup && drop ? "step=3" : "",
      ].filter(Boolean).join("&");
      return `/book?${qs}`;
    },
  },
};

const DESTINATION_FIXED: Record<string, { fare: number; href: string }> = {
  "araku-valley": {
    fare: TOUR_FARES.araku_1d.sedan,
    href: "/book?type=tour&tourId=araku_1d",
  },
  lambasingi: {
    fare: 5000,
    href: "/book?type=outstation&pickup=Visakhapatnam&drop=Lambasingi&round=1&car=sedan&step=3",
  },
  "vizag-local": {
    fare: TOUR_FARES.vizag_local_tour_package.sedan,
    href: "/book?type=tour&tourId=vizag_local_tour_package",
  },
  "annavaram-temple": {
    fare: 5000,
    href: "/book?type=outstation&pickup=Visakhapatnam&drop=Annavaram&round=1&car=sedan&step=3",
  },
  "arasavalli-temple": {
    fare: 5000,
    href: "/book?type=outstation&pickup=Visakhapatnam&drop=Arasavalli&round=1&car=sedan&step=3",
  },
};

type ActiveOffer = { id: string; title: string; message: string; actionLabel?: string };
// Add only verified, currently-active promotions here. Empty means no popup.
const ACTIVE_OFFERS: ActiveOffer[] = [];

type SelectedDeal =
  | { kind: "tour"; tourId: TourId; title: string; badge: string; fare: number }
  | { kind: "outstation"; drop: string; title: string; badge: string; fare: number | null; round: boolean }
  | { kind: "airport"; title: string; badge: string; fare: null }
  | null;

type DestMatch = {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  badgeBg: string;
  badgeColor: string;
  fare: number | null;
  deal: NonNullable<SelectedDeal>;
};

function SectionHeader({
  icon,
  title,
  subtitle,
  action,
  onPress,
}: {
  icon: Icon;
  title: string;
  subtitle: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View style={s.sectionHead}>
      <View style={s.sectionLeft}>
        <View style={s.sectionIcon}>
          <Ionicons name={icon} size={18} color={colors.royalBlue} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.h2}>{title}</Text>
          <Text style={s.sectionHint}>{subtitle}</Text>
        </View>
      </View>
      {action && onPress ? (
        <ScalePressable accessibilityLabel={action} onPress={onPress} scaleTo={0.93} style={s.moreBtn}>
          <Text style={s.more}>{action}</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.royalBlue} />
        </ScalePressable>
      ) : null}
    </View>
  );
}

export default function Home() {
  const { t } = useT();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  useLightStatusBar();

  const [saved, setSaved] = useState<SavedPlaces>({ home: "", office: "" });
  const [last, setLast] = useState<SavedEnquiry | null>(null);
  const [offerPopup, setOfferPopup] = useState<ActiveOffer | null>(null);
  const [updateVisible, setUpdateVisible] = useState(false);
  const [pickupText, setPickupText] = useState("");
  const [dropText, setDropText] = useState("");
  const [activeField, setActiveField] = useState<"pickup" | "drop" | null>(null);
  const [selectedDeal, setSelectedDeal] = useState<SelectedDeal>(null);
  const [travelDate, setTravelDate] = useState<Date>(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [locBusy, setLocBusy] = useState(false);
  const [locError, setLocError] = useState("");
  const swapAnim = useRef(new Animated.Value(0)).current;
  const swapTurns = useRef(0);
  const homeScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  useFocusEffect(useCallback(() => {
    getSavedPlaces().then(setSaved);
    listEnquiries().then((items) => setLast(items[0] ?? null));
  }, [user]));

  useFocusEffect(useCallback(() => {
    let active = true;
    const offer = ACTIVE_OFFERS[0];
    if (!offer) { setOfferPopup(null); return () => { active = false; }; }
    AsyncStorage.getItem(`bsh_offer_dismissed_${offer.id}`).then((dismissed) => {
      if (active && !dismissed) setOfferPopup(offer);
    }).catch(() => { if (active) setOfferPopup(offer); });
    return () => { active = false; };
  }, []));

  const dismissOffer = () => {
    if (offerPopup) AsyncStorage.setItem(`bsh_offer_dismissed_${offerPopup.id}`, "1").catch(() => { });
    setOfferPopup(null);
  };

  const first = user ? (user.name || user.email).trim().split(" ")[0] : "";
  const lastRoute = last
    ? last.rows.filter((r) => ["Pickup", "Last drop", "From", "To", "Package"].includes(r.label)).map((r) => r.value).join(" · ")
    : "";

  const pickupSuggestions = useMemo(() => {
    const q = pickupText.trim().toLowerCase();
    const list = [
      ...(saved.home ? [{ primary: t("place_home"), secondary: saved.home, fullLabel: saved.home }] : []),
      ...(saved.office ? [{ primary: t("place_office"), secondary: saved.office, fullLabel: saved.office }] : []),
      ...popularPickup.map((p) => ({ primary: p.primary, secondary: p.secondary, fullLabel: p.fullLabel })),
    ];
    return list
      .filter((p) => !q || `${p.primary} ${p.secondary}`.toLowerCase().includes(q))
      .slice(0, 5);
  }, [pickupText, saved, t]);

  const destMatches = useMemo<DestMatch[]>(() => {
    const q = dropText.trim().toLowerCase();
    const tourItems: DestMatch[] = TOUR_PACKAGES.map((pkg) => ({
      id: `tour-${pkg.id}`,
      title: pkg.name,
      subtitle: `${pkg.days}D/${pkg.nights}N · ${pkg.description}`,
      badge: "Tour Package",
      badgeBg: "#F1EEFF",
      badgeColor: "#5E4AE3",
      fare: TOUR_FARES[pkg.id].sedan,
      deal: { kind: "tour" as const, tourId: pkg.id, title: pkg.name, badge: `${pkg.days}D/${pkg.nights}N Tour`, fare: TOUR_FARES[pkg.id].sedan },
    })).filter((item, idx) => {
      if (!q) return idx < 2;
      const pkg = TOUR_PACKAGES[idx];
      const hay = `${pkg.name} ${pkg.description} ${pkg.highlights.join(" ")} tour package`.toLowerCase();
      return q.split(/\s+/).every((w) => hay.includes(w));
    });

    const routeItems: DestMatch[] = outstations.map((route) => {
      const pricing = getOutstationPricing(route.slug, "swift-dzire");
      const fixed = pricing.mode === "fixed" && pricing.price > 0;
      const drop = route.name.replace(/^Vizag to /i, "");
      return {
        id: `route-${route.slug}`,
        title: route.name,
        subtitle: `${route.distanceKm ? `${route.distanceKm} km` : "Outstation"}${route.driveTime ? ` · ${route.driveTime}` : ""}${fixed ? " · Round Trip" : ""}`,
        badge: fixed ? "Fixed Fare" : "Outstation",
        badgeBg: fixed ? "#E8F8F0" : "#EBF3FF",
        badgeColor: fixed ? colors.success : colors.royalBlue,
        fare: fixed ? pricing.price : null,
        deal: { kind: "outstation" as const, drop, title: route.name, badge: fixed ? "Round Trip Fixed" : "Outstation", fare: fixed ? pricing.price : null, round: fixed },
      };
    }).filter((item, idx) => {
      if (!q) return idx < 2;
      const route = outstations[idx];
      const hay = `${route.name} ${route.category} ${(route.places ?? []).map((p) => p.name).join(" ")}`.toLowerCase();
      return q.split(/\s+/).every((w) => hay.includes(w));
    });

    const airportMatch: DestMatch[] = !q || "visakhapatnam airport".includes(q)
      ? [{
        id: "airport-vizag",
        title: "Visakhapatnam Airport",
        subtitle: "On-time airport pickup or drop",
        badge: "Airport",
        badgeBg: "#FFF4DB",
        badgeColor: "#B77200",
        fare: null,
        deal: { kind: "airport", title: "Visakhapatnam Airport", badge: "Airport Transfer", fare: null },
      }]
      : [];

    const dropPlaces: DestMatch[] = q
      ? popularDrop
        .filter((p) => `${p.primary} ${p.secondary}`.toLowerCase().includes(q))
        .slice(0, 3)
        .map((p) => ({
          id: `drop-${p.primary}`,
          title: p.primary,
          subtitle: p.secondary || "Outstation destination",
          badge: "Place",
          badgeBg: "#EBF3FF",
          badgeColor: colors.royalBlue,
          fare: null,
          deal: { kind: "outstation", drop: p.fullLabel, title: p.primary, badge: "Outstation", fare: null, round: false },
        }))
      : [];

    return [...tourItems, ...routeItems, ...airportMatch, ...dropPlaces].slice(0, 6);
  }, [dropText]);

  const typedFixedQuote = useMemo(() => {
    if (selectedDeal || !dropText.trim()) return null;
    const draft = { ...newDraft("outstation", dropText.trim()), pickup: pickupText.trim() || "Visakhapatnam", round: true };
    return outstationPayQuote(draft);
  }, [selectedDeal, dropText, pickupText]);

  const activeFare = selectedDeal?.fare ?? typedFixedQuote?.fare ?? null;
  const activeSummaryTitle = selectedDeal?.title ?? (typedFixedQuote ? `Vizag to ${dropText.trim()} (Round Trip)` : "");
  const activeSummaryBadge = selectedDeal?.badge ?? (typedFixedQuote ? "Round Trip Fixed" : "");

  const useCurrentLocation = async () => {
    setLocError("");
    setLocBusy(true);
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") {
        setLocError("Location permission denied. Enter pickup manually.");
        return;
      }
      const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const places = await Location.reverseGeocodeAsync({ latitude: current.coords.latitude, longitude: current.coords.longitude });
      const p = places[0];
      const labelText = p
        ? [p.name, p.street, p.district, p.city, p.region].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ")
        : `${current.coords.latitude.toFixed(5)}, ${current.coords.longitude.toFixed(5)}`;
      setPickupText(labelText);
      setActiveField(null);
    } catch {
      setLocError("Could not detect location. Please type pickup.");
    } finally {
      setLocBusy(false);
    }
  };

  const openBooking = (directPay: boolean) => {
    const pickup = pickupText.trim() || (selectedDeal?.kind === "outstation" ? "Visakhapatnam" : "");
    const drop = dropText.trim();
    const dateIso = travelDate.toISOString();

    if (selectedDeal?.kind === "tour") {
      const tourDrop = drop && drop.toLowerCase() !== selectedDeal.title.toLowerCase() ? drop : "";
      const qs = [
        "type=tour",
        `tourId=${encodeURIComponent(selectedDeal.tourId)}`,
        `date=${encodeURIComponent(dateIso)}`,
        pickup ? `pickup=${encodeURIComponent(pickup)}` : "",
        tourDrop ? `drop=${encodeURIComponent(tourDrop)}` : "",
        directPay && pickup && tourDrop ? "step=3" : "",
      ].filter(Boolean).join("&");
      router.push(`/book?${qs}`);
      return;
    }

    if (selectedDeal?.kind === "airport") {
      const qs = [
        "type=airport",
        `date=${encodeURIComponent(dateIso)}`,
        pickup ? `pickup=${encodeURIComponent(pickup)}` : "",
      ].filter(Boolean).join("&");
      router.push(`/book?${qs}`);
      return;
    }

    const effectiveDrop = selectedDeal?.kind === "outstation" ? selectedDeal.drop : drop;
    const isRound = selectedDeal?.kind === "outstation" ? selectedDeal.round : Boolean(typedFixedQuote);
    const type = effectiveDrop ? "outstation" : "local";
    const qs = [
      `type=${type}`,
      `date=${encodeURIComponent(dateIso)}`,
      pickup ? `pickup=${encodeURIComponent(pickup)}` : "",
      effectiveDrop ? `drop=${encodeURIComponent(effectiveDrop)}` : "",
      isRound ? "round=1" : "",
      directPay && activeFare !== null ? "step=3" : "",
    ].filter(Boolean).join("&");
    router.push(`/book?${qs}`);
  };

  const handleBookNow = () => openBooking(false);

  const handleSwap = () => {
    swapTurns.current += 1;
    Animated.spring(swapAnim, {
      toValue: swapTurns.current,
      friction: 6,
      tension: 120,
      useNativeDriver: true,
    }).start();
    setSelectedDeal(null);
    setPickupText(dropText);
    setDropText(pickupText);
  };

  const swapRotate = swapAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "180deg"],
  });

  const heroTitle = t("home_hero_title");
  const isEnglishHero = heroTitle === "Where would you like to go?";

  return (
    <View style={s.root}>
      <KeyboardSafeScrollView
        scrollRef={homeScrollRef}
        contentContainerStyle={s.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
          {/* ---------- Top Deep Navy Scenic Hero ---------- */}
          <View style={s.heroContainer}>
            <View style={[s.heroBg, { overflow: "hidden" }]}>
              <KenBurnsImage source={HERO_IMAGE} opacity={0.92} />
              <LinearGradient
                colors={["rgba(8,43,89,0.94)", "rgba(8,43,89,0.72)", "rgba(8,43,89,0.34)"]}
                start={{ x: 0, y: 0.2 }}
                end={{ x: 1, y: 0.7 }}
                style={StyleSheet.absoluteFill}
              />
              <LinearGradient
                colors={["rgba(8,43,89,0.45)", "transparent", "rgba(8,43,89,0.75)"]}
                start={{ x: 0.5, y: 0 }}
                end={{ x: 0.5, y: 1 }}
                style={StyleSheet.absoluteFill}
              />

              <View style={[s.heroInner, { paddingTop: insets.top + 10 }]}>
                <View style={s.topBar}>
                  <LogoMotion style={{ flexShrink: 1 }}>
                    <Image
                      source={require("../../../assets/images/logo-on-dark.webp")}
                      style={s.logo}
                      resizeMode="contain"
                      accessibilityLabel="BSH Taxi Services"
                    />
                  </LogoMotion>
                  <PopInView delay={90} style={s.topActions}>
                    <ScalePressable
                      accessibilityLabel="Offers and updates"
                      onPress={() => router.push("/offers")}
                      scaleTo={0.9}
                      style={s.bellBtn}
                    >
                      <Ionicons name="notifications-outline" size={20} color="#FFFFFF" />
                    </ScalePressable>
                    {user ? (
                      <ScalePressable
                        accessibilityLabel="Profile"
                        onPress={() => router.push("/profile")}
                        scaleTo={0.9}
                        style={s.avatarBtn}
                      >
                        <Text style={s.avatarInitial}>{(user.name || user.email).charAt(0).toUpperCase()}</Text>
                      </ScalePressable>
                    ) : (
                      <ScalePressable
                        accessibilityLabel={t("sign_in_short")}
                        onPress={() => router.push("/login")}
                        scaleTo={0.92}
                        style={s.signInBtn}
                      >
                        <Ionicons name="person-outline" size={14} color="#FFFFFF" />
                        <Text style={s.signInText}>{t("sign_in_short")}</Text>
                      </ScalePressable>
                    )}
                  </PopInView>
                </View>

                <FadeInView delay={40} distance={12}>
                  <Text style={s.greeting}>
                    {user ? `${t("hi")}, ${first} 👋` : "BSH Taxi Services · Vizag 👋"}
                  </Text>
                  <Text style={s.heroSub}>{t("home_hero_sub")}</Text>

                  {isEnglishHero ? (
                    <Text style={s.heroTitle}>
                      {"Where would you\nlike "}
                      <Text style={s.heroTitleGold}>to go?</Text>
                    </Text>
                  ) : (
                    <Text style={s.heroTitle}>{heroTitle}</Text>
                  )}
                </FadeInView>
              </View>
            </View>

            {/* ---------- Floating White Pickup / Destination Card ---------- */}
            <FadeInView delay={110} distance={20}>
              <View style={s.bookingCard}>
                <TaxiRouteMotion />
                <View style={s.inputsRow}>
                  <View style={[s.inputBox, activeField === "pickup" && s.inputBoxActive]}>
                    <Ionicons name="location" size={18} color={colors.royalBlue} />
                    <View style={s.inputTextWrap}>
                      <Text style={s.inputLabel}>{t("lbl_pickup")}</Text>
                      <TextInput
                        value={pickupText}
                        onFocus={() => {
                          setActiveField("pickup");
                          setTimeout(() => homeScrollRef.current?.scrollTo({ y: 170, animated: true }), 140);
                        }}
                        onChangeText={(val) => {
                          setPickupText(val);
                          setActiveField("pickup");
                        }}
                        placeholder={saved.home || "Your location"}
                        placeholderTextColor={colors.deepNavy}
                        style={s.inputValue}
                        returnKeyType="next"
                      />
                    </View>
                    {pickupText ? (
                      <Pressable accessibilityLabel="Clear pickup" onPress={() => setPickupText("")} hitSlop={8}>
                        <Ionicons name="close-circle" size={16} color="#94A3B8" />
                      </Pressable>
                    ) : null}
                  </View>

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Swap pickup and destination"
                    onPress={handleSwap}
                    style={s.swapBtn}
                  >
                    <Animated.View style={{ transform: [{ rotate: swapRotate }] }}>
                      <Ionicons name="swap-horizontal" size={18} color={colors.royalBlue} />
                    </Animated.View>
                  </Pressable>

                  <View style={[s.inputBox, activeField === "drop" && s.inputBoxActive]}>
                    <Ionicons name="location" size={18} color={colors.gold} />
                    <View style={s.inputTextWrap}>
                      <Text style={s.inputLabel}>Destination / Tour</Text>
                      <TextInput
                        value={dropText}
                        onFocus={() => {
                          setActiveField("drop");
                          setTimeout(() => homeScrollRef.current?.scrollTo({ y: 170, animated: true }), 140);
                        }}
                        onChangeText={(val) => {
                          setDropText(val);
                          setSelectedDeal(null);
                          setActiveField("drop");
                        }}
                        placeholder={t("where_to")}
                        placeholderTextColor={colors.deepNavy}
                        style={s.inputValue}
                        returnKeyType="done"
                        onSubmitEditing={handleBookNow}
                      />
                    </View>
                    {dropText ? (
                      <Pressable
                        accessibilityLabel="Clear destination"
                        onPress={() => {
                          setDropText("");
                          setSelectedDeal(null);
                        }}
                        hitSlop={8}
                      >
                        <Ionicons name="close-circle" size={16} color="#94A3B8" />
                      </Pressable>
                    ) : null}
                  </View>
                </View>

                {/* Pickup Autocomplete & Current Location */}
                {activeField === "pickup" ? (
                  <View style={s.suggestWrap}>
                    <Pressable
                      accessibilityRole="button"
                      disabled={locBusy}
                      onPress={useCurrentLocation}
                      style={[s.suggestRow, s.suggestTopRow]}
                    >
                      <View style={s.suggestIcon}><Ionicons name={locBusy ? "hourglass-outline" : "locate"} size={15} color={colors.royalBlue} /></View>
                      <Text style={s.suggestGpsText}>{locBusy ? "Detecting location…" : "Use my current location"}</Text>
                    </Pressable>
                    {locError ? <Text style={s.locError}>{locError}</Text> : null}
                    {pickupSuggestions.map((p) => (
                      <Pressable
                        key={`${p.primary}-${p.fullLabel}`}
                        accessibilityRole="button"
                        onPress={() => {
                          setPickupText(p.fullLabel);
                          setActiveField(null);
                        }}
                        style={s.suggestRow}
                      >
                        <Ionicons name="location-outline" size={16} color={colors.textMuted} />
                        <View style={{ flex: 1 }}>
                          <Text style={s.suggestTitle} numberOfLines={1}>{p.primary}</Text>
                          {p.secondary ? <Text style={s.suggestSub} numberOfLines={1}>{p.secondary}</Text> : null}
                        </View>
                      </Pressable>
                    ))}
                    <Pressable onPress={() => setActiveField(null)} style={s.suggestClose}>
                      <Text style={s.suggestCloseText}>Close suggestions</Text>
                    </Pressable>
                  </View>
                ) : null}

                {/* Destination & Tour Package Suggestions */}
                {activeField === "drop" ? (
                  <View style={s.suggestWrap}>
                    {destMatches.length === 0 ? (
                      <Text style={s.suggestEmpty}>No fixed package found. Tap Book a Ride to request a custom trip.</Text>
                    ) : (
                      destMatches.map((m) => (
                        <Pressable
                          key={m.id}
                          accessibilityRole="button"
                          onPress={() => {
                            setDropText(m.title);
                            setSelectedDeal(m.deal);
                            setActiveField(null);
                          }}
                          style={s.suggestRow}
                        >
                          <View style={{ flex: 1, gap: 2 }}>
                            <View style={s.suggestTitleRow}>
                              <Text style={s.suggestTitle} numberOfLines={1}>{m.title}</Text>
                              <View style={[s.suggestBadge, { backgroundColor: m.badgeBg }]}>
                                <Text style={[s.suggestBadgeText, { color: m.badgeColor }]}>{m.badge}</Text>
                              </View>
                            </View>
                            <Text style={s.suggestSub} numberOfLines={1}>{m.subtitle}</Text>
                          </View>
                          {m.fare !== null ? (
                            <View style={s.suggestPricePill}>
                              <Text style={s.suggestPrice}>{formatCurrency(m.fare)}</Text>
                            </View>
                          ) : (
                            <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                          )}
                        </Pressable>
                      ))
                    )}
                    <Pressable onPress={() => setActiveField(null)} style={s.suggestClose}>
                      <Text style={s.suggestCloseText}>Close suggestions</Text>
                    </Pressable>
                  </View>
                ) : null}

                {/* Travel Date + Fixed Amount Strip when a tour/route is chosen */}
                {selectedDeal || typedFixedQuote ? (
                  <View style={s.quoteStrip}>
                    <View style={s.quoteTop}>
                      <View style={s.quoteTag}>
                        <Text style={s.quoteTagText}>{activeSummaryBadge}</Text>
                      </View>
                      <Text style={s.quoteTitle} numberOfLines={1}>{activeSummaryTitle}</Text>
                      <Pressable
                        accessibilityLabel="Clear selected package"
                        onPress={() => {
                          setSelectedDeal(null);
                          setDropText("");
                        }}
                        hitSlop={8}
                      >
                        <Ionicons name="close" size={16} color={colors.textMuted} />
                      </Pressable>
                    </View>

                    <View style={s.quoteBottom}>
                      {Platform.OS === "ios" ? (
                        <View style={s.datePill}>
                          <Ionicons name="calendar-outline" size={15} color={colors.royalBlue} />
                          <DateTimePicker
                            value={travelDate}
                            mode="date"
                            display="compact"
                            themeVariant="light"
                            minimumDate={new Date()}
                            onChange={(_, d) => d && setTravelDate(d)}
                          />
                        </View>
                      ) : (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel="Select travel date"
                          onPress={() => setShowDatePicker(true)}
                          style={s.datePill}
                        >
                          <Ionicons name="calendar-outline" size={15} color={colors.royalBlue} />
                          <Text style={s.dateText}>
                            {travelDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                          </Text>
                        </Pressable>
                      )}

                      {activeFare !== null ? (
                        <View style={s.fixedFareBox}>
                          <Text style={s.fixedFareLabel}>Fixed fare</Text>
                          <Text style={s.fixedFareVal}>{formatCurrency(activeFare)}</Text>
                        </View>
                      ) : (
                        <View style={s.fixedFareBox}>
                          <Text style={s.fixedFareLabel}>Fare</Text>
                          <Text style={s.onCallVal}>On call</Text>
                        </View>
                      )}
                    </View>

                    {showDatePicker && Platform.OS !== "ios" ? (
                      <DateTimePicker
                        value={travelDate}
                        mode="date"
                        minimumDate={new Date()}
                        onChange={(e, d) => {
                          setShowDatePicker(false);
                          if (e.type === "set" && d) setTravelDate(d);
                        }}
                      />
                    ) : null}
                  </View>
                ) : null}

                {/* Action CTA Row (shows Payment button whenever a fixed amount is matched) */}
                {activeFare !== null ? (
                  <View style={s.ctaRow}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t("book_ride")}
                      onPress={() => openBooking(false)}
                      style={({ pressed }) => [s.ctaBtn, { flex: 1, overflow: "hidden" }, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
                    >
                      <ShimmerOverlay />
                      <Ionicons name="car-sport" size={17} color={colors.deepNavy} />
                      <Text style={s.ctaText}>Book Ride</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Pay ${formatCurrency(activeFare)}`}
                      onPress={() => openBooking(true)}
                      style={({ pressed }) => [s.payBtn, { flex: 1.15, overflow: "hidden" }, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
                    >
                      <ShimmerOverlay interval={3800} />
                      <Ionicons name="card-outline" size={17} color="#FFFFFF" />
                      <Text style={s.payBtnText}>Pay {formatCurrency(activeFare)}</Text>
                    </Pressable>
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t("book_ride")}
                    onPress={handleBookNow}
                    style={({ pressed }) => [s.ctaBtn, { overflow: "hidden" }, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
                  >
                    <ShimmerOverlay />
                    <Ionicons name="car-sport" size={19} color={colors.deepNavy} />
                    <Text style={s.ctaText}>{t("book_ride")}</Text>
                    <Ionicons name="arrow-forward" size={18} color={colors.deepNavy} />
                  </Pressable>
                )}
              </View>
            </FadeInView>
          </View>

          {/* ---------- 3 Trust Badges Bar ---------- */}
          <FadeInView delay={170} distance={10}>
            <View style={s.trustBar}>
              <View style={s.trustItem}>
                <Ionicons name="shield-checkmark" size={15} color={colors.success} />
                <Text style={s.trustText}>{t("reliable_service")}</Text>
              </View>
              <View style={s.trustDivider} />
              <View style={s.trustItem}>
                <Ionicons name="flash" size={15} color={colors.gold} />
                <Text style={s.trustText}>Book in 30 Seconds</Text>
              </View>
              <View style={s.trustDivider} />
              <View style={s.trustItem}>
                <RadarPulse color={colors.success} size={10} />
                <Text style={s.trustText}>24/7 Support</Text>
              </View>
            </View>
          </FadeInView>

          {/* ---------- 4 Quick Service Tiles ---------- */}
          <View style={s.quickGrid}>
            {QUICK_BOOK.map((item, idx) => (
              <FadeInView key={item.type} delay={190 + idx * 55} distance={14} style={{ flex: 1 }}>
                <ScalePressable
                  accessibilityLabel={t(item.key)}
                  onPress={() => router.push(`/book?type=${item.type}`)}
                  style={[s.quickTile, { backgroundColor: item.bg, borderColor: item.border }]}
                >
                  <Ionicons name={item.icon} size={24} color={item.iconColor} />
                  <Text style={s.quickTitle} numberOfLines={1}>{t(item.key)}</Text>
                  <Text style={s.quickSub} numberOfLines={3}>{t(item.noteKey)}</Text>
                </ScalePressable>
              </FadeInView>
            ))}
          </View>

          {/* ---------- Saved Addresses ---------- */}
          <FadeInView delay={280} distance={14}>
            <SectionHeader
              icon="home-outline"
              title={t("saved_addresses_home")}
              subtitle={t("usual_places_hint")}
              action={t("manage")}
              onPress={() => router.push("/profile")}
            />
            <View style={s.savedRow}>
              <View style={{ flex: 1 }}>
                <ScalePressable
                  onPress={() =>
                    saved.home
                      ? router.push(`/book?type=local&pickup=${encodeURIComponent(saved.home)}`)
                      : router.push("/profile")
                  }
                  scaleTo={0.96}
                  style={s.savedCard}
                >
                  <View style={s.savedLeft}>
                    <Ionicons name="home-outline" size={18} color={colors.royalBlue} />
                    <View style={{ flex: 1 }}>
                      <Text style={s.savedTitle} numberOfLines={1}>
                        {saved.home ? t("place_home") : t("add_home")}
                      </Text>
                      {saved.home ? <Text style={s.savedSub} numberOfLines={1}>{saved.home}</Text> : null}
                    </View>
                  </View>
                  <Ionicons name={saved.home ? "arrow-forward" : "add"} size={17} color={colors.deepNavy} />
                </ScalePressable>
              </View>

              <View style={{ flex: 1 }}>
                <ScalePressable
                  onPress={() =>
                    saved.office
                      ? router.push(`/book?type=local&pickup=${encodeURIComponent(saved.office)}`)
                      : router.push("/profile")
                  }
                  scaleTo={0.96}
                  style={s.savedCard}
                >
                  <View style={s.savedLeft}>
                    <Ionicons name="briefcase-outline" size={18} color={colors.royalBlue} />
                    <View style={{ flex: 1 }}>
                      <Text style={s.savedTitle} numberOfLines={1}>
                        {saved.office ? t("office") : t("add_office")}
                      </Text>
                      {saved.office ? <Text style={s.savedSub} numberOfLines={1}>{saved.office}</Text> : null}
                    </View>
                  </View>
                  <Ionicons name={saved.office ? "arrow-forward" : "add"} size={17} color={colors.deepNavy} />
                </ScalePressable>
              </View>
            </View>
          </FadeInView>

          {/* ---------- Popular Vizag Routes ---------- */}
          <FadeInView delay={340} distance={14}>
            <SectionHeader
              icon="location-outline"
              title={t("popular_vizag_routes")}
              subtitle={t("quick_pickups_hint")}
              action={t("book_ride")}
              onPress={() => router.push("/book?type=local")}
            />
            <View style={s.localCard}>
              {popularPickup.slice(0, 3).map((place, index) => (
                <Pressable
                  key={place.primary}
                  accessibilityRole="button"
                  onPress={() => router.push(`/book?type=local&drop=${encodeURIComponent(place.fullLabel)}`)}
                  style={({ pressed }) => [
                    s.localRow,
                    index < 2 && s.localRowBorder,
                    pressed && { backgroundColor: colors.homeBg },
                  ]}
                >
                  <View style={s.localIcon}>
                    <Ionicons name="location-outline" size={17} color={colors.royalBlue} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.localTitle}>{place.primary}</Text>
                    <Text style={s.localMeta}>Visakhapatnam</Text>
                  </View>
                  <Ionicons name="arrow-forward" size={17} color={colors.deepNavy} />
                </Pressable>
              ))}
            </View>
          </FadeInView>

          {/* ---------- Continue where you left off ---------- */}
          {last ? (
            <View style={s.resumeCard}>
              <Image source={RESUME_IMAGE} style={s.resumeBgImage} resizeMode="cover" />
              <LinearGradient
                colors={["#FFFFFF", "rgba(255,255,255,0.95)", "rgba(220,235,255,0.65)", "rgba(220,235,255,0.12)"]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={s.resumeHeader}>
                <View style={s.resumeHeadLeft}>
                  <View style={s.sectionIcon}>
                    <Ionicons name="time-outline" size={18} color={colors.royalBlue} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.h2}>Continue where you left off</Text>
                    <Text style={s.sectionHint}>Your recent and in-progress bookings</Text>
                  </View>
                </View>
                <Pressable accessibilityRole="button" onPress={() => router.push("/bookings")} hitSlop={8} style={s.moreBtn}>
                  <Text style={s.more}>View all</Text>
                  <Ionicons name="chevron-forward" size={14} color={colors.royalBlue} />
                </Pressable>
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({ pathname: "/confirmed", params: { number: last.number } })}
                style={s.resumeInnerPill}
              >
                <View style={s.resumeIconBox}>
                  <Ionicons name="receipt-outline" size={19} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.resumeTitle} numberOfLines={1}>{last.title}</Text>
                  <Text style={s.resumeSub} numberOfLines={1}>{lastRoute || last.number}</Text>
                </View>
                <Ionicons name="arrow-forward" size={17} color={colors.royalBlue} />
              </Pressable>
            </View>
          ) : null}

          {/* ---------- Popular Outstation Routes ---------- */}
          <SectionHeader
            icon="navigate-outline"
            title="Popular Outstation Routes"
            subtitle="Start your next trip from Vizag"
            action="View all"
            onPress={() => router.push("/outstation")}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.horizontal}>
            {outstations.slice(0, 6).map((route) => {
              const fixed = vehicleOptions
                .map((v) => ({ vehicle: v, pricing: getOutstationPricing(route.slug, v.slug) }))
                .filter((x) => x.pricing.mode === "fixed" && x.pricing.price > 0)
                .sort((a, b) => (a.pricing.mode === "fixed" ? a.pricing.price : 0) - (b.pricing.mode === "fixed" ? b.pricing.price : 0));
              const cheapest = fixed[0];
              const isFixed = Boolean(cheapest && cheapest.pricing.mode === "fixed");
              const drop = route.name.replace(/^Vizag to /i, "");
              const carParam = cheapest
                ? cheapest.vehicle.slug === "swift-dzire"
                  ? "sedan"
                  : cheapest.vehicle.slug === "ertiga"
                    ? "suv"
                    : cheapest.vehicle.slug === "innova-crysta"
                      ? "innova_crysta"
                      : "tempo_traveller"
                : "";
              const book = () =>
                router.push(
                  `/book?type=outstation&drop=${encodeURIComponent(drop)}${isFixed ? "&round=1" : ""}${carParam ? `&car=${encodeURIComponent(carParam)}` : ""}`,
                );
              const payNow = () =>
                router.push(
                  `/book?type=outstation&pickup=Visakhapatnam&drop=${encodeURIComponent(drop)}&round=1${carParam ? `&car=${encodeURIComponent(carParam)}` : ""}&step=3`,
                );
              const photo = img(OUTSTATION_IMAGES[route.slug] ?? "/assets/Our Services car img's/outstation-bshtaxiservices.webp");
              return (
                <View key={route.slug} style={s.outstationCard}>
                  <Pressable accessibilityRole="button" onPress={book} style={s.outstationImgWrap}>
                    {photo ? <Image source={photo} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
                    <LinearGradient
                      colors={["rgba(8,43,89,0.08)", "rgba(8,43,89,0.85)"]}
                      style={StyleSheet.absoluteFill}
                    />
                    <View style={s.outstationImgOverlay}>
                      <Text style={s.outstationName} numberOfLines={1}>{route.name}</Text>
                      <View style={s.outstationMetaRow}>
                        <Ionicons name="car-outline" size={12} color="#DCE8FF" />
                        <Text style={s.outstationMeta} numberOfLines={1}>
                          {route.distanceKm ? `${route.distanceKm} km` : "Outstation trip"}
                          {route.driveTime ? `  ·  ${route.driveTime}` : ""}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                  <LinearGradient
                    colors={["#FFFFFF", "#EFF6FF"]}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={s.outstationFooter}
                  >
                    {isFixed && cheapest && cheapest.pricing.mode === "fixed" ? (
                      <>
                        <View style={s.outstationPricePill}>
                          <Text style={s.outstationPrice} numberOfLines={1}>
                            Fixed <Text style={s.outstationPriceBold}>₹{cheapest.pricing.price.toLocaleString("en-IN")}</Text>
                          </Text>
                        </View>
                        <Pressable accessibilityRole="button" onPress={payNow} style={s.cardPayBtn}>
                          <Ionicons name="card-outline" size={13} color="#FFFFFF" />
                          <Text style={s.cardPayText}>Pay ₹{cheapest.pricing.price.toLocaleString("en-IN")}</Text>
                        </Pressable>
                      </>
                    ) : (
                      <>
                        <View style={s.outstationPricePill}>
                          {route.costPerDay ? (
                            <Text style={s.outstationPrice} numberOfLines={1}>
                              From <Text style={s.outstationPriceBold}>₹{route.costPerDay.toLocaleString("en-IN")}</Text> / day
                            </Text>
                          ) : (
                            <Text style={s.outstationPrice}>Fare on request</Text>
                          )}
                        </View>
                        <Pressable accessibilityRole="button" onPress={book} style={s.circleArrow}>
                          <Ionicons name="arrow-forward" size={15} color={colors.deepNavy} />
                        </Pressable>
                      </>
                    )}
                  </LinearGradient>
                </View>
              );
            })}
          </ScrollView>

          {/* ---------- Our Services ---------- */}
          <SectionHeader
            icon="layers-outline"
            title="Our Services"
            subtitle="Travel options for every occasion"
            action="View all"
            onPress={() => router.push("/services")}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.horizontal}>
            {services.slice(0, 6).map((service) => {
              const photo = img(service.image);
              const fixed = SERVICE_FIXED[service.slug];
              const pickupForPay = pickupText.trim() || saved.home || "";
              return (
                <View key={service.slug} style={s.serviceCardWrap}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push(`/services/${service.slug}`)}
                    style={[s.serviceCard, !fixed && { height: 152 }]}
                  >
                    {photo ? <Image source={photo} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
                    <LinearGradient
                      colors={["rgba(8,43,89,0.92)", "rgba(8,43,89,0.48)", "rgba(8,43,89,0.08)"]}
                      start={{ x: 0, y: 0.7 }}
                      end={{ x: 1, y: 0.3 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <View style={s.serviceCardBody}>
                      <Text style={s.serviceTitle} numberOfLines={2}>{service.title}</Text>
                      {!fixed ? (
                        <View style={s.circleArrowWhite}>
                          <Ionicons name="arrow-forward" size={14} color={colors.deepNavy} />
                        </View>
                      ) : null}
                    </View>
                  </Pressable>
                  {fixed ? (
                    <LinearGradient
                      colors={["#FFFFFF", "#EFF6FF"]}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={s.outstationFooter}
                    >
                      <View style={s.outstationPricePill}>
                        <Text style={s.outstationPrice} numberOfLines={1}>
                          Fixed <Text style={s.outstationPriceBold}>{formatCurrency(fixed.fare)}</Text>
                        </Text>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => router.push(fixed.href(pickupForPay) as never)}
                        style={s.cardPayBtn}
                      >
                        <Ionicons name="card-outline" size={13} color="#FFFFFF" />
                        <Text style={s.cardPayText}>Pay {formatCurrency(fixed.fare)}</Text>
                      </Pressable>
                    </LinearGradient>
                  ) : null}
                </View>
              );
            })}
          </ScrollView>

          {/* ---------- Explore Destinations ---------- */}
          <SectionHeader
            icon="trail-sign-outline"
            title="Explore Destinations"
            subtitle="Places worth the journey"
            action="View all"
            onPress={() => router.push("/destinations")}
          />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.horizontal}>
            {destinations.slice(0, 6).map((d) => {
              const photo = img(d.image);
              const fixed = DESTINATION_FIXED[d.slug];
              return (
                <View key={d.slug} style={s.destCardWrap}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push(`/destinations/${d.slug}`)}
                    style={[s.destCard, !fixed && { height: 156 }]}
                  >
                    {photo ? <Image source={photo} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
                    <LinearGradient
                      colors={["transparent", "rgba(8,43,89,0.88)"]}
                      style={StyleSheet.absoluteFill}
                    />
                    <View style={s.destBody}>
                      <Text style={s.destTitle} numberOfLines={1}>{d.name}</Text>
                      <View style={s.destMetaRow}>
                        <Ionicons name="location-sharp" size={11} color="#DCE8FF" />
                        <Text style={s.destMeta} numberOfLines={1}>
                          {[d.distanceKm ? `${d.distanceKm} km` : null, d.driveTime].filter(Boolean).join("  ·  ")}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                  {fixed ? (
                    <LinearGradient
                      colors={["#FFFFFF", "#EFF6FF"]}
                      start={{ x: 0, y: 0.5 }}
                      end={{ x: 1, y: 0.5 }}
                      style={s.outstationFooter}
                    >
                      <View style={s.outstationPricePill}>
                        <Text style={s.outstationPrice} numberOfLines={1}>
                          Fixed <Text style={s.outstationPriceBold}>{formatCurrency(fixed.fare)}</Text>
                        </Text>
                      </View>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => router.push(fixed.href as never)}
                        style={s.cardPayBtn}
                      >
                        <Ionicons name="card-outline" size={13} color="#FFFFFF" />
                        <Text style={s.cardPayText}>Pay {formatCurrency(fixed.fare)}</Text>
                      </Pressable>
                    </LinearGradient>
                  ) : null}
                </View>
              );
            })}
          </ScrollView>

          {/* ---------- Need Help Footer Support Card ---------- */}
          <FadeInView delay={400} distance={14}>
            <LinearGradient
              colors={["#FFFFFF", "#EAF2FF"]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              style={s.helpCard}
            >
              <View style={s.helpLeft}>
                <View style={s.helpIcon}>
                  <Ionicons name="headset" size={22} color={colors.royalBlue} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.helpTitle}>Need help choosing a ride?</Text>
                  <Text style={s.helpText}>Our team is happy to help you plan your trip.</Text>
                </View>
              </View>
              <View style={s.helpActions}>
                <ScalePressable accessibilityLabel="Call Us" onPress={callSupport} scaleTo={0.93} style={s.callPill}>
                  <Ionicons name="call" size={15} color={colors.royalBlue} />
                  <Text style={s.callPillText}>Call Us</Text>
                </ScalePressable>
                <ScalePressable
                  accessibilityLabel="WhatsApp"
                  onPress={() => whatsappSupport()}
                  scaleTo={0.93}
                  style={[s.waPill, { overflow: "hidden" }]}
                >
                  <ShimmerOverlay interval={4400} />
                  <Ionicons name="logo-whatsapp" size={16} color="#FFFFFF" />
                  <Text style={s.waPillText}>WhatsApp</Text>
                </ScalePressable>
              </View>
            </LinearGradient>
          </FadeInView>
      </KeyboardSafeScrollView>

      <HomeUpdatePrompt onVisibilityChange={setUpdateVisible} />

      <Modal visible={!!offerPopup && !updateVisible} transparent animationType="fade" onRequestClose={dismissOffer}>
        <View style={s.offerOverlay}>
          <View style={s.offerModal}>
            <Pressable style={s.offerClose} onPress={dismissOffer}>
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
            <Ionicons name="gift-outline" size={36} color={colors.royalBlue} />
            <Text style={s.offerTitle}>{offerPopup?.title}</Text>
            <Text style={s.offerMessage}>{offerPopup?.message}</Text>
            <Button
              label={offerPopup?.actionLabel || "View offers"}
              onPress={() => {
                dismissOffer();
                router.push("/offers");
              }}
            />
            <Pressable onPress={dismissOffer}>
              <Text style={s.offerDismiss}>Not now</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  scrollContent: { paddingBottom: 28 },

  heroContainer: { marginBottom: 14 },
  heroBg: { minHeight: 262, backgroundColor: colors.deepNavy },
  heroBgImage: { opacity: 0.92 },
  heroInner: { paddingHorizontal: 16, paddingBottom: 56 },
  topBar: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10, minHeight: 56 },
  logo: { width: 215, height: 56, flexShrink: 1 },
  topActions: { flexDirection: "row", alignItems: "center", gap: 10 },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.royalBlue,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: { fontFamily: fonts.bold, fontSize: 15, color: "#FFFFFF" },
  signInBtn: {
    height: 36,
    paddingHorizontal: 13,
    borderRadius: 18,
    backgroundColor: colors.royalBlue,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  signInText: { fontFamily: fonts.bold, fontSize: 13, color: "#FFFFFF" },

  greeting: { marginTop: 14, fontFamily: fonts.bold, fontSize: 16, color: "#FFFFFF" },
  heroSub: { marginTop: 3, fontFamily: fonts.body, fontSize: 12.5, lineHeight: 17, color: "#D4E3FA" },
  heroTitle: {
    marginTop: 10,
    fontFamily: fonts.heading,
    fontSize: 32,
    lineHeight: 37,
    color: "#FFFFFF",
  },
  heroTitleGold: { color: colors.gold },

  bookingCard: {
    marginTop: -38,
    marginHorizontal: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 12,
    gap: 11,
    borderWidth: 1,
    borderColor: "#E3ECF7",
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
  inputsRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  inputBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F6F9FE",
    borderWidth: 1,
    borderColor: "#E2EAF5",
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 54,
  },
  inputBoxActive: {
    borderColor: colors.royalBlue,
    backgroundColor: "#FFFFFF",
  },
  inputTextWrap: { flex: 1 },
  inputLabel: { fontFamily: fonts.semibold, fontSize: 10.5, color: "#64748B" },
  inputValue: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.deepNavy,
    padding: 0,
    marginTop: 1,
  },
  swapBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#EBF3FF",
    borderWidth: 1,
    borderColor: "#D6E5FC",
    alignItems: "center",
    justifyContent: "center",
  },
  ctaBtn: {
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.gold,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 3,
  },
  ctaText: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  ctaRow: { flexDirection: "row", gap: 8 },
  payBtn: {
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.royalBlue,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    shadowColor: colors.royalBlue,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.26,
    shadowRadius: 8,
    elevation: 3,
  },
  payBtnText: { fontFamily: fonts.bold, fontSize: 14.5, color: "#FFFFFF" },

  suggestWrap: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2EAF5",
    backgroundColor: "#F9FBFF",
    overflow: "hidden",
  },
  suggestRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 11,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#EEF2F7",
  },
  suggestTopRow: { borderTopWidth: 0, backgroundColor: "#EBF3FF" },
  suggestIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  suggestGpsText: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.royalBlue },
  locError: { paddingHorizontal: 11, paddingVertical: 6, fontFamily: fonts.body, fontSize: 11.5, color: colors.danger },
  suggestTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  suggestTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy, flexShrink: 1 },
  suggestSub: { fontFamily: fonts.body, fontSize: 11, color: "#64748B" },
  suggestBadge: { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 },
  suggestBadgeText: { fontFamily: fonts.bold, fontSize: 9.5 },
  suggestPricePill: { backgroundColor: "#EBF3FF", borderRadius: 9, paddingHorizontal: 8, paddingVertical: 4 },
  suggestPrice: { fontFamily: fonts.bold, fontSize: 12, color: colors.royalBlue },
  suggestEmpty: { padding: 12, fontFamily: fonts.body, fontSize: 12, color: "#64748B" },
  suggestClose: { paddingVertical: 8, alignItems: "center", borderTopWidth: 1, borderTopColor: "#EEF2F7", backgroundColor: "#FFFFFF" },
  suggestCloseText: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.royalBlue },

  quoteStrip: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#D6E5FC",
    backgroundColor: "#F4F8FF",
    padding: 10,
    gap: 8,
  },
  quoteTop: { flexDirection: "row", alignItems: "center", gap: 7 },
  quoteTag: { backgroundColor: "#EBF3FF", borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3 },
  quoteTagText: { fontFamily: fonts.bold, fontSize: 10, color: colors.royalBlue },
  quoteTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 12.5, color: colors.deepNavy },
  quoteBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  datePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D6E5FC",
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  dateText: { fontFamily: fonts.bold, fontSize: 12, color: colors.deepNavy },
  fixedFareBox: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  fixedFareLabel: { fontFamily: fonts.semibold, fontSize: 11, color: "#64748B" },
  fixedFareVal: { fontFamily: fonts.heading, fontSize: 17, color: colors.royalBlue },
  onCallVal: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy },

  trustBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 14,
    paddingVertical: 8,
    paddingHorizontal: 4,
    marginBottom: 8,
  },
  trustItem: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5 },
  trustText: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.deepNavy },
  trustDivider: { width: 1, height: 14, backgroundColor: "#D8E2F0" },

  quickGrid: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 14,
    marginBottom: 18,
  },
  quickTile: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: "center",
    gap: 4,
  },
  quickTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy, textAlign: "center" },
  quickSub: { fontFamily: fonts.body, fontSize: 9.5, lineHeight: 13, color: "#526581", textAlign: "center" },

  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    marginTop: 6,
    marginBottom: 10,
    gap: 8,
  },
  sectionLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9 },
  sectionIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: "#EBF3FF",
    alignItems: "center",
    justifyContent: "center",
  },
  h2: { fontFamily: fonts.bold, fontSize: 16.5, color: colors.deepNavy },
  sectionHint: { marginTop: 1, fontFamily: fonts.body, fontSize: 11.5, color: "#64748B" },
  moreBtn: { flexDirection: "row", alignItems: "center", gap: 2, paddingVertical: 4 },
  more: { fontFamily: fonts.semibold, fontSize: 12.5, color: colors.royalBlue },

  savedRow: { flexDirection: "row", gap: 10, paddingHorizontal: 14, marginBottom: 18 },
  savedCard: {
    flex: 1,
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3ECF7",
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  savedLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  savedTitle: { fontFamily: fonts.semibold, fontSize: 13, color: colors.deepNavy },
  savedSub: { fontFamily: fonts.body, fontSize: 10, color: "#64748B", marginTop: 1 },

  localCard: {
    marginHorizontal: 14,
    marginBottom: 18,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#E3ECF7",
    paddingHorizontal: 12,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  localRow: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingVertical: 8,
  },
  localRowBorder: { borderBottomWidth: 1, borderBottomColor: "#EEF2F7" },
  localIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#EBF3FF",
    alignItems: "center",
    justifyContent: "center",
  },
  localTitle: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  localMeta: { marginTop: 1, fontFamily: fonts.body, fontSize: 11, color: "#64748B" },

  resumeCard: {
    marginHorizontal: 14,
    marginBottom: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DCE6F5",
    backgroundColor: "#FFFFFF",
    padding: 13,
    gap: 11,
    overflow: "hidden",
  },
  resumeBgImage: { position: "absolute", right: 0, top: 0, bottom: 0, width: "52%", opacity: 0.85 },
  resumeHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  resumeHeadLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9 },
  resumeInnerPill: {
    width: "76%",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#DCE6F5",
    padding: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  resumeIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.royalBlue,
    alignItems: "center",
    justifyContent: "center",
  },
  resumeTitle: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  resumeSub: { marginTop: 1, fontFamily: fonts.body, fontSize: 11, color: "#64748B" },

  horizontal: { paddingHorizontal: 14, gap: 11, paddingBottom: 4, marginBottom: 16 },
  outstationCard: {
    width: 218,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3ECF7",
    overflow: "hidden",
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  outstationImgWrap: { height: 104, justifyContent: "flex-end" },
  outstationImgOverlay: { padding: 11, gap: 2 },
  outstationName: { fontFamily: fonts.bold, fontSize: 15.5, color: "#FFFFFF" },
  outstationMetaRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  outstationMeta: { fontFamily: fonts.semibold, fontSize: 11, color: "#DCE8FF" },
  outstationFooter: {
    minHeight: 46,
    paddingHorizontal: 11,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  outstationPricePill: {
    flex: 1,
    backgroundColor: "#EBF3FF",
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  outstationPrice: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.royalBlue },
  outstationPriceBold: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.royalBlue },
  circleArrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DCE6F5",
    alignItems: "center",
    justifyContent: "center",
  },
  cardPayBtn: {
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.royalBlue,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  cardPayText: { fontFamily: fonts.bold, fontSize: 11.5, color: "#FFFFFF" },

  serviceCardWrap: {
    width: 226,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3ECF7",
    overflow: "hidden",
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  serviceCard: {
    width: "100%",
    height: 106,
    justifyContent: "flex-end",
  },
  serviceCardBody: {
    padding: 12,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
  },
  serviceTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 14.5, lineHeight: 19, color: "#FFFFFF" },
  circleArrowWhite: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  destCardWrap: {
    width: 214,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E3ECF7",
    overflow: "hidden",
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
  },
  destCard: {
    width: "100%",
    height: 110,
    justifyContent: "flex-end",
  },
  destBody: { padding: 11, gap: 3 },
  destTitle: { fontFamily: fonts.bold, fontSize: 15, color: "#FFFFFF" },
  destMetaRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  destMeta: { fontFamily: fonts.semibold, fontSize: 11, color: "#DCE8FF" },

  helpCard: {
    marginHorizontal: 14,
    marginTop: 4,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DCE6F5",
    padding: 14,
    gap: 11,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
  },
  helpLeft: { flexDirection: "row", alignItems: "center", gap: 10, flexGrow: 1, minWidth: 190 },
  helpIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#EBF3FF",
    alignItems: "center",
    justifyContent: "center",
  },
  helpTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy },
  helpText: { marginTop: 2, fontFamily: fonts.body, fontSize: 11, color: "#64748B" },
  helpActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  callPill: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#D6E5FC",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  callPillText: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.royalBlue },
  waPill: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
    backgroundColor: colors.success,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  waPillText: { fontFamily: fonts.bold, fontSize: 12.5, color: "#FFFFFF" },

  offerOverlay: { flex: 1, backgroundColor: "rgba(8,43,89,0.5)", alignItems: "center", justifyContent: "center", padding: 22 },
  offerModal: { width: "100%", maxWidth: 420, backgroundColor: "#FFFFFF", borderRadius: 24, padding: 24, alignItems: "center", gap: 12 },
  offerClose: { alignSelf: "flex-end", padding: 4 },
  offerTitle: { fontFamily: fonts.heading, fontSize: 22, color: colors.deepNavy, textAlign: "center" },
  offerMessage: { fontFamily: fonts.body, fontSize: 14, color: colors.textMuted, lineHeight: 21, textAlign: "center" },
  offerDismiss: { color: colors.textMuted, fontFamily: fonts.semibold, paddingVertical: 8 },
});
