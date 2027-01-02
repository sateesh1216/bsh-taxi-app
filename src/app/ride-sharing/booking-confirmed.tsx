import { useCallback, useState } from "react";
import { ActivityIndicator, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Button } from "../../components/Button";
import {
  AmenityChips,
  DriverAvatar,
  RideShareErrorBanner,
  RideShareHeroHeader,
  TripMembersRow,
} from "../../components/RideSharing";
import { formatCurrency } from "../../lib/booking";
import { useAuth } from "../../lib/auth";
import { useLightStatusBar } from "../../lib/statusBar";
import { carImageFor, describeRideShareError, formatShortDate, formatTime12h } from "../../lib/rideSharing";
import { getSharedTrip, type SharedTrip } from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

export default function BookingConfirmedScreen() {
  useLightStatusBar();
  const { user } = useAuth();
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const id = typeof tripId === "string" ? tripId : "";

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

  const req = trip?.my_request;
  const bookingId = req?.booking_code || trip?.trip_code || "—";
  const seats = req?.seats_requested ?? 1;
  const total = req?.total_fare ?? (trip ? trip.fare_per_person * seats : 0);

  return (
    <View style={s.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 38 }}>
        <RideShareHeroHeader
          title="Booking"
          goldWord="Confirmed!"
          subtitle="Your join request has been accepted. You're now part of this shared trip."
          icon="checkmark"
          centerHero
          bottomExtra={44}
        />

        <View style={s.body}>
          {loading ? (
            <ActivityIndicator color={colors.royalBlue} style={{ marginTop: 40 }} />
          ) : error && !trip ? (
            <RideShareErrorBanner message={error} onRetry={() => void load()} />
          ) : trip ? (
            <View style={s.card}>
              {/* Booking ID Row */}
              <View style={s.idRow}>
                <View style={s.idPill}>
                  <Ionicons name="ticket-outline" size={18} color="#0D7A48" />
                  <View>
                    <Text style={s.idLbl}>Booking ID</Text>
                    <Text style={s.idVal}>{bookingId}</Text>
                  </View>
                </View>
                <View style={s.confirmedBadge}>
                  <Ionicons name="checkmark-circle" size={14} color="#0D7A48" />
                  <Text style={s.confirmedTxt}>Confirmed</Text>
                </View>
              </View>

              {/* Trip Details */}
              <Text style={s.sectionTitle}>Trip Details</Text>
              <View style={s.routeBox}>
                <View style={s.routeLine}>
                  <Ionicons name="location" size={16} color={colors.royalBlue} />
                  <Text style={s.routeCity} numberOfLines={1}>{trip.pickup_location}</Text>
                  <Ionicons name="arrow-forward" size={14} color="#64748B" />
                  <Ionicons name="location" size={16} color={colors.gold} />
                  <Text style={s.routeCity} numberOfLines={1}>{trip.destination_location}</Text>
                </View>
                <View style={s.metaStrip}>
                  <View style={s.inline}><Ionicons name="calendar-outline" size={13} color={colors.textMuted} /><Text style={s.metaTxt}>{formatShortDate(trip.travel_date)}</Text></View>
                  <View style={s.inline}><Ionicons name="time-outline" size={13} color={colors.textMuted} /><Text style={s.metaTxt}>{formatTime12h(trip.departure_time)}</Text></View>
                  <View style={s.inline}><Ionicons name="swap-horizontal" size={13} color={colors.textMuted} /><Text style={s.metaTxt}>{trip.trip_mode === "round_trip" ? "Round-trip" : "One-way"}</Text></View>
                </View>
              </View>

              {/* Driver & Vehicle */}
              <Text style={s.sectionTitle}>Ride Creator (Driver)</Text>
              <View style={s.driverBox}>
                <View style={s.driverRow}>
                  <DriverAvatar name={trip.creator_name} photo={trip.creator_photo} size={46} verified={trip.creator_verified} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.driverName}>{trip.creator_name}</Text>
                    {trip.creator_rating ? (
                      <View style={s.inline}>
                        <Ionicons name="star" size={12} color="#F59E0B" />
                        <Text style={s.ratingTxt}>
                          {trip.creator_rating.toFixed(1)}
                          {trip.creator_trips_count ? ` (${trip.creator_trips_count} trips)` : ""}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  {trip.creator_phone ? (
                    <View style={{ flexDirection: "row", gap: 6 }}>
                      <Pressable onPress={() => Linking.openURL(`tel:${trip.creator_phone}`)} style={s.contactBtn}>
                        <Ionicons name="call" size={13} color={colors.royalBlue} />
                        <Text style={s.contactTxt}>Call</Text>
                      </Pressable>
                      <Pressable onPress={() => Linking.openURL(`sms:${trip.creator_phone}`)} style={s.contactBtn}>
                        <Ionicons name="chatbubble-outline" size={13} color={colors.royalBlue} />
                        <Text style={s.contactTxt}>Chat</Text>
                      </Pressable>
                    </View>
                  ) : null}
                </View>
                <View style={s.vehicleRow}>
                  <Image source={carImageFor(trip.vehicle_type, trip.vehicle_model)} style={s.carImg} resizeMode="contain" />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={s.vehicleName}>{trip.vehicle_model || trip.vehicle_type}</Text>
                    <Text style={s.regBadge}>{trip.vehicle_registration}</Text>
                    <AmenityChips items={trip.amenities} />
                  </View>
                </View>
              </View>

              {/* Fare Highlight */}
              <Text style={s.sectionTitle}>Your Booking</Text>
              <View style={s.fareSummaryBox}>
                <View style={s.fareCell}>
                  <Text style={s.fareLbl}>Your Seats</Text>
                  <Text style={s.fareVal}>{seats}</Text>
                </View>
                <View style={s.fareDivider} />
                <View style={s.fareCell}>
                  <Text style={s.fareLbl}>Fare / Person</Text>
                  <Text style={s.fareVal}>{formatCurrency(trip.fare_per_person)}</Text>
                </View>
                <View style={s.fareDivider} />
                <View style={s.fareCell}>
                  <Text style={s.fareLbl}>Total Amount</Text>
                  <Text style={s.fareVal}>{formatCurrency(total)}</Text>
                </View>
              </View>

              {/* Members */}
              <TripMembersRow
                creatorName={trip.creator_name}
                creatorPhoto={trip.creator_photo}
                passengers={trip.passengers}
                currentUserId={user?.uid}
              />

              <View style={s.bottomBtns}>
                <Button
                  label="Trip Details"
                  variant="outline"
                  onPress={() => router.replace(`/ride-sharing/${encodeURIComponent(trip.id)}`)}
                  style={{ flex: 1 }}
                />
                <Button
                  label="My Shared Trips"
                  variant="gold"
                  onPress={() => router.replace("/ride-sharing/my-trips")}
                  style={{ flex: 1.2 }}
                />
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
  body: { paddingHorizontal: 14, marginTop: -28, gap: 12 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 14,
    gap: 12,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  idRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  idPill: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#E8F8F0", borderRadius: 12, paddingHorizontal: 11, paddingVertical: 7 },
  idLbl: { fontFamily: fonts.semibold, fontSize: 10, color: "#0D7A48" },
  idVal: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  confirmedBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#E8F8F0", borderWidth: 1, borderColor: "#BDEBD4", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  confirmedTxt: { fontFamily: fonts.bold, fontSize: 11.5, color: "#0D7A48" },

  sectionTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy, marginTop: 2 },
  routeBox: { backgroundColor: "#F6F9FE", borderRadius: 13, padding: 11, gap: 8 },
  routeLine: { flexDirection: "row", alignItems: "center", gap: 5 },
  routeCity: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy, flexShrink: 1 },
  metaStrip: { flexDirection: "row", justifyContent: "space-between" },
  inline: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaTxt: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.textMuted },

  driverBox: { backgroundColor: "#F6F9FE", borderRadius: 14, padding: 11, gap: 10 },
  driverRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  driverName: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.deepNavy },
  ratingTxt: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.textMuted },
  contactBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#C7DAFF", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5 },
  contactTxt: { fontFamily: fonts.bold, fontSize: 11, color: colors.royalBlue },
  vehicleRow: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: "#E6EEF8", paddingTop: 9 },
  carImg: { width: 76, height: 44 },
  vehicleName: { fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy },
  regBadge: { alignSelf: "flex-start", fontFamily: fonts.bold, fontSize: 10.5, color: colors.deepNavy, backgroundColor: "#FFFFFF", paddingHorizontal: 8, paddingVertical: 2.5, borderRadius: 6 },

  fareSummaryBox: { flexDirection: "row", backgroundColor: "#FFF8E6", borderWidth: 1, borderColor: "#FCE5AE", borderRadius: 14, paddingVertical: 11 },
  fareCell: { flex: 1, alignItems: "center", gap: 2 },
  fareDivider: { width: 1, backgroundColor: "#F5DCA0" },
  fareLbl: { fontFamily: fonts.semibold, fontSize: 10.5, color: "#78350F" },
  fareVal: { fontFamily: fonts.bold, fontSize: 16, color: colors.deepNavy },
  bottomBtns: { flexDirection: "row", gap: 8, marginTop: 4 },
});
