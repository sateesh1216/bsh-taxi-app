import { useCallback, useState } from "react";
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import Svg, { Rect } from "react-native-svg";
import { Button } from "../../components/Button";
import { ScalePressable } from "../../components/Motion";
import {
  DriverAvatar,
  RideShareAuthGate,
  RideShareErrorBanner,
  RideShareHeroHeader,
} from "../../components/RideSharing";
import { formatCurrency } from "../../lib/booking";
import { useAuth } from "../../lib/auth";
import { useLightStatusBar } from "../../lib/statusBar";
import { carImageFor, describeRideShareError, formatShortDate, formatTime12h } from "../../lib/rideSharing";
import {
  getCreatorEarnings,
  getCreatorProfile,
  getMyTripsDashboard,
  listRideNotifications,
  type CreatorEarningsAnalytics,
  type MyTripsDashboard,
  type RideCreatorProfile,
} from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

export default function RideCreatorDashboard() {
  useLightStatusBar();
  const { user } = useAuth();
  const [profile, setProfile] = useState<RideCreatorProfile | null>(null);
  const [dash, setDash] = useState<MyTripsDashboard | null>(null);
  const [earnings, setEarnings] = useState<CreatorEarningsAnalytics | null>(null);
  const [unread, setUnread] = useState(0);
  const [tripTab, setTripTab] = useState<"upcoming" | "completed" | "cancelled">("upcoming");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (!user) { setLoading(false); return; }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [p, d, e, n] = await Promise.all([
        getCreatorProfile().catch(() => null),
        getMyTripsDashboard(),
        getCreatorEarnings("monthly").catch(() => null),
        listRideNotifications().catch(() => ({ notifications: [], unreadCount: 0 })),
      ]);
      setProfile(p);
      setDash(d);
      setEarnings(e);
      setUnread(n.unreadCount);
    } catch (err) {
      setError(describeRideShareError(err).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  if (!user) {
    return (
      <View style={s.root}>
        <RideShareHeroHeader title="Ride Creator" goldWord="Dashboard" subtitle="Manage your shared trips, earnings and passengers." icon="people" />
        <View style={{ padding: 16 }}>
          <RideShareAuthGate title="Sign in as Ride Creator" />
        </View>
      </View>
    );
  }

  const upcomingList = (dash?.created ?? []).filter((t) => t.status !== "completed" && t.status !== "cancelled");
  const previewList = tripTab === "upcoming" ? upcomingList : tripTab === "completed" ? (dash?.completed ?? []) : (dash?.cancelled ?? []);
  const trend = earnings?.trend ?? [];
  const maxTrend = Math.max(1, ...trend.map((t) => t.earnings));

  return (
    <View style={s.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 38 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} colors={[colors.royalBlue]} />}
      >
        <RideShareHeroHeader
          title="Ride Creator"
          goldWord="Dashboard"
          subtitle="Manage your shared trips, earnings and passengers."
          icon="people"
          unreadCount={unread}
          bottomExtra={44}
        />

        <View style={s.body}>
          {/* Creator Profile + 4-Column KPI Card (matches Screenshot 3!) */}
          <View style={s.card}>
            <View style={s.profileRow}>
              <DriverAvatar name={user.name || user.email} photo={profile?.photo_url || user.photo} size={48} verified={profile?.verification_status === "verified"} />
              <View style={{ flex: 1 }}>
                <Text style={s.profileName} numberOfLines={1}>{user.name || "Ride Creator"}</Text>
                <View style={s.inline}>
                  {profile?.rating ? (
                    <>
                      <Ionicons name="star" size={12} color="#F59E0B" />
                      <Text style={s.ratingTxt}>{profile.rating.toFixed(1)} ({profile.reviews_count ?? 0} reviews)</Text>
                    </>
                  ) : (
                    <Text style={s.ratingTxt}>{profile ? "Ride Creator" : "Complete profile setup"}</Text>
                  )}
                </View>
              </View>
              <Pressable onPress={() => router.push("/ride-sharing/creator-onboarding")} style={s.vehicleCol}>
                <Image source={carImageFor(profile?.vehicle_type, profile?.vehicle_model)} style={s.carImg} resizeMode="contain" />
                <Text style={s.vehicleModel} numberOfLines={1}>{profile?.vehicle_model || "Add Car"}</Text>
                {profile?.vehicle_registration ? <Text style={s.vehicleReg}>{profile.vehicle_registration}</Text> : null}
              </Pressable>
            </View>

            <View style={s.kpiRow}>
              <View style={[s.kpiBox, { backgroundColor: "#EFF6FF" }]}>
                <Text style={s.kpiVal}>{dash?.stats.total_created_trips ?? 0}</Text>
                <Text style={s.kpiLbl}>Trips</Text>
              </View>
              <View style={[s.kpiBox, { backgroundColor: "#E8F8F0" }]}>
                <Text style={s.kpiVal}>{dash?.stats.total_passengers ?? 0}</Text>
                <Text style={s.kpiLbl}>Passengers</Text>
              </View>
              <View style={[s.kpiBox, { backgroundColor: "#FFF8E6" }]}>
                <Text style={s.kpiVal}>{formatCurrency(dash?.stats.total_earnings ?? 0)}</Text>
                <Text style={s.kpiLbl}>Earnings</Text>
              </View>
              <View style={[s.kpiBox, { backgroundColor: "#F3EEFF" }]}>
                <Text style={s.kpiVal}>{profile?.rating ? profile.rating.toFixed(1) : "—"}</Text>
                <Text style={s.kpiLbl}>Rating</Text>
              </View>
            </View>

            <Button label="Create New Shared Trip →" variant="gold" onPress={() => router.push("/ride-sharing/create")} />
          </View>

          {error ? <RideShareErrorBanner message={error} onRetry={() => void load()} /> : null}

          {/* Earnings Overview Card */}
          <Pressable onPress={() => router.push("/ride-sharing/earnings")} style={s.card}>
            <View style={s.cardHead}>
              <View style={s.inline}>
                <Ionicons name="bar-chart" size={17} color={colors.royalBlue} />
                <Text style={s.cardTitle}>Earnings Overview</Text>
              </View>
              <Text style={s.linkTxt}>Analytics ›</Text>
            </View>
            <View style={s.earnRow}>
              <View style={{ flex: 1 }}>
                <Text style={s.earnVal}>{formatCurrency(earnings?.net_earnings ?? dash?.stats.net_earnings ?? 0)}</Text>
                <Text style={s.earnSub}>Net earnings (this month)</Text>
              </View>
              <Svg width={120} height={44}>
                {(trend.length ? trend.slice(-6) : []).map((pt, i) => {
                  const h = Math.max(6, Math.round((pt.earnings / maxTrend) * 38));
                  return <Rect key={pt.label} x={i * 20} y={42 - h} width={14} height={h} rx={3} fill={i === trend.slice(-6).length - 1 ? colors.royalBlue : "#93C5FD"} />;
                })}
              </Svg>
            </View>
          </Pressable>

          {/* My Shared Trips Preview */}
          <View style={s.card}>
            <View style={s.cardHead}>
              <View style={s.inline}>
                <Ionicons name="car-outline" size={17} color={colors.royalBlue} />
                <Text style={s.cardTitle}>My Shared Trips</Text>
              </View>
              <Pressable onPress={() => router.push("/ride-sharing/my-trips")} hitSlop={8}>
                <Text style={s.linkTxt}>View All ›</Text>
              </Pressable>
            </View>

            <View style={s.tabsBar}>
              {([
                { id: "upcoming", label: `Upcoming (${upcomingList.length})` },
                { id: "completed", label: `Completed (${dash?.completed.length ?? 0})` },
                { id: "cancelled", label: `Cancelled (${dash?.cancelled.length ?? 0})` },
              ] as const).map((t) => (
                <Pressable key={t.id} onPress={() => setTripTab(t.id)} style={[s.tabBtn, tripTab === t.id && s.tabBtnOn]}>
                  <Text style={[s.tabTxt, tripTab === t.id && s.tabTxtOn]}>{t.label}</Text>
                </Pressable>
              ))}
            </View>

            {loading ? (
              <ActivityIndicator color={colors.royalBlue} style={{ paddingVertical: 14 }} />
            ) : previewList.length === 0 ? (
              <Text style={s.emptyTxt}>No {tripTab} trips yet.</Text>
            ) : (
              <View style={{ gap: 8 }}>
                {previewList.slice(0, 3).map((t) => (
                  <Pressable key={t.id} onPress={() => router.push(`/ride-sharing/${encodeURIComponent(t.id)}`)} style={s.miniTrip}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={s.miniRoute} numberOfLines={1}>{t.pickup_location} → {t.destination_location}</Text>
                      <Text style={s.miniMeta}>{formatShortDate(t.travel_date)} · {formatTime12h(t.departure_time)}</Text>
                    </View>
                    <View style={s.seatsPill}>
                      <Text style={s.seatsTxt}>
                        {tripTab === "completed" ? formatCurrency(t.total_fare) : `${t.available_seats} Left`}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
                  </Pressable>
                ))}
              </View>
            )}
          </View>

          {/* 4 Bottom Tiles (matches Screenshot 3!) */}
          <View style={s.bottomGrid}>
            <ScalePressable onPress={() => router.push("/ride-sharing/requests")} style={[s.bTile, { backgroundColor: "#EFF6FF", borderColor: "#C7DAFF" }]}>
              <Ionicons name="people" size={22} color={colors.royalBlue} />
              <Text style={s.bTileTxt}>Passenger{"\n"}Requests</Text>
            </ScalePressable>
            <ScalePressable onPress={() => router.push("/ride-sharing/my-trips")} style={[s.bTile, { backgroundColor: "#E8F8F0", borderColor: "#BDEBD4" }]}>
              <Ionicons name="calendar" size={22} color="#059669" />
              <Text style={s.bTileTxt}>My{"\n"}Trips</Text>
            </ScalePressable>
            <ScalePressable onPress={() => router.push("/ride-sharing/earnings")} style={[s.bTile, { backgroundColor: "#FFF8E6", borderColor: "#FDE3A7" }]}>
              <Ionicons name="bar-chart" size={22} color="#D97706" />
              <Text style={s.bTileTxt}>Earnings{"\n"}Report</Text>
            </ScalePressable>
            <ScalePressable onPress={() => router.push("/ride-sharing/reviews")} style={[s.bTile, { backgroundColor: "#F3EEFF", borderColor: "#DDD6FE" }]}>
              <Ionicons name="star" size={22} color="#6D28D9" />
              <Text style={s.bTileTxt}>Ratings &{"\n"}Reviews</Text>
            </ScalePressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  body: { paddingHorizontal: 14, marginTop: -26, gap: 11 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 13,
    gap: 11,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  profileRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  profileName: { fontFamily: fonts.bold, fontSize: 15.5, color: colors.deepNavy },
  inline: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingTxt: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.textMuted },
  vehicleCol: { alignItems: "center", borderLeftWidth: 1, borderLeftColor: "#EEF3FA", paddingLeft: 10, maxWidth: 106 },
  carImg: { width: 66, height: 34 },
  vehicleModel: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.deepNavy },
  vehicleReg: { fontFamily: fonts.semibold, fontSize: 9.5, color: colors.textMuted },

  kpiRow: { flexDirection: "row", gap: 6 },
  kpiBox: { flex: 1, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 3, alignItems: "center", gap: 1 },
  kpiVal: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  kpiLbl: { fontFamily: fonts.semibold, fontSize: 9.8, color: colors.textMuted },

  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardTitle: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.deepNavy },
  linkTxt: { fontFamily: fonts.bold, fontSize: 12, color: colors.royalBlue },
  earnRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  earnVal: { fontFamily: fonts.heading, fontSize: 22, color: colors.deepNavy },
  earnSub: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textMuted },

  tabsBar: { flexDirection: "row", backgroundColor: "#F4F7FC", borderRadius: 999, padding: 3 },
  tabBtn: { flex: 1, height: 32, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  tabBtnOn: { backgroundColor: colors.gold },
  tabTxt: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.textMuted },
  tabTxtOn: { fontFamily: fonts.bold, color: colors.deepNavy },

  emptyTxt: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted, textAlign: "center", paddingVertical: 10 },
  miniTrip: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#F6F9FE", borderRadius: 12, padding: 10 },
  miniRoute: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.deepNavy },
  miniMeta: { fontFamily: fonts.body, fontSize: 11, color: colors.textMuted },
  seatsPill: { backgroundColor: "#E8F8F0", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  seatsTxt: { fontFamily: fonts.bold, fontSize: 10.5, color: "#0D7A48" },

  bottomGrid: { flexDirection: "row", gap: 7 },
  bTile: { flex: 1, borderRadius: 14, borderWidth: 1, paddingVertical: 11, paddingHorizontal: 3, alignItems: "center", gap: 5 },
  bTileTxt: { fontFamily: fonts.bold, fontSize: 10, color: colors.deepNavy, textAlign: "center", lineHeight: 13 },
});
