import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Image, Linking, Pressable, Share, StyleSheet, Text, TextInput, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { KeyboardSafeScrollView } from "../../components/KeyboardSafeView";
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
import { getSharedTrip, submitTripRating, type SharedTrip } from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

export default function TripCompletedScreen() {
  useLightStatusBar();
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const id = typeof tripId === "string" ? tripId : "";

  const [trip, setTrip] = useState<SharedTrip | null>(null);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(5);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [rated, setRated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const data = await getSharedTrip(id);
      setTrip(data);
      if (data.my_rating) {
        setRating(data.my_rating);
        setRated(true);
      }
    } catch (e) {
      setError(describeRideShareError(e).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const sendRating = async () => {
    if (!trip) return;
    setSubmitting(true);
    setError(null);
    try {
      await submitTripRating(trip.id, rating, feedback);
      setRated(true);
      Alert.alert("Thank you!", "Your rating has been saved.");
    } catch (e) {
      setError(describeRideShareError(e).message);
    } finally {
      setSubmitting(false);
    }
  };

  const shareReceipt = () => {
    if (!trip) return;
    const req = trip.my_request;
    const seats = req?.seats_requested ?? 1;
    const total = req?.total_fare ?? trip.fare_per_person * seats;
    Share.share({
      message: [
        "BSH Taxi Services — Ride Sharing Receipt",
        `Booking ID: ${req?.booking_code || trip.trip_code}`,
        `Route: ${trip.pickup_location} → ${trip.destination_location}`,
        `Date: ${formatShortDate(trip.travel_date)} ${formatTime12h(trip.departure_time)}`,
        `Driver: ${trip.creator_name}`,
        `Vehicle: ${trip.vehicle_model} (${trip.vehicle_registration})`,
        `Seats: ${seats} × ${formatCurrency(trip.fare_per_person)}`,
        `Total Amount: ${formatCurrency(total)}`,
      ].join("\n"),
    }).catch(() => {});
  };

  const req = trip?.my_request;
  const seats = req?.seats_requested ?? 1;
  const total = req?.total_fare ?? (trip ? trip.fare_per_person * seats : 0);

  return (
    <View style={s.root}>
      <KeyboardSafeScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 38 }}>
        <RideShareHeroHeader
          title="Trip"
          goldWord="Completed!"
          subtitle="You've safely reached your destination."
          icon="flag"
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
                <View style={s.idRow}>
                  <View style={s.idPill}>
                    <Ionicons name="ticket-outline" size={16} color="#0D7A48" />
                    <View>
                      <Text style={s.idLbl}>Booking ID</Text>
                      <Text style={s.idVal}>{req?.booking_code || trip.trip_code}</Text>
                    </View>
                  </View>
                  <View style={s.doneBadge}>
                    <Ionicons name="checkmark-circle" size={14} color="#0D7A48" />
                    <Text style={s.doneTxt}>Completed</Text>
                  </View>
                </View>

                {/* Trip Summary */}
                <Text style={s.sectionTitle}>Trip Summary</Text>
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
                    <Text style={s.metaTxt}>
                      {formatTime12h(trip.departure_time)}
                      {trip.arrival_time ? ` – ${formatTime12h(trip.arrival_time)}` : ""}
                    </Text>
                    {trip.duration_label ? <Text style={s.metaTxt}>{trip.duration_label}</Text> : null}
                  </View>
                </View>

                {/* Ride Details */}
                <Text style={s.sectionTitle}>Ride Details</Text>
                <View style={s.driverBox}>
                  <View style={s.driverRow}>
                    <DriverAvatar name={trip.creator_name} photo={trip.creator_photo} size={46} verified={trip.creator_verified} />
                    <View style={{ flex: 1 }}>
                      <Text style={s.driverName}>{trip.creator_name}</Text>
                      {trip.creator_rating ? (
                        <View style={s.inline}>
                          <Ionicons name="star" size={12} color="#F59E0B" />
                          <Text style={s.ratingTxt}>{trip.creator_rating.toFixed(1)}</Text>
                        </View>
                      ) : null}
                    </View>
                    {trip.creator_phone ? (
                      <Pressable onPress={() => Linking.openURL(`tel:${trip.creator_phone}`)} style={s.contactBtn}>
                        <Ionicons name="call" size={13} color={colors.royalBlue} />
                        <Text style={s.contactTxt}>Call</Text>
                      </Pressable>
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

                {/* Fare Summary */}
                <Text style={s.sectionTitle}>Fare Summary</Text>
                <View style={s.fareRow}>
                  <Text style={s.fareLbl}>Fare per person</Text>
                  <Text style={s.fareVal}>{formatCurrency(trip.fare_per_person)}</Text>
                </View>
                <View style={s.fareRow}>
                  <Text style={s.fareLbl}>Your seats</Text>
                  <Text style={s.fareVal}>{seats}</Text>
                </View>
                <View style={s.totalRow}>
                  <Text style={s.totalLbl}>Total Fare</Text>
                  <Text style={s.totalVal}>{formatCurrency(total)}</Text>
                </View>
              </View>

              {/* Rating Card */}
              <View style={s.card}>
                <View style={s.inline}>
                  <Ionicons name="star-outline" size={18} color={colors.gold} />
                  <Text style={s.sectionTitle}>Rate Your Experience</Text>
                </View>
                <Text style={s.subCopy}>How was your shared ride?</Text>

                <View style={s.starsRow}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Pressable key={star} disabled={rated} onPress={() => setRating(star)} hitSlop={6}>
                      <Ionicons
                        name={star <= rating ? "star" : "star-outline"}
                        size={34}
                        color={star <= rating ? colors.gold : "#CBD5E1"}
                      />
                    </Pressable>
                  ))}
                  <Text style={s.ratingNum}>{rating.toFixed(1)} / 5</Text>
                </View>

                {!rated ? (
                  <TextInput
                    value={feedback}
                    onChangeText={setFeedback}
                    placeholder="Share your feedback (optional)"
                    placeholderTextColor="#94A3B8"
                    multiline
                    numberOfLines={2}
                    textAlignVertical="top"
                    style={s.textArea}
                  />
                ) : null}

                {error ? <RideShareErrorBanner message={error} /> : null}

                {!rated ? (
                  <Button
                    label={submitting ? "Submitting..." : "Submit Rating"}
                    variant="gold"
                    onPress={() => void sendRating()}
                    disabled={submitting}
                  />
                ) : (
                  <View style={s.ratedPill}>
                    <Ionicons name="checkmark-circle" size={17} color={colors.success} />
                    <Text style={s.ratedTxt}>Thanks for rating this trip!</Text>
                  </View>
                )}

                <Button label="View / Share Trip Receipt" variant="outline" onPress={shareReceipt} />
                <Button label="Back to Ride Sharing" variant="glass" onPress={() => router.replace("/ride-sharing")} />
              </View>
            </>
          ) : null}
        </View>
      </KeyboardSafeScrollView>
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
  idRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  idPill: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: "#E8F8F0", borderRadius: 11, paddingHorizontal: 10, paddingVertical: 6 },
  idLbl: { fontFamily: fonts.semibold, fontSize: 9.5, color: "#0D7A48" },
  idVal: { fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy },
  doneBadge: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#E8F8F0", borderWidth: 1, borderColor: "#BDEBD4", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  doneTxt: { fontFamily: fonts.bold, fontSize: 11.5, color: "#0D7A48" },

  sectionTitle: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.deepNavy },
  subCopy: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted, marginTop: -6 },
  routeBox: { backgroundColor: "#F6F9FE", borderRadius: 12, padding: 11, gap: 6 },
  routeLine: { flexDirection: "row", alignItems: "center", gap: 5 },
  routeCity: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy, flexShrink: 1 },
  metaStrip: { flexDirection: "row", justifyContent: "space-between" },
  metaTxt: { fontFamily: fonts.semibold, fontSize: 11, color: colors.textMuted },

  driverBox: { backgroundColor: "#F6F9FE", borderRadius: 14, padding: 11, gap: 9 },
  driverRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  driverName: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.deepNavy },
  inline: { flexDirection: "row", alignItems: "center", gap: 5 },
  ratingTxt: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.textMuted },
  contactBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#C7DAFF", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  contactTxt: { fontFamily: fonts.bold, fontSize: 11, color: colors.royalBlue },
  vehicleRow: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: "#E6EEF8", paddingTop: 8 },
  carImg: { width: 72, height: 42 },
  vehicleName: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  regBadge: { alignSelf: "flex-start", fontFamily: fonts.bold, fontSize: 10, color: colors.deepNavy, backgroundColor: "#FFFFFF", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },

  fareRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  fareLbl: { fontFamily: fonts.body, fontSize: 13, color: colors.textMuted },
  fareVal: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", backgroundColor: "#FFF8E6", borderWidth: 1, borderColor: "#FCE5AE", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  totalLbl: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  totalVal: { fontFamily: fonts.heading, fontSize: 19, color: colors.deepNavy },

  starsRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  ratingNum: { marginLeft: "auto", fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  textArea: { minHeight: 68, borderRadius: 12, borderWidth: 1, borderColor: "#DCE7F5", backgroundColor: "#F6F9FE", paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.body, fontSize: 13, color: colors.deepNavy },
  ratedPill: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, backgroundColor: "#E8F8F0", borderRadius: 12, paddingVertical: 10 },
  ratedTxt: { fontFamily: fonts.bold, fontSize: 13, color: "#0D7A48" },
});
