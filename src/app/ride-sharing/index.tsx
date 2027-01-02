import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ScalePressable, TaxiRouteMotion } from "../../components/Motion";
import {
  CreatorSummaryStrip,
  RideShareEmptyState,
  RideShareErrorBanner,
  RideShareHeroHeader,
  SharedTripCard,
} from "../../components/RideSharing";
import { useAuth } from "../../lib/auth";
import { useLightStatusBar } from "../../lib/statusBar";
import { describeRideShareError } from "../../lib/rideSharing";
import {
  getMyTripsDashboard,
  listRideNotifications,
  searchSharedTrips,
  type MyTripsDashboard,
  type SharedTrip,
} from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

export default function RideSharingHub() {
  useLightStatusBar();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const [trips, setTrips] = useState<SharedTrip[]>([]);
  const [dashboard, setDashboard] = useState<MyTripsDashboard | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const list = await searchSharedTrips({ limit: 5 });
      setTrips(list);
      if (user) {
        const [dash, notif] = await Promise.all([
          getMyTripsDashboard().catch(() => null),
          listRideNotifications().catch(() => ({ notifications: [], unreadCount: 0 })),
        ]);
        setDashboard(dash);
        setUnreadCount(notif.unreadCount);
      } else {
        setDashboard(null);
        setUnreadCount(0);
      }
    } catch (e) {
      setTrips([]);
      setError(describeRideShareError(e).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const activeCreated = dashboard?.created.find(
    (t) => t.status === "open" || t.status === "full" || t.status === "in_progress",
  );

  return (
    <View style={s.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 28 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} colors={[colors.royalBlue]} />
        }
      >
        <RideShareHeroHeader
          title="Trip"
          goldWord="Sharing"
          subtitle="Share rides, split costs and travel together across Vizag."
          icon="people"
          unreadCount={unreadCount}
          bottomExtra={44}
        />

        {/* Floating Choice Card (matches screenshot 2) */}
        <View style={s.choiceCard}>
          <TaxiRouteMotion />
          <Text style={s.choiceHeading}>Choose how you want to use Trip Sharing</Text>

          <ScalePressable
            accessibilityLabel="Join a Trip"
            onPress={() => router.push("/ride-sharing/join")}
            style={s.joinTile}
          >
            <View style={s.joinIconWrap}>
              <Ionicons name="people" size={28} color={colors.royalBlue} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={s.tileTitle}>Join a Trip</Text>
              <Text style={s.tileDesc}>
                Find existing shared rides, check details and send a join request.
              </Text>
              <View style={s.roleBadgeBlue}>
                <Text style={s.roleBadgeBlueText}>Passenger</Text>
              </View>
            </View>
            <View style={s.chevronCircleBlue}>
              <Ionicons name="chevron-forward" size={18} color={colors.royalBlue} />
            </View>
          </ScalePressable>

          <ScalePressable
            accessibilityLabel="Create a Trip"
            onPress={() => router.push("/ride-sharing/create")}
            style={s.createTile}
          >
            <View style={s.createIconWrap}>
              <Ionicons name="car-sport" size={28} color="#B45309" />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={s.tileTitle}>Create a Trip</Text>
              <Text style={s.tileDesc}>
                Offer a ride, set your route, seat sharing and let others join.
              </Text>
              <View style={s.roleBadgeAmber}>
                <Text style={s.roleBadgeAmberText}>Ride Creator</Text>
              </View>
            </View>
            <View style={s.chevronCircleAmber}>
              <Ionicons name="chevron-forward" size={18} color="#B45309" />
            </View>
          </ScalePressable>

          {/* Benefits strip */}
          <View style={s.benefitsRow}>
            <View style={s.benefitItem}>
              <Ionicons name="cash-outline" size={20} color="#D97706" />
              <Text style={s.benefitTitle}>Save Cost</Text>
              <Text style={s.benefitSub}>Split fare with co-travelers</Text>
            </View>
            <View style={s.benefitDivider} />
            <View style={s.benefitItem}>
              <Ionicons name="people-outline" size={20} color={colors.royalBlue} />
              <Text style={s.benefitTitle}>Travel Together</Text>
              <Text style={s.benefitSub}>Safe & verified riders</Text>
            </View>
            <View style={s.benefitDivider} />
            <View style={s.benefitItem}>
              <Ionicons name="leaf-outline" size={20} color={colors.success} />
              <Text style={s.benefitTitle}>Eco Friendly</Text>
              <Text style={s.benefitSub}>Fewer vehicles, cleaner Vizag</Text>
            </View>
          </View>
        </View>

        <View style={s.body}>
          {/* Quick Links for Creator & Requests */}
          <View style={s.quickLinks}>
            <ScalePressable onPress={() => router.push("/ride-sharing/my-trips")} style={s.quickBtn}>
              <Ionicons name="calendar-outline" size={18} color={colors.royalBlue} />
              <Text style={s.quickBtnText}>My Trips</Text>
            </ScalePressable>
            <ScalePressable onPress={() => router.push("/ride-sharing/requests")} style={s.quickBtn}>
              <Ionicons name="mail-unread-outline" size={18} color="#D97706" />
              <Text style={s.quickBtnText}>
                Requests{(dashboard?.stats.pending_incoming_requests ?? 0) > 0 ? ` (${dashboard?.stats.pending_incoming_requests})` : ""}
              </Text>
            </ScalePressable>
            <ScalePressable onPress={() => router.push("/ride-sharing/creator")} style={s.quickBtn}>
              <Ionicons name="speedometer-outline" size={18} color="#059669" />
              <Text style={s.quickBtnText}>Creator Hub</Text>
            </ScalePressable>
          </View>

          {activeCreated ? (
            <CreatorSummaryStrip
              tripCode={activeCreated.trip_code}
              pendingCount={dashboard?.stats.pending_incoming_requests ?? 0}
              remainingSeats={activeCreated.available_seats}
              onPress={() => router.push({ pathname: "/ride-sharing/requests", params: { tripId: activeCreated.id } })}
            />
          ) : null}

          {error ? <RideShareErrorBanner message={error} onRetry={() => void load()} /> : null}

          {/* My Shared Trips Preview */}
          <View style={s.sectionHead}>
            <View style={s.sectionLeft}>
              <Ionicons name="time-outline" size={18} color={colors.royalBlue} />
              <Text style={s.sectionTitle}>My Shared Trips</Text>
            </View>
            <Pressable onPress={() => router.push("/ride-sharing/my-trips")} style={s.viewAll}>
              <Text style={s.viewAllText}>View All</Text>
              <Ionicons name="chevron-forward" size={14} color={colors.royalBlue} />
            </Pressable>
          </View>

          {!user ? (
            <RideShareEmptyState
              icon="person-outline"
              title="Sign in to track your shared trips"
              message="View trips you created, joined rides, and pending passenger requests."
              actionLabel="Sign in"
              onAction={() => router.push("/login")}
            />
          ) : dashboard && (dashboard.created.length > 0 || dashboard.joined.length > 0) ? (
            <View style={s.mySummaryCard}>
              <View style={s.myStatRow}>
                <View style={s.myStatBox}>
                  <Text style={s.myStatVal}>{dashboard.created.length}</Text>
                  <Text style={s.myStatLbl}>Created</Text>
                </View>
                <View style={s.myStatBox}>
                  <Text style={s.myStatVal}>{dashboard.joined.length}</Text>
                  <Text style={s.myStatLbl}>Joined</Text>
                </View>
                <View style={s.myStatBox}>
                  <Text style={[s.myStatVal, { color: "#D97706" }]}>{dashboard.pendingRequests.length}</Text>
                  <Text style={s.myStatLbl}>Pending</Text>
                </View>
                <View style={s.myStatBox}>
                  <Text style={[s.myStatVal, { color: colors.success }]}>{dashboard.acceptedRequests.length}</Text>
                  <Text style={s.myStatLbl}>Accepted</Text>
                </View>
              </View>
            </View>
          ) : (
            <RideShareEmptyState
              icon="car-outline"
              title="No shared trips yet"
              message="Join a trip or create one to get started."
            />
          )}

          {/* Available Shared Trips */}
          <View style={[s.sectionHead, { marginTop: 8 }]}>
            <View style={s.sectionLeft}>
              <Ionicons name="navigate-outline" size={18} color="#059669" />
              <Text style={s.sectionTitle}>Available Shared Trips</Text>
            </View>
            <Pressable onPress={() => router.push("/ride-sharing/join")} style={s.viewAll}>
              <Text style={s.viewAllText}>Search</Text>
              <Ionicons name="chevron-forward" size={14} color={colors.royalBlue} />
            </Pressable>
          </View>

          {loading ? (
            <ActivityIndicator color={colors.royalBlue} style={{ paddingVertical: 26 }} />
          ) : trips.length === 0 ? (
            <RideShareEmptyState
              icon="compass-outline"
              title="No open trips right now"
              message="Be the first to offer a shared ride on your route and split travel costs."
              actionLabel="Create a Trip"
              onAction={() => router.push("/ride-sharing/create")}
            />
          ) : (
            <View style={{ gap: 10 }}>
              {trips.map((trip) => (
                <SharedTripCard
                  key={trip.id}
                  trip={trip}
                  onPress={() => router.push(`/ride-sharing/${encodeURIComponent(trip.id)}`)}
                  onAction={() =>
                    trip.is_owner
                      ? router.push({ pathname: "/ride-sharing/requests", params: { tripId: trip.id } })
                      : router.push(`/ride-sharing/${encodeURIComponent(trip.id)}`)
                  }
                />
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  choiceCard: {
    marginTop: -28,
    marginHorizontal: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 15,
    gap: 12,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 5,
  },
  choiceHeading: { fontFamily: fonts.bold, fontSize: 16, color: colors.deepNavy, textAlign: "center" },
  joinTile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#EFF6FF",
    borderWidth: 1,
    borderColor: "#C8DDFC",
    borderRadius: 18,
    padding: 13,
  },
  createTile: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFF8E6",
    borderWidth: 1,
    borderColor: "#FDE3A7",
    borderRadius: 18,
    padding: 13,
  },
  joinIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  createIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  tileTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.deepNavy },
  tileDesc: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16.5, color: "#475569" },
  roleBadgeBlue: {
    alignSelf: "flex-start",
    backgroundColor: "#DBEAFE",
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 2.5,
    marginTop: 2,
  },
  roleBadgeBlueText: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.royalBlue },
  roleBadgeAmber: {
    alignSelf: "flex-start",
    backgroundColor: "#FDE68A",
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 2.5,
    marginTop: 2,
  },
  roleBadgeAmberText: { fontFamily: fonts.bold, fontSize: 10.5, color: "#92400E" },
  chevronCircleBlue: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  chevronCircleAmber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  benefitsRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F4F8FF",
    borderRadius: 15,
    paddingVertical: 11,
    paddingHorizontal: 6,
  },
  benefitItem: { flex: 1, alignItems: "center", gap: 3 },
  benefitTitle: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.deepNavy, textAlign: "center" },
  benefitSub: { fontFamily: fonts.body, fontSize: 9.5, lineHeight: 12.5, color: colors.textMuted, textAlign: "center" },
  benefitDivider: { width: 1, height: 34, backgroundColor: "#DCE7F5" },

  body: { paddingHorizontal: 14, paddingTop: 14, gap: 12 },
  quickLinks: { flexDirection: "row", gap: 8 },
  quickBtn: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DCE7F5",
    borderRadius: 13,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: "center",
    gap: 4,
  },
  quickBtnText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.deepNavy },

  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 },
  sectionLeft: { flexDirection: "row", alignItems: "center", gap: 7 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.deepNavy },
  viewAll: { flexDirection: "row", alignItems: "center", gap: 2 },
  viewAllText: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.royalBlue },

  mySummaryCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 12,
  },
  myStatRow: { flexDirection: "row", gap: 8 },
  myStatBox: {
    flex: 1,
    backgroundColor: "#F4F8FF",
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
    gap: 2,
  },
  myStatVal: { fontFamily: fonts.heading, fontSize: 19, color: colors.deepNavy },
  myStatLbl: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.textMuted },
});
