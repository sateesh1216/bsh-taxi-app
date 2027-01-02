import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Image, Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { KeyboardSafeScrollView } from "../../components/KeyboardSafeView";
import { Button } from "../../components/Button";
import {
  AmenityChips,
  DriverAvatar,
  RideShareErrorBanner,
  RideShareHeroHeader,
  StatusBadge,
} from "../../components/RideSharing";
import { formatCurrency } from "../../lib/booking";
import { useAuth } from "../../lib/auth";
import { useLightStatusBar } from "../../lib/statusBar";
import { carImageFor, describeRideShareError, formatShortDate, formatTime12h } from "../../lib/rideSharing";
import {
  cancelJoinRequest,
  getSharedTrip,
  sendJoinRequest,
  updateTripStatus,
  type SharedTrip,
} from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

export default function TripDetailsScreen() {
  useLightStatusBar();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const tripId = typeof id === "string" ? id : Array.isArray(id) ? id[0] : "";

  const [trip, setTrip] = useState<SharedTrip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seatsRequested, setSeatsRequested] = useState(1);
  const [pickupNote, setPickupNote] = useState("");
  const [dropNote, setDropNote] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    if (!tripId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getSharedTrip(tripId);
      setTrip(data);
      setPickupNote((p) => p || data.pickup_location);
      setDropNote((d) => d || data.destination_location);
    } catch (e) {
      setError(describeRideShareError(e).message);
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const isOwner = Boolean(trip?.is_owner || (user && trip?.creator_id === user.uid));
  const myReq = trip?.my_request;
  const maxSeats = Math.max(0, trip?.available_seats ?? 0);
  const joinedCount = trip ? (trip.accepted_passengers_count ?? Math.max(0, trip.shared_seats - trip.available_seats)) : 0;
  const canRequest = Boolean(
    trip &&
    !isOwner &&
    trip.status === "open" &&
    maxSeats > 0 &&
    (!myReq || myReq.status === "cancelled"),
  );
  const canContactDriver = Boolean(trip?.creator_phone && (isOwner || myReq?.status === "accepted"));

  const submitRequest = async () => {
    if (!trip) return;
    if (!user) {
      Alert.alert("Sign in required", "Please sign in to send a join request.", [
        { text: "Cancel", style: "cancel" },
        { text: "Sign in", onPress: () => router.push("/login") },
      ]);
      return;
    }
    if (isOwner) {
      setError("You cannot join your own trip.");
      return;
    }
    if (seatsRequested < 1 || seatsRequested > maxSeats) {
      setError(`Please select between 1 and ${maxSeats} available seat(s).`);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await sendJoinRequest(trip.id, {
        seats_requested: seatsRequested,
        pickup_location: pickupNote.trim() || trip.pickup_location,
        destination_location: dropNote.trim() || trip.destination_location,
        notes: notes.trim() || undefined,
      });
      // Navigate to the dedicated "Join Request Sent!" screen (Screenshot 3)
      router.replace({
        pathname: "/ride-sharing/request-sent",
        params: { tripId: trip.id, seats: String(seatsRequested) },
      });
    } catch (e) {
      setError(describeRideShareError(e).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRequest = () => {
    if (!myReq) return;
    Alert.alert("Cancel join request?", "Are you sure you want to cancel your request for this trip?", [
      { text: "Keep", style: "cancel" },
      {
        text: "Cancel Request",
        style: "destructive",
        onPress: async () => {
          setSubmitting(true);
          try {
            await cancelJoinRequest(myReq.id);
            await load();
          } catch (e) {
            setError(describeRideShareError(e).message);
          } finally {
            setSubmitting(false);
          }
        },
      },
    ]);
  };

  const handleTripStatus = (next: "in_progress" | "completed" | "cancelled") => {
    if (!trip) return;
    const title = next === "in_progress" ? "Start this trip?" : next === "completed" ? "Mark trip completed?" : "Cancel this shared trip?";
    const msg = next === "in_progress"
      ? "Passengers will see Live Trip Tracking active."
      : next === "completed"
      ? "This will mark the trip completed for all passengers."
      : "Accepted passengers will be notified of the cancellation.";
    Alert.alert(title, msg, [
      { text: "Back", style: "cancel" },
      {
        text: next === "in_progress" ? "Start Trip" : next === "completed" ? "Mark Completed" : "Cancel Trip",
        style: next === "cancelled" ? "destructive" : "default",
        onPress: async () => {
          setSubmitting(true);
          try {
            const updated = await updateTripStatus(trip.id, next);
            setTrip(updated);
            if (next === "completed") {
              router.push({ pathname: "/ride-sharing/completed", params: { tripId: trip.id } });
            }
          } catch (e) {
            setError(describeRideShareError(e).message);
          } finally {
            setSubmitting(false);
          }
        },
      },
    ]);
  };

  return (
    <View style={s.root}>
      <KeyboardSafeScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 38 }}>
        <RideShareHeroHeader
          title="Trip"
          goldWord="Details"
          subtitle="Check ride details and send a join request."
          icon="people"
          bottomExtra={40}
        />

        <View style={s.body}>
          {loading ? (
            <ActivityIndicator color={colors.royalBlue} style={{ marginTop: 40 }} />
          ) : error && !trip ? (
            <RideShareErrorBanner message={error} onRetry={() => void load()} />
          ) : trip ? (
            <>
              {/* Combined Driver + Vehicle + Route Card (matches Screenshot 2) */}
              <View style={s.card}>
                <View style={s.driverRow}>
                  <DriverAvatar
                    name={trip.creator_name}
                    photo={trip.creator_photo}
                    size={52}
                    verified={trip.creator_verified}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={s.driverName} numberOfLines={1}>{trip.creator_name}</Text>
                    <View style={s.ratingRow}>
                      {trip.creator_rating ? (
                        <>
                          <Ionicons name="star" size={13} color="#F59E0B" />
                          <Text style={s.ratingText}>
                            {trip.creator_rating.toFixed(1)}
                            {trip.creator_trips_count || trip.creator_reviews
                              ? ` (${trip.creator_trips_count ?? trip.creator_reviews} trips)`
                              : ""}
                          </Text>
                        </>
                      ) : (
                        <Text style={s.tripCode}>Trip ID: {trip.trip_code}</Text>
                      )}
                    </View>
                  </View>

                  {canContactDriver ? (
                    <View style={s.contactRow}>
                      <Pressable
                        onPress={() => Linking.openURL(`tel:${trip.creator_phone}`)}
                        style={s.contactBtn}
                      >
                        <Ionicons name="call" size={14} color={colors.royalBlue} />
                        <Text style={s.contactBtnText}>Call</Text>
                      </Pressable>
                      <Pressable
                        onPress={() => Linking.openURL(`sms:${trip.creator_phone}`)}
                        style={s.contactBtn}
                      >
                        <Ionicons name="chatbubble-outline" size={14} color={colors.royalBlue} />
                        <Text style={s.contactBtnText}>Chat</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <StatusBadge status={trip.status} kind="trip" />
                  )}
                </View>

                <View style={s.divider} />

                {/* Vehicle Row */}
                <View style={s.vehicleRow}>
                  <Image
                    source={carImageFor(trip.vehicle_type, trip.vehicle_model)}
                    style={s.vehicleImg}
                    resizeMode="contain"
                  />
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={s.vehicleHead}>
                      <Text style={s.vehicleModel} numberOfLines={1}>{trip.vehicle_model || trip.vehicle_type}</Text>
                      <View style={s.seatsLeftPill}>
                        <Text style={s.seatsLeftText}>{trip.available_seats} Seats Left</Text>
                      </View>
                    </View>
                    <View style={s.vehicleMetaRow}>
                      <Text style={s.regBadge}>{trip.vehicle_registration}</Text>
                      <Text style={s.vehicleType}>{trip.vehicle_type}</Text>
                    </View>
                    <AmenityChips items={trip.amenities?.length ? trip.amenities : undefined} />
                  </View>
                </View>

                {/* Route Box */}
                <View style={s.routeBox}>
                  <View style={s.routeCol}>
                    <View style={s.pointLine}>
                      <View style={[s.dot, { backgroundColor: colors.royalBlue }]} />
                      <Text style={s.pointVal} numberOfLines={1}>{trip.pickup_location}</Text>
                    </View>
                    {(trip.via_locations ?? []).map((stop, idx) => (
                      <View key={`${stop}-${idx}`} style={s.pointLine}>
                        <View style={[s.dot, { backgroundColor: "#94A3B8", width: 7, height: 7, marginLeft: 1.5 }]} />
                        <Text style={s.viaVal} numberOfLines={1}>Via {stop}</Text>
                      </View>
                    ))}
                    <View style={s.pointLine}>
                      <View style={[s.dot, { backgroundColor: colors.gold }]} />
                      <Text style={s.pointVal} numberOfLines={1}>{trip.destination_location}</Text>
                    </View>
                  </View>
                  <View style={s.modePill}>
                    <Ionicons name="swap-horizontal" size={12} color={colors.royalBlue} />
                    <Text style={s.modeText}>{trip.trip_mode === "round_trip" ? "Round-trip" : "One-way"}</Text>
                  </View>
                </View>

                {/* 4-Column Trip Meta Strip */}
                <View style={s.metaStrip}>
                  <View style={s.metaCell}>
                    <Ionicons name="calendar-outline" size={14} color={colors.royalBlue} />
                    <Text style={s.metaVal}>{formatShortDate(trip.travel_date)}</Text>
                  </View>
                  <View style={s.metaDivider} />
                  <View style={s.metaCell}>
                    <Ionicons name="time-outline" size={14} color={colors.royalBlue} />
                    <Text style={s.metaVal}>{formatTime12h(trip.departure_time)}</Text>
                  </View>
                  <View style={s.metaDivider} />
                  <View style={s.metaCell}>
                    <Ionicons name="people-outline" size={14} color={colors.royalBlue} />
                    <Text style={s.metaVal}>{joinedCount} Joined</Text>
                  </View>
                  <View style={s.metaDivider} />
                  <View style={s.metaCell}>
                    <Text style={s.metaFare}>{formatCurrency(trip.fare_per_person)}</Text>
                    <Text style={s.metaFareSub}>per person</Text>
                  </View>
                </View>

                {trip.instructions ? (
                  <View style={s.notesBox}>
                    <Ionicons name="information-circle-outline" size={16} color={colors.royalBlue} />
                    <Text style={s.notesText}>{trip.instructions}</Text>
                  </View>
                ) : null}
              </View>

              {error ? <RideShareErrorBanner message={error} /> : null}

              {/* Existing Request Banner */}
              {!isOwner && myReq ? (
                <View style={s.card}>
                  <View style={s.cardTop}>
                    <Text style={s.sectionTitle}>Your Request Status</Text>
                    <StatusBadge status={myReq.status} kind="request" />
                  </View>
                  <Text style={s.subCopy}>
                    {myReq.seats_requested} seat{myReq.seats_requested === 1 ? "" : "s"} · Total{" "}
                    <Text style={{ fontFamily: fonts.bold, color: colors.deepNavy }}>{formatCurrency(myReq.total_fare)}</Text>
                    {myReq.booking_code ? ` · ID: ${myReq.booking_code}` : ""}
                  </Text>
                  <View style={s.twoBtns}>
                    {myReq.status === "accepted" ? (
                      <Button
                        label="View Booking Pass"
                        variant="gold"
                        onPress={() => router.push({ pathname: "/ride-sharing/booking-confirmed", params: { tripId: trip.id } })}
                        style={{ flex: 1 }}
                      />
                    ) : null}
                    {myReq.status === "accepted" && trip.status === "in_progress" ? (
                      <Button
                        label="Track Live"
                        variant="primary"
                        onPress={() => router.push({ pathname: "/ride-sharing/tracking", params: { tripId: trip.id } })}
                        style={{ flex: 1 }}
                      />
                    ) : null}
                    {trip.status === "completed" && myReq.status === "accepted" ? (
                      <Button
                        label="Rate & Receipt"
                        variant="primary"
                        onPress={() => router.push({ pathname: "/ride-sharing/completed", params: { tripId: trip.id } })}
                        style={{ flex: 1 }}
                      />
                    ) : null}
                    {(myReq.status === "pending" || myReq.status === "accepted") && trip.status !== "completed" ? (
                      <Button
                        label="Cancel Request"
                        variant="outline"
                        onPress={handleCancelRequest}
                        disabled={submitting}
                        style={{ flex: 1 }}
                      />
                    ) : null}
                  </View>
                </View>
              ) : null}

              {/* Seat Selection + Fare Summary (matches Screenshot 2) */}
              {canRequest ? (
                <>
                  <View style={s.card}>
                    <View style={s.seatSelectRow}>
                      <View style={s.seatSelectLeft}>
                        <View style={s.seatIconBox}>
                          <Ionicons name="car-sport-outline" size={18} color={colors.royalBlue} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={s.sectionTitle}>Seat Selection</Text>
                          <Text style={s.subCopy}>Choose seats to request (max {maxSeats})</Text>
                        </View>
                      </View>
                      <View style={s.stepper}>
                        <Pressable onPress={() => setSeatsRequested((n) => Math.max(1, n - 1))} style={s.stepBtn}>
                          <Ionicons name="remove" size={16} color={colors.deepNavy} />
                        </Pressable>
                        <Text style={s.stepVal}>{seatsRequested}</Text>
                        <Pressable onPress={() => setSeatsRequested((n) => Math.min(maxSeats, n + 1))} style={s.stepBtn}>
                          <Ionicons name="add" size={16} color={colors.deepNavy} />
                        </Pressable>
                      </View>
                    </View>

                    <View style={s.inputGrid}>
                      <TextInput
                        value={pickupNote}
                        onChangeText={setPickupNote}
                        placeholder="Pickup landmark"
                        placeholderTextColor="#94A3B8"
                        style={s.input}
                      />
                      <TextInput
                        value={dropNote}
                        onChangeText={setDropNote}
                        placeholder="Drop landmark"
                        placeholderTextColor="#94A3B8"
                        style={s.input}
                      />
                      <TextInput
                        value={notes}
                        onChangeText={setNotes}
                        placeholder="Message to ride creator (optional)"
                        placeholderTextColor="#94A3B8"
                        style={s.input}
                      />
                    </View>
                  </View>

                  <View style={s.card}>
                    <View style={s.fareHead}>
                      <Ionicons name="wallet-outline" size={18} color={colors.royalBlue} />
                      <Text style={s.sectionTitle}>Fare Summary</Text>
                    </View>
                    <View style={s.fareRow}>
                      <Text style={s.fareLbl}>Fare per person</Text>
                      <Text style={s.fareVal}>{formatCurrency(trip.fare_per_person)}</Text>
                    </View>
                    <View style={s.fareRow}>
                      <Text style={s.fareLbl}>Number of seats</Text>
                      <Text style={s.fareVal}>{seatsRequested}</Text>
                    </View>
                    <View style={s.totalRow}>
                      <Text style={s.totalLbl}>Total Amount</Text>
                      <Text style={s.totalVal}>{formatCurrency(trip.fare_per_person * seatsRequested)}</Text>
                    </View>
                  </View>

                  <View style={s.infoNotice}>
                    <Ionicons name="information-circle" size={17} color={colors.royalBlue} />
                    <Text style={s.infoNoticeText}>
                      This sends a join request to the ride creator. You&apos;ll get a confirmation once approved.
                    </Text>
                  </View>

                  <Button
                    label={submitting ? "Sending Request..." : user ? "Send Join Request" : "Sign in to Send Request"}
                    variant="gold"
                    onPress={() => void submitRequest()}
                    disabled={submitting}
                  />
                </>
              ) : null}

              {/* Owner Controls */}
              {isOwner ? (
                <View style={s.card}>
                  <Text style={s.sectionTitle}>Manage Your Shared Ride</Text>
                  <Button
                    label={`Manage Join Requests${trip.pending_requests_count ? ` (${trip.pending_requests_count} pending)` : ""}`}
                    variant="gold"
                    onPress={() => router.push({ pathname: "/ride-sharing/requests", params: { tripId: trip.id } })}
                  />
                  {trip.status === "open" || trip.status === "full" ? (
                    <View style={s.twoBtns}>
                      <Button
                        label="Start Trip"
                        variant="primary"
                        onPress={() => handleTripStatus("in_progress")}
                        disabled={submitting}
                        style={{ flex: 1 }}
                      />
                      <Button
                        label="Cancel Trip"
                        variant="outline"
                        onPress={() => handleTripStatus("cancelled")}
                        disabled={submitting}
                        style={{ flex: 1 }}
                      />
                    </View>
                  ) : null}
                  {trip.status === "in_progress" ? (
                    <View style={s.twoBtns}>
                      <Button
                        label="Live Map"
                        variant="primary"
                        onPress={() => router.push({ pathname: "/ride-sharing/tracking", params: { tripId: trip.id } })}
                        style={{ flex: 1 }}
                      />
                      <Button
                        label="Mark Completed"
                        variant="success"
                        onPress={() => handleTripStatus("completed")}
                        disabled={submitting}
                        style={{ flex: 1 }}
                      />
                    </View>
                  ) : null}
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      </KeyboardSafeScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  body: { paddingHorizontal: 14, marginTop: -24, gap: 11 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 14,
    gap: 11,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  cardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  divider: { height: 1, backgroundColor: "#EEF3FA" },
  driverRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  driverName: { fontFamily: fonts.bold, fontSize: 16, color: colors.deepNavy },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.textMuted },
  tripCode: { fontFamily: fonts.bold, fontSize: 12, color: colors.royalBlue },
  contactRow: { flexDirection: "row", gap: 6 },
  contactBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#EBF3FF",
    borderWidth: 1,
    borderColor: "#C7DAFF",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  contactBtnText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.royalBlue },

  vehicleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  vehicleImg: { width: 84, height: 50 },
  vehicleHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  vehicleModel: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy, flexShrink: 1 },
  seatsLeftPill: { backgroundColor: "#E8F8F0", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3 },
  seatsLeftText: { fontFamily: fonts.bold, fontSize: 10.5, color: "#0D7A48" },
  vehicleMetaRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  regBadge: { fontFamily: fonts.bold, fontSize: 11, color: colors.deepNavy, backgroundColor: "#F1F5F9", paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 6 },
  vehicleType: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.textMuted },

  routeBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    backgroundColor: "#F6F9FE",
    borderRadius: 14,
    padding: 11,
  },
  routeCol: { flex: 1, gap: 6 },
  pointLine: { flexDirection: "row", alignItems: "center", gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  pointVal: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy, flexShrink: 1 },
  viaVal: { fontFamily: fonts.semibold, fontSize: 12, color: colors.textMuted, flexShrink: 1 },
  modePill: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#EBF3FF", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5 },
  modeText: { fontFamily: fonts.bold, fontSize: 11, color: colors.royalBlue },

  metaStrip: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: 2 },
  metaCell: { flex: 1, alignItems: "center", gap: 2 },
  metaDivider: { width: 1, height: 26, backgroundColor: "#E6EEF8" },
  metaVal: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.deepNavy, textAlign: "center" },
  metaFare: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  metaFareSub: { fontFamily: fonts.body, fontSize: 9.5, color: colors.textMuted, marginTop: -2 },

  notesBox: { flexDirection: "row", alignItems: "flex-start", gap: 7, backgroundColor: "#F4F8FF", borderRadius: 12, padding: 10 },
  notesText: { flex: 1, fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: "#334155" },

  sectionTitle: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.deepNavy },
  subCopy: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted },
  seatSelectRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  seatSelectLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9 },
  seatIconBox: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#F6F9FE", borderWidth: 1, borderColor: "#E2EAF5", borderRadius: 12, padding: 4 },
  stepBtn: { width: 30, height: 30, borderRadius: 9, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#DCE7F5", alignItems: "center", justifyContent: "center" },
  stepVal: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy, minWidth: 16, textAlign: "center" },
  inputGrid: { gap: 8 },
  input: { minHeight: 42, borderRadius: 12, borderWidth: 1, borderColor: "#E2EAF5", backgroundColor: "#F6F9FE", paddingHorizontal: 12, fontFamily: fonts.body, fontSize: 13, color: colors.deepNavy },

  fareHead: { flexDirection: "row", alignItems: "center", gap: 7 },
  fareRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  fareLbl: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted },
  fareVal: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#FFF8E6", borderWidth: 1, borderColor: "#FCE5AE", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  totalLbl: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  totalVal: { fontFamily: fonts.heading, fontSize: 19, color: colors.deepNavy },

  infoNotice: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: "#EBF3FF", borderRadius: 13, padding: 11 },
  infoNoticeText: { flex: 1, fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: "#1E3A8A" },
  twoBtns: { flexDirection: "row", gap: 8 },
});
