import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import Svg, { G, Rect, Text as SvgText } from "react-native-svg";
import {
  DriverAvatar,
  RideShareAuthGate,
  RideShareEmptyState,
  RideShareErrorBanner,
  RideShareHeroHeader,
  StatusBadge,
} from "../../components/RideSharing";
import { formatCurrency } from "../../lib/booking";
import { useAuth } from "../../lib/auth";
import { useLightStatusBar } from "../../lib/statusBar";
import { carImageFor, describeRideShareError, formatRelativeTime, formatShortDate, formatTime12h } from "../../lib/rideSharing";
import {
  getSharedTrip,
  listIncomingRequests,
  respondToJoinRequest,
  type SharedTrip,
  type TripJoinRequest,
} from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

export default function TripRequestsScreen() {
  useLightStatusBar();
  const { user } = useAuth();
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const filterTripId = typeof tripId === "string" && tripId ? tripId : undefined;

  const [tab, setTab] = useState<"pending" | "accepted">("pending");
  const [trip, setTrip] = useState<SharedTrip | null>(null);
  const [pendingList, setPendingList] = useState<TripJoinRequest[]>([]);
  const [acceptedList, setAcceptedList] = useState<TripJoinRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (!user) { setLoading(false); return; }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [pend, acc, tripData] = await Promise.all([
        listIncomingRequests({ tripId: filterTripId, status: "pending" }),
        listIncomingRequests({ tripId: filterTripId, status: "accepted" }),
        filterTripId ? getSharedTrip(filterTripId).catch(() => null) : Promise.resolve(null),
      ]);
      setPendingList(pend);
      setAcceptedList(acc);
      setTrip(tripData);
    } catch (e) {
      setPendingList([]);
      setAcceptedList([]);
      setError(describeRideShareError(e).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, filterTripId]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const respond = (req: TripJoinRequest, action: "accept" | "reject") => {
    Alert.alert(
      action === "accept" ? "Accept passenger request?" : "Reject passenger request?",
      action === "accept"
        ? `Confirm ${req.seats_requested} seat${req.seats_requested === 1 ? "" : "s"} for ${req.passenger_name}? Available seats update automatically.`
        : `Decline ${req.passenger_name}'s request?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: action === "accept" ? "Accept" : "Reject",
          style: action === "reject" ? "destructive" : "default",
          onPress: async () => {
            setActingId(req.id);
            setError(null);
            try {
              await respondToJoinRequest(req.id, action);
              await load();
            } catch (e) {
              setError(describeRideShareError(e).message);
            } finally {
              setActingId(null);
            }
          },
        },
      ],
    );
  };

  if (!user) {
    return (
      <View style={s.root}>
        <RideShareHeroHeader title="Manage Trip" goldWord="Requests" subtitle="View and respond to passenger join requests." icon="people" />
        <View style={{ padding: 16 }}>
          <RideShareAuthGate title="Sign in to Manage Requests" />
        </View>
      </View>
    );
  }

  const list = tab === "pending" ? pendingList : acceptedList;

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
          title="Manage Trip"
          goldWord="Requests"
          subtitle="View and respond to passenger join requests for your shared ride."
          icon="people"
          bottomExtra={38}
        />

        <View style={s.body}>
          {/* Trip Summary Header Card (matches Screenshot 4) */}
          {trip ? (
            <View style={s.tripBanner}>
              <View style={s.tripBannerTop}>
                <Image source={carImageFor(trip.vehicle_type, trip.vehicle_model)} style={s.carImg} resizeMode="contain" />
                <View style={{ flex: 1, gap: 3 }}>
                  <View style={s.myRideTag}><Text style={s.myRideText}>My Shared Ride</Text></View>
                  <Text style={s.bannerRoute} numberOfLines={1}>
                    {trip.pickup_location} → {trip.destination_location}
                  </Text>
                  <Text style={s.bannerMeta}>
                    {formatShortDate(trip.travel_date)} · {formatTime12h(trip.departure_time)}
                  </Text>
                </View>
              </View>
              <View style={s.bannerBot}>
                <Text style={s.regBadge}>{trip.vehicle_model} · {trip.vehicle_registration}</Text>
                <View style={s.bannerBadges}>
                  <Text style={s.joinedTxt}>{acceptedList.length} Joined</Text>
                  <View style={s.seatsLeftPill}>
                    <Text style={s.seatsLeftTxt}>{trip.available_seats} Seats Left</Text>
                  </View>
                </View>
              </View>
            </View>
          ) : null}

          {/* Two-Tab Segmented Switcher (matches Screenshot 4) */}
          <View style={s.segBar}>
            <Pressable
              onPress={() => setTab("pending")}
              style={[s.segBtn, tab === "pending" && s.segBtnGold]}
            >
              <Ionicons name="people" size={15} color={tab === "pending" ? colors.deepNavy : colors.textMuted} />
              <Text style={[s.segTxt, tab === "pending" && s.segTxtActive]}>
                Join Requests ({pendingList.length})
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setTab("accepted")}
              style={[s.segBtn, tab === "accepted" && s.segBtnGold]}
            >
              <Ionicons name="checkmark-circle" size={15} color={tab === "accepted" ? colors.deepNavy : colors.textMuted} />
              <Text style={[s.segTxt, tab === "accepted" && s.segTxtActive]}>
                Joined Passengers ({acceptedList.length})
              </Text>
            </Pressable>
          </View>

          <View style={s.sectionHead}>
            <Text style={s.sectionTitle}>
              {tab === "pending" ? "Incoming Join Requests" : "Confirmed Passengers"}
            </Text>
            <View style={s.countPill}>
              <Text style={s.countTxt}>{list.length} {tab === "pending" ? "Requests" : "Joined"}</Text>
            </View>
          </View>

          {error ? <RideShareErrorBanner message={error} onRetry={() => void load()} /> : null}

          {loading ? (
            <ActivityIndicator color={colors.royalBlue} style={{ marginTop: 28 }} />
          ) : list.length === 0 && !error ? (
            <RideShareEmptyState
              icon={tab === "pending" ? "mail-open-outline" : "people-outline"}
              title={tab === "pending" ? "No pending requests" : "No joined passengers yet"}
              message={
                tab === "pending"
                  ? "New passenger join requests will appear here for your approval."
                  : "Accepted passengers will be listed here with their contact number."
              }
              actionLabel={filterTripId ? "View All Trips" : "View My Trips"}
              onAction={() => (filterTripId ? router.replace("/ride-sharing/requests") : router.push("/ride-sharing/my-trips"))}
            />
          ) : (
            <View style={{ gap: 11 }}>
              {list.map((req) => {
                const isBusy = actingId === req.id;
                return (
                  <View key={req.id} style={s.card}>
                    <View style={s.cardHead}>
                      <View style={s.passengerLeft}>
                        <DriverAvatar name={req.passenger_name} photo={req.passenger_photo} size={46} />
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text style={s.passengerName} numberOfLines={1}>{req.passenger_name}</Text>
                          {req.passenger_rating ? (
                            <View style={s.ratingRow}>
                              <Ionicons name="star" size={12} color="#F59E0B" />
                              <Text style={s.ratingTxt}>
                                {req.passenger_rating.toFixed(1)}
                                {req.passenger_trips_count ? ` (${req.passenger_trips_count} trips)` : ""}
                              </Text>
                            </View>
                          ) : (
                            <Text style={s.reqTime}>{formatRelativeTime(req.created_at)}</Text>
                          )}
                        </View>
                      </View>

                      <View style={s.reqRight}>
                        <View style={s.seatsReqPill}>
                          <Ionicons name="person-outline" size={11} color={colors.royalBlue} />
                          <Text style={s.seatsReqTxt}>Seats: {req.seats_requested}</Text>
                        </View>
                        <Text style={s.reqFare}>{formatCurrency(req.total_fare)}</Text>
                      </View>
                    </View>

                    <View style={s.routeNoteBox}>
                      <Ionicons name="chatbubble-ellipses-outline" size={14} color={colors.royalBlue} />
                      <Text style={s.routeNoteTxt}>
                        {req.notes
                          ? req.notes
                          : `${req.pickup_location} → ${req.destination_location}`}
                      </Text>
                    </View>

                    {tab === "pending" ? (
                      <View style={s.actionRow}>
                        <Pressable
                          disabled={isBusy}
                          onPress={() => respond(req, "reject")}
                          style={s.rejectBtn}
                        >
                          <Ionicons name="close" size={16} color={colors.danger} />
                          <Text style={s.rejectTxt}>{isBusy ? "..." : "Reject"}</Text>
                        </Pressable>
                        <Pressable
                          disabled={isBusy}
                          onPress={() => respond(req, "accept")}
                          style={s.acceptBtn}
                        >
                          <Ionicons name="checkmark" size={16} color={colors.deepNavy} />
                          <Text style={s.acceptTxt}>{isBusy ? "Updating..." : "Accept"}</Text>
                        </Pressable>
                      </View>
                    ) : (
                      <View style={s.joinedFooter}>
                        <StatusBadge status="accepted" kind="request" />
                        {req.booking_code ? <Text style={s.bookingCode}>{req.booking_code}</Text> : null}
                        {req.passenger_phone ? (
                          <Pressable
                            onPress={() => Linking.openURL(`tel:${req.passenger_phone}`)}
                            style={s.callPill}
                          >
                            <Ionicons name="call" size={13} color="#FFFFFF" />
                            <Text style={s.callPillTxt}>Call</Text>
                          </Pressable>
                        ) : null}
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}

          <View style={s.infoNotice}>
            <Ionicons name="information-circle" size={17} color={colors.royalBlue} />
            <Text style={s.infoNoticeText}>
              Accepting a request confirms the passenger and updates available seats automatically.
            </Text>
          </View>

          {/* Seat Allocation Diagram on Joined Passengers tab (matches Screenshot 5!) */}
          {tab === "accepted" && trip ? (
            <View style={s.seatMapCard}>
              <Text style={s.sectionTitle}>
                Seat Allocation ({trip.vehicle_model} · {trip.total_seats} Seats)
              </Text>
              <View style={s.seatMapRow}>
                <Svg width={156} height={116} viewBox="0 0 156 116">
                  <Rect x={4} y={6} width={148} height={104} rx={26} fill="#F1F5F9" stroke="#CBD5E1" strokeWidth={2} />
                  <Rect x={22} y={20} width={112} height={76} rx={14} fill="#1E293B" />
                  {/* Driver seat */}
                  <Rect x={34} y={29} width={34} height={24} rx={6} fill="#94A3B8" />
                  <SvgText x={51} y={45} textAnchor="middle" fontSize={11} fontWeight="bold" fill="#FFFFFF">D</SvgText>
                  {/* Passenger seats S1..S4 */}
                  {[
                    { label: "S1", x: 88, y: 29 },
                    { label: "S2", x: 34, y: 63 },
                    { label: "S3", x: 70, y: 63 },
                    { label: "S4", x: 106, y: 63 },
                  ].slice(0, Math.max(1, Math.min(4, trip.shared_seats))).map((seat, i) => {
                    const bookedSeats = acceptedList.reduce((acc, r) => acc + r.seats_requested, 0);
                    const taken = i < bookedSeats;
                    return (
                      <G key={seat.label}>
                        <Rect x={seat.x} y={seat.y} width={28} height={24} rx={6} fill={taken ? "#86EFAC" : "#E2E8F0"} />
                        <SvgText x={seat.x + 14} y={seat.y + 16} textAnchor="middle" fontSize={9.5} fontWeight="bold" fill="#0F172A">
                          {seat.label}
                        </SvgText>
                      </G>
                    );
                  })}
                </Svg>
                <View style={s.legendCol}>
                  <Text style={s.legendItem}>D — You (Driver)</Text>
                  {acceptedList.map((r) => (
                    <Text key={r.id} style={s.legendBooked} numberOfLines={1}>
                      • {r.passenger_name} ({r.seats_requested})
                    </Text>
                  ))}
                  <Text style={s.legendAvail}>{trip.available_seats} seat(s) available</Text>
                </View>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  body: { paddingHorizontal: 14, marginTop: -22, gap: 11 },
  tripBanner: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 12,
    gap: 9,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  tripBannerTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  carImg: { width: 72, height: 42 },
  myRideTag: { alignSelf: "flex-start", backgroundColor: "#FFF4DB", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  myRideText: { fontFamily: fonts.bold, fontSize: 10, color: "#9A6200" },
  bannerRoute: { fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy },
  bannerMeta: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textMuted },
  bannerBot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#EEF3FA", paddingTop: 8 },
  regBadge: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.deepNavy, backgroundColor: "#F1F5F9", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  bannerBadges: { flexDirection: "row", alignItems: "center", gap: 8 },
  joinedTxt: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.textMuted },
  seatsLeftPill: { backgroundColor: "#E8F8F0", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  seatsLeftTxt: { fontFamily: fonts.bold, fontSize: 10.5, color: "#0D7A48" },

  segBar: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 4,
    gap: 4,
  },
  segBtn: { flex: 1, minHeight: 38, borderRadius: 999, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  segBtnGold: { backgroundColor: colors.gold },
  segTxt: { fontFamily: fonts.semibold, fontSize: 12, color: colors.textMuted },
  segTxtActive: { fontFamily: fonts.bold, color: colors.deepNavy },

  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 2 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 15.5, color: colors.deepNavy },
  countPill: { backgroundColor: "#EBF3FF", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  countTxt: { fontFamily: fonts.bold, fontSize: 11, color: colors.royalBlue },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 13,
    gap: 10,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  passengerLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9, minWidth: 0 },
  passengerName: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.deepNavy },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  ratingTxt: { fontFamily: fonts.semibold, fontSize: 11, color: colors.textMuted },
  reqTime: { fontFamily: fonts.body, fontSize: 11, color: colors.textMuted },
  reqRight: { alignItems: "flex-end", gap: 3 },
  seatsReqPill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#EBF3FF", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  seatsReqTxt: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.royalBlue },
  reqFare: { fontFamily: fonts.bold, fontSize: 13, color: "#0D7A48" },

  routeNoteBox: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: "#F6F9FE", borderRadius: 11, paddingHorizontal: 10, paddingVertical: 8 },
  routeNoteTxt: { flex: 1, fontFamily: fonts.body, fontSize: 12, color: "#334155" },

  actionRow: { flexDirection: "row", gap: 9 },
  rejectBtn: {
    flex: 1,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FEF3F2",
    borderWidth: 1,
    borderColor: "#FECDCA",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  rejectTxt: { fontFamily: fonts.bold, fontSize: 13, color: colors.danger },
  acceptBtn: {
    flex: 1.2,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.gold,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  acceptTxt: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy },

  joinedFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  bookingCode: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.royalBlue },
  callPill: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: colors.success, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  callPillTxt: { fontFamily: fonts.bold, fontSize: 11.5, color: "#FFFFFF" },

  infoNotice: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: "#EBF3FF", borderRadius: 13, padding: 11 },
  infoNoticeText: { flex: 1, fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: "#1E3A8A" },
  seatMapCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 13,
    gap: 10,
  },
  seatMapRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  legendCol: { flex: 1, gap: 4 },
  legendItem: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.deepNavy },
  legendBooked: { fontFamily: fonts.semibold, fontSize: 11.5, color: "#0D7A48" },
  legendAvail: { fontFamily: fonts.semibold, fontSize: 11, color: colors.textMuted, marginTop: 2 },
});
