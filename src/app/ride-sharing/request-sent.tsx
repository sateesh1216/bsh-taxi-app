import { useCallback, useState } from "react";
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Button } from "../../components/Button";
import {
  AmenityChips,
  DriverAvatar,
  RideShareErrorBanner,
  RideShareHeroHeader,
} from "../../components/RideSharing";
import { formatCurrency } from "../../lib/booking";
import { useLightStatusBar } from "../../lib/statusBar";
import { carImageFor, describeRideShareError, formatShortDate, formatTime12h } from "../../lib/rideSharing";
import { getSharedTrip, type SharedTrip } from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

export default function RequestSentScreen() {
  useLightStatusBar();
  const { tripId, seats } = useLocalSearchParams<{ tripId?: string; seats?: string }>();
  const id = typeof tripId === "string" ? tripId : "";
  const seatsFallback = Number(seats) > 0 ? Number(seats) : 1;

  const [trip, setTrip] = useState<SharedTrip | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      setTrip(await getSharedTrip(id));
    } catch (e) {
      setError(describeRideShareError(e).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const reqSeats = trip?.my_request?.seats_requested ?? seatsFallback;
  const farePerPerson = trip?.fare_per_person ?? 0;
  const totalAmount = trip?.my_request?.total_fare ?? farePerPerson * reqSeats;
  const joinedCount = trip ? (trip.accepted_passengers_count ?? Math.max(0, trip.shared_seats - trip.available_seats)) : 0;

  return (
    <View style={s.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 38 }}>
        <RideShareHeroHeader
          title="Join Request"
          goldWord="Sent!"
          subtitle={
            trip
              ? `Your request has been sent to ${trip.creator_name}. You'll be notified once they respond.`
              : "Your join request has been sent to the ride creator."
          }
          icon="checkmark-done"
          centerHero
          bottomExtra={44}
        />

        <View style={s.body}>
          {loading ? (
            <ActivityIndicator color={colors.royalBlue} style={{ marginTop: 40 }} />
          ) : error && !trip ? (
            <RideShareErrorBanner message={error} onRetry={() => void load()} />
          ) : trip ? (
            <>
              <View style={s.card}>
                <View style={s.headRow}>
                  <Ionicons name="car-sport" size={18} color={colors.royalBlue} />
                  <Text style={s.cardTitle}>Trip Request Details</Text>
                </View>

                <View style={s.driverRow}>
                  <DriverAvatar
                    name={trip.creator_name}
                    photo={trip.creator_photo}
                    size={48}
                    verified={trip.creator_verified}
                  />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={s.driverName}>{trip.creator_name}</Text>
                    {trip.creator_rating ? (
                      <View style={s.inline}>
                        <Ionicons name="star" size={12} color="#F59E0B" />
                        <Text style={s.ratingTxt}>
                          {trip.creator_rating.toFixed(1)}
                          {trip.creator_trips_count ? ` (${trip.creator_trips_count} trips)` : ""}
                        </Text>
                      </View>
                    ) : (
                      <Text style={s.ratingTxt}>Trip ID: {trip.trip_code}</Text>
                    )}
                  </View>
                  <View style={s.pendingPill}>
                    <Ionicons name="time-outline" size={13} color="#1E40AF" />
                    <Text style={s.pendingTxt}>Request Pending</Text>
                  </View>
                </View>

                <View style={s.divider} />

                <View style={s.vehicleRow}>
                  <Image
                    source={carImageFor(trip.vehicle_type, trip.vehicle_model)}
                    style={s.carImg}
                    resizeMode="contain"
                  />
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={s.vehicleTop}>
                      <Text style={s.vehicleName}>{trip.vehicle_model || trip.vehicle_type}</Text>
                      <View style={s.seatsPill}>
                        <Text style={s.seatsTxt}>{trip.available_seats} Seats Left</Text>
                      </View>
                    </View>
                    <Text style={s.regBadge}>{trip.vehicle_registration}</Text>
                    <AmenityChips items={trip.amenities} />
                  </View>
                </View>

                <View style={s.routeBox}>
                  <View style={s.routeCol}>
                    <View style={s.inline}>
                      <View style={[s.dot, { backgroundColor: colors.royalBlue }]} />
                      <Text style={s.routeTxt} numberOfLines={1}>{trip.pickup_location}</Text>
                    </View>
                    <View style={s.inline}>
                      <View style={[s.dot, { backgroundColor: colors.gold }]} />
                      <Text style={s.routeTxt} numberOfLines={1}>{trip.destination_location}</Text>
                    </View>
                  </View>
                  <View style={s.modePill}>
                    <Text style={s.modeTxt}>{trip.trip_mode === "round_trip" ? "Round-trip" : "One-way"}</Text>
                  </View>
                </View>

                <View style={s.metaStrip}>
                  <View style={s.inline}>
                    <Ionicons name="calendar-outline" size={13} color={colors.textMuted} />
                    <Text style={s.metaTxt}>{formatShortDate(trip.travel_date)}</Text>
                  </View>
                  <View style={s.inline}>
                    <Ionicons name="time-outline" size={13} color={colors.textMuted} />
                    <Text style={s.metaTxt}>{formatTime12h(trip.departure_time)}</Text>
                  </View>
                  <View style={s.inline}>
                    <Ionicons name="people-outline" size={13} color={colors.textMuted} />
                    <Text style={s.metaTxt}>{joinedCount} joined</Text>
                  </View>
                </View>

                <View style={s.fareSummaryBox}>
                  <View style={s.fareCell}>
                    <Text style={s.fareLbl}>Your Seats</Text>
                    <Text style={s.fareVal}>{reqSeats}</Text>
                  </View>
                  <View style={s.fareDivider} />
                  <View style={s.fareCell}>
                    <Text style={s.fareLbl}>Fare / Person</Text>
                    <Text style={s.fareVal}>{formatCurrency(farePerPerson)}</Text>
                  </View>
                  <View style={s.fareDivider} />
                  <View style={s.fareCell}>
                    <Text style={s.fareLbl}>Total Amount</Text>
                    <Text style={s.fareVal}>{formatCurrency(totalAmount)}</Text>
                  </View>
                </View>
              </View>

              <View style={s.infoNotice}>
                <Ionicons name="information-circle" size={17} color={colors.royalBlue} />
                <Text style={s.infoTxt}>
                  We&apos;ll notify you once the ride creator accepts or rejects your request.
                </Text>
              </View>

              <Button
                label="View Request Status"
                variant="outline"
                onPress={() => router.replace("/ride-sharing/my-trips")}
              />
              <Button
                label="Back to Ride Sharing"
                variant="gold"
                onPress={() => router.replace("/ride-sharing")}
              />
            </>
          ) : (
            <Button label="View My Trips" variant="gold" onPress={() => router.replace("/ride-sharing/my-trips")} />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  body: { paddingHorizontal: 14, marginTop: -28, gap: 11 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 14,
    gap: 11,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 12,
    elevation: 3,
  },
  headRow: { flexDirection: "row", alignItems: "center", gap: 7 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15.5, color: colors.deepNavy },
  driverRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  driverName: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  inline: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingTxt: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.textMuted },
  pendingPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#EBF3FF",
    borderWidth: 1,
    borderColor: "#C7DAFF",
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  pendingTxt: { fontFamily: fonts.bold, fontSize: 10.5, color: "#1E40AF" },
  divider: { height: 1, backgroundColor: "#EEF3FA" },
  vehicleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  carImg: { width: 78, height: 46 },
  vehicleTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  vehicleName: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.deepNavy },
  seatsPill: { backgroundColor: "#E8F8F0", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2.5 },
  seatsTxt: { fontFamily: fonts.bold, fontSize: 10, color: "#0D7A48" },
  regBadge: { alignSelf: "flex-start", fontFamily: fonts.bold, fontSize: 10.5, color: colors.deepNavy, backgroundColor: "#F1F5F9", paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 6 },
  routeBox: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#F6F9FE", borderRadius: 13, padding: 11, gap: 8 },
  routeCol: { flex: 1, gap: 6 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  routeTxt: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy, flexShrink: 1 },
  modePill: { backgroundColor: "#EBF3FF", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  modeTxt: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.royalBlue },
  metaStrip: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 4 },
  metaTxt: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.deepNavy },
  fareSummaryBox: {
    flexDirection: "row",
    backgroundColor: "#FFF8E6",
    borderWidth: 1,
    borderColor: "#FCE5AE",
    borderRadius: 14,
    paddingVertical: 11,
  },
  fareCell: { flex: 1, alignItems: "center", gap: 2 },
  fareDivider: { width: 1, backgroundColor: "#F5DCA0" },
  fareLbl: { fontFamily: fonts.semibold, fontSize: 10.5, color: "#78350F" },
  fareVal: { fontFamily: fonts.bold, fontSize: 16, color: colors.deepNavy },
  infoNotice: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#EBF3FF", borderRadius: 13, padding: 11 },
  infoTxt: { flex: 1, fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: "#1E3A8A" },
});
