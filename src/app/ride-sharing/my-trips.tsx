import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Image, Linking, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  DriverAvatar,
  RideShareAuthGate,
  RideShareEmptyState,
  RideShareErrorBanner,
  RideShareHeroHeader,
  StatusBadge,
  TripRouteVisual,
} from "../../components/RideSharing";
import { formatCurrency } from "../../lib/booking";
import { useAuth } from "../../lib/auth";
import { useLightStatusBar } from "../../lib/statusBar";
import { carImageFor, describeRideShareError, formatShortDate, formatTime12h } from "../../lib/rideSharing";
import {
  cancelJoinRequest,
  getMyTripsDashboard,
  updateTripStatus,
  type MyTripsDashboard,
  type SharedTrip,
  type TripJoinRequest,
} from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

type MainTab = "upcoming" | "completed" | "cancelled";
type SubTab = "all" | "created" | "joined" | "pending" | "accepted";

const PROGRESS_STEPS = ["Confirmed", "Upcoming", "In Trip", "Completed"] as const;

function progressIndex(status?: string): number {
  if (status === "completed") return 3;
  if (status === "in_progress") return 2;
  if (status === "open" || status === "full") return 1;
  return 0;
}

export default function MyTripsDashboardScreen() {
  useLightStatusBar();
  const { user } = useAuth();
  const [mainTab, setMainTab] = useState<MainTab>("upcoming");
  const [subTab, setSubTab] = useState<SubTab>("all");
  const [dash, setDash] = useState<MyTripsDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (!user) { setLoading(false); return; }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      setDash(await getMyTripsDashboard());
    } catch (e) {
      setDash(null);
      setError(describeRideShareError(e).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const onTripAction = (trip: SharedTrip, status: "completed" | "cancelled") => {
    Alert.alert(
      status === "completed" ? "Complete trip?" : "Cancel trip?",
      status === "completed"
        ? `Mark ${trip.trip_code} as completed?`
        : `Cancel ${trip.trip_code}? Accepted passengers will be notified.`,
      [
        { text: "Back", style: "cancel" },
        {
          text: status === "completed" ? "Complete" : "Cancel Trip",
          style: status === "cancelled" ? "destructive" : "default",
          onPress: async () => {
            try {
              await updateTripStatus(trip.id, status);
              await load();
            } catch (e) {
              setError(describeRideShareError(e).message);
            }
          },
        },
      ],
    );
  };

  const onCancelRequest = (req: TripJoinRequest) => {
    Alert.alert("Cancel request?", "Your seats will be released if already accepted.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Cancel",
        style: "destructive",
        onPress: async () => {
          try {
            await cancelJoinRequest(req.id);
            await load();
          } catch (e) {
            setError(describeRideShareError(e).message);
          }
        },
      },
    ]);
  };

  const shareTrip = (code: string, pickup: string, dest: string, date?: string, time?: string) => {
    Share.share({
      message: `BSH Taxi Shared Trip (${code})\n${pickup} → ${dest}\n${formatShortDate(date)} ${formatTime12h(time)}`,
    }).catch(() => {});
  };

  const renderProgress = (status?: string) => {
    const activeIdx = progressIndex(status);
    return (
      <View style={s.progressRow}>
        {PROGRESS_STEPS.map((lbl, idx) => {
          const done = idx < activeIdx;
          const active = idx === activeIdx;
          return (
            <View key={lbl} style={s.progressItem}>
              <View style={[s.progCircle, done && s.progDone, active && s.progActive]}>
                <Ionicons
                  name={done ? "checkmark" : idx === 3 ? "flag" : "car-sport"}
                  size={12}
                  color={done ? "#FFFFFF" : active ? colors.deepNavy : "#94A3B8"}
                />
              </View>
              <Text style={[s.progLbl, (active || done) && { color: colors.deepNavy, fontFamily: fonts.bold }]}>
                {lbl}
              </Text>
            </View>
          );
        })}
      </View>
    );
  };

  const renderTripCard = (trip: SharedTrip) => {
    const active = trip.status !== "completed" && trip.status !== "cancelled";
    return (
      <View key={`trip-${trip.id}`} style={s.card}>
        <View style={s.cardTop}>
          <View style={s.typeBadgeGreen}>
            <Ionicons name="car-sport" size={13} color="#0D7A48" />
            <Text style={s.typeBadgeGreenTxt}>Created Trip</Text>
          </View>
          <Text style={s.bookingId}>ID: {trip.trip_code}</Text>
        </View>

        <View style={s.routeBox}>
          <View style={s.routeLine}>
            <Ionicons name="location" size={15} color={colors.royalBlue} />
            <Text style={s.routeCity} numberOfLines={1}>{trip.pickup_location}</Text>
            <Ionicons name="arrow-forward" size={13} color="#64748B" />
            <Ionicons name="location" size={15} color={colors.gold} />
            <Text style={s.routeCity} numberOfLines={1}>{trip.destination_location}</Text>
          </View>
          <View style={s.metaStrip}>
            <Text style={s.metaTxt}>{formatShortDate(trip.travel_date)}</Text>
            <Text style={s.metaTxt}>{formatTime12h(trip.departure_time)}</Text>
            <Text style={s.metaTxt}>{trip.available_seats}/{trip.shared_seats} Left</Text>
          </View>
        </View>

        {active ? renderProgress(trip.status) : null}

        <View style={s.vehicleRow}>
          <Image source={carImageFor(trip.vehicle_type, trip.vehicle_model)} style={s.carImg} resizeMode="contain" />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.vehicleName}>{trip.vehicle_model} · {trip.vehicle_registration}</Text>
            <Text style={s.metaTxt}>
              {formatCurrency(trip.fare_per_person)} / person
              {(trip.pending_requests_count ?? 0) > 0 ? ` · ${trip.pending_requests_count} pending` : ""}
            </Text>
          </View>
          <StatusBadge status={trip.status} kind="trip" />
        </View>

        <Pressable onPress={() => router.push({ pathname: "/ride-sharing/tracking", params: { tripId: trip.id } })}>
          <TripRouteVisual pickup={trip.pickup_location} destination={trip.destination_location} />
        </Pressable>

        <View style={s.bottomActions}>
          <Pressable
            onPress={() => router.push({ pathname: "/ride-sharing/requests", params: { tripId: trip.id } })}
            style={s.pillBlue}
          >
            <Ionicons name="people-outline" size={14} color={colors.royalBlue} />
            <Text style={s.pillBlueTxt}>Requests</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              trip.status === "completed"
                ? router.push({ pathname: "/ride-sharing/completed", params: { tripId: trip.id } })
                : router.push(`/ride-sharing/${encodeURIComponent(trip.id)}`)
            }
            style={s.pillOutline}
          >
            <Ionicons name="document-text-outline" size={14} color={colors.deepNavy} />
            <Text style={s.pillOutlineTxt}>Details</Text>
          </Pressable>
          {active ? (
            <Pressable onPress={() => onTripAction(trip, "cancelled")} style={s.pillDanger}>
              <Ionicons name="close" size={14} color={colors.danger} />
              <Text style={s.pillDangerTxt}>Cancel</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  };

  const renderRequestCard = (req: TripJoinRequest) => {
    const active = (req.status === "pending" || req.status === "accepted") && req.trip_status !== "completed" && req.trip_status !== "cancelled";
    return (
      <View key={`req-${req.id}`} style={s.card}>
        <View style={s.cardTop}>
          <StatusBadge status={req.status} kind="request" />
          <Text style={s.bookingId}>
            {req.booking_code ? `Booking: ${req.booking_code}` : `Trip: ${req.trip_code || req.trip_id.slice(0, 8)}`}
          </Text>
        </View>

        <View style={s.routeBox}>
          <View style={s.routeLine}>
            <Ionicons name="location" size={15} color={colors.royalBlue} />
            <Text style={s.routeCity} numberOfLines={1}>{req.pickup_location}</Text>
            <Ionicons name="arrow-forward" size={13} color="#64748B" />
            <Ionicons name="location" size={15} color={colors.gold} />
            <Text style={s.routeCity} numberOfLines={1}>{req.destination_location}</Text>
          </View>
          <View style={s.metaStrip}>
            <Text style={s.metaTxt}>{formatShortDate(req.travel_date)}</Text>
            <Text style={s.metaTxt}>{formatTime12h(req.departure_time)}</Text>
            <Text style={s.metaTxt}>{req.seats_requested} seat{req.seats_requested === 1 ? "" : "s"} · {formatCurrency(req.total_fare)}</Text>
          </View>
        </View>

        {req.status === "accepted" && active ? renderProgress(req.trip_status) : null}

        <View style={s.driverRow}>
          <DriverAvatar name={req.creator_name || req.passenger_name} photo={req.creator_photo || req.passenger_photo} size={42} verified={req.creator_verified} />
          <View style={{ flex: 1 }}>
            <Text style={s.driverName}>{req.creator_name || req.passenger_name}</Text>
            <Text style={s.metaTxt}>{req.vehicle_model ? `${req.vehicle_model} · ${req.vehicle_registration ?? ""}` : "Shared Ride"}</Text>
          </View>
          {req.status === "accepted" && req.creator_phone ? (
            <Pressable onPress={() => Linking.openURL(`tel:${req.creator_phone}`)} style={s.callCircle}>
              <Ionicons name="call" size={15} color="#FFFFFF" />
            </Pressable>
          ) : null}
        </View>

        <View style={s.bottomActions}>
          <Pressable
            onPress={() => shareTrip(req.booking_code || req.trip_code || "", req.pickup_location, req.destination_location, req.travel_date, req.departure_time)}
            style={s.pillOutline}
          >
            <Ionicons name="share-social-outline" size={14} color={colors.royalBlue} />
            <Text style={s.pillBlueTxt}>Share</Text>
          </Pressable>
          <Pressable
            onPress={() =>
              req.trip_status === "completed"
                ? router.push({ pathname: "/ride-sharing/completed", params: { tripId: req.trip_id } })
                : req.status === "accepted"
                ? router.push({ pathname: "/ride-sharing/booking-confirmed", params: { tripId: req.trip_id } })
                : router.push(`/ride-sharing/${encodeURIComponent(req.trip_id)}`)
            }
            style={s.pillBlue}
          >
            <Ionicons name="document-text-outline" size={14} color={colors.royalBlue} />
            <Text style={s.pillBlueTxt}>{req.status === "accepted" ? "Pass" : "Details"}</Text>
          </Pressable>
          {active ? (
            <Pressable onPress={() => onCancelRequest(req)} style={s.pillDanger}>
              <Ionicons name="close" size={14} color={colors.danger} />
              <Text style={s.pillDangerTxt}>Cancel</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  };

  if (!user) {
    return (
      <View style={s.root}>
        <RideShareHeroHeader title="My Shared" goldWord="Trips" subtitle="View, track and manage your shared ride bookings." icon="time" />
        <View style={{ padding: 16 }}>
          <RideShareAuthGate title="Sign in to View My Trips" />
        </View>
      </View>
    );
  }

  const upcomingCreated = (dash?.created ?? []).filter((t) => t.status !== "completed" && t.status !== "cancelled");
  const upcomingJoined = (dash?.joined ?? []).filter((r) => r.trip_status !== "completed" && r.trip_status !== "cancelled" && r.status !== "cancelled");
  const upcomingCount = upcomingCreated.length + upcomingJoined.length;
  const completedCount = (dash?.completed.length ?? 0) + (dash?.completedJoined.length ?? 0);
  const cancelledCount = (dash?.cancelled.length ?? 0) + (dash?.cancelledJoined.length ?? 0);

  return (
    <View style={s.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 38 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} colors={[colors.royalBlue]} />
        }
      >
        <RideShareHeroHeader
          title="My Shared"
          goldWord="Trips"
          subtitle="View, track and manage your shared ride bookings."
          icon="time"
          bottomExtra={44}
        />

        <View style={s.body}>
          {/* 3-Segment Main Pill Bar (matches Screenshot 6) */}
          <View style={s.mainTabs}>
            <Pressable onPress={() => setMainTab("upcoming")} style={[s.mainTab, mainTab === "upcoming" && s.mainTabGold]}>
              <Text style={[s.mainTabTxt, mainTab === "upcoming" && s.mainTabTxtOn]}>Upcoming ({upcomingCount})</Text>
            </Pressable>
            <Pressable onPress={() => setMainTab("completed")} style={[s.mainTab, mainTab === "completed" && s.mainTabGold]}>
              <Text style={[s.mainTabTxt, mainTab === "completed" && s.mainTabTxtOn]}>Completed ({completedCount})</Text>
            </Pressable>
            <Pressable onPress={() => setMainTab("cancelled")} style={[s.mainTab, mainTab === "cancelled" && s.mainTabGold]}>
              <Text style={[s.mainTabTxt, mainTab === "cancelled" && s.mainTabTxtOn]}>Cancelled ({cancelledCount})</Text>
            </Pressable>
          </View>

          {/* Sub-filter chips inside Upcoming */}
          {mainTab === "upcoming" ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.subRow}>
              {([
                { id: "all", label: "All" },
                { id: "created", label: `Created (${upcomingCreated.length})` },
                { id: "joined", label: `Joined (${upcomingJoined.length})` },
                { id: "pending", label: `Pending (${dash?.pendingRequests.length ?? 0})` },
                { id: "accepted", label: `Accepted (${dash?.acceptedRequests.length ?? 0})` },
              ] as const).map((chip) => {
                const on = chip.id === subTab;
                return (
                  <Pressable key={chip.id} onPress={() => setSubTab(chip.id)} style={[s.subChip, on && s.subChipOn]}>
                    <Text style={[s.subChipTxt, on && s.subChipTxtOn]}>{chip.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          {error ? <RideShareErrorBanner message={error} onRetry={() => void load()} /> : null}

          {loading ? (
            <ActivityIndicator color={colors.royalBlue} style={{ marginTop: 32 }} />
          ) : dash ? (
            <View style={{ gap: 12 }}>
              {mainTab === "upcoming" && (
                (() => {
                  const showCreated = subTab === "all" || subTab === "created";
                  const showJoined = subTab === "all" || subTab === "joined";
                  const showPending = subTab === "pending";
                  const showAccepted = subTab === "accepted";

                  const nodes = [
                    ...(showCreated ? upcomingCreated.map(renderTripCard) : []),
                    ...(showJoined ? upcomingJoined.map(renderRequestCard) : []),
                    ...(showPending ? dash.pendingRequests.map(renderRequestCard) : []),
                    ...(showAccepted ? dash.acceptedRequests.map(renderRequestCard) : []),
                  ];

                  return nodes.length > 0 ? nodes : (
                    <RideShareEmptyState
                      icon="car-sport-outline"
                      title="No upcoming shared trips"
                      message="Create a shared ride or join an existing trip to get started."
                      actionLabel="Browse Shared Rides"
                      onAction={() => router.push("/ride-sharing/join")}
                    />
                  );
                })()
              )}

              {mainTab === "completed" && (
                completedCount > 0 ? (
                  <>
                    {dash.completed.map(renderTripCard)}
                    {dash.completedJoined.map(renderRequestCard)}
                  </>
                ) : (
                  <RideShareEmptyState icon="flag-outline" title="No completed trips yet" message="Completed shared rides will be listed here." />
                )
              )}

              {mainTab === "cancelled" && (
                cancelledCount > 0 ? (
                  <>
                    {dash.cancelled.map(renderTripCard)}
                    {dash.cancelledJoined.map(renderRequestCard)}
                  </>
                ) : (
                  <RideShareEmptyState icon="close-circle-outline" title="No cancelled trips" message="Cancelled trips and requests appear here." />
                )
              )}
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  body: { paddingHorizontal: 14, marginTop: -24, gap: 11 },
  mainTabs: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 4,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  mainTab: { flex: 1, minHeight: 38, borderRadius: 999, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  mainTabGold: { backgroundColor: colors.gold },
  mainTabTxt: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.textMuted },
  mainTabTxtOn: { fontFamily: fonts.bold, color: colors.deepNavy },

  subRow: { gap: 7, paddingVertical: 1 },
  subChip: { height: 32, borderRadius: 16, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#DCE7F5", paddingHorizontal: 12, justifyContent: "center" },
  subChipOn: { backgroundColor: colors.deepNavy, borderColor: colors.deepNavy },
  subChipTxt: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.deepNavy },
  subChipTxtOn: { fontFamily: fonts.bold, color: "#FFFFFF" },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 19,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 13,
    gap: 10,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  typeBadgeGreen: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#E8F8F0", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3.5 },
  typeBadgeGreenTxt: { fontFamily: fonts.bold, fontSize: 11, color: "#0D7A48" },
  bookingId: { fontFamily: fonts.bold, fontSize: 12, color: colors.deepNavy },

  routeBox: { backgroundColor: "#F6F9FE", borderRadius: 12, padding: 10, gap: 6 },
  routeLine: { flexDirection: "row", alignItems: "center", gap: 5 },
  routeCity: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy, flexShrink: 1 },
  metaStrip: { flexDirection: "row", justifyContent: "space-between" },
  metaTxt: { fontFamily: fonts.semibold, fontSize: 11, color: colors.textMuted },

  progressRow: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 4, paddingVertical: 2 },
  progressItem: { flex: 1, alignItems: "center", gap: 4 },
  progCircle: { width: 26, height: 26, borderRadius: 13, backgroundColor: "#EEF2F7", alignItems: "center", justifyContent: "center" },
  progDone: { backgroundColor: colors.royalBlue },
  progActive: { backgroundColor: colors.gold },
  progLbl: { fontFamily: fonts.semibold, fontSize: 10, color: "#64748B" },

  vehicleRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  carImg: { width: 64, height: 38 },
  vehicleName: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.deepNavy },
  driverRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  driverName: { fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy },
  callCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.success, alignItems: "center", justifyContent: "center" },

  bottomActions: { flexDirection: "row", gap: 7 },
  pillBlue: { flex: 1, height: 38, borderRadius: 19, backgroundColor: "#EBF3FF", borderWidth: 1, borderColor: "#C7DAFF", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5 },
  pillBlueTxt: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.royalBlue },
  pillOutline: { flex: 1, height: 38, borderRadius: 19, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#DCE7F5", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5 },
  pillOutlineTxt: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.deepNavy },
  pillDanger: { flex: 0.9, height: 38, borderRadius: 19, backgroundColor: "#FEF3F2", borderWidth: 1, borderColor: "#FECDCA", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4 },
  pillDangerTxt: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.danger },
});
