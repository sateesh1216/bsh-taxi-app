import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  AmenityChips,
  RideShareErrorBanner,
  RideShareHeroHeader,
} from "../../components/RideSharing";
import { formatCurrency } from "../../lib/booking";
import { useLightStatusBar } from "../../lib/statusBar";
import { carImageFor, describeRideShareError, formatShortDate, formatTime12h } from "../../lib/rideSharing";
import { getSharedTrip, updateTripStatus, type SharedTrip } from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

export default function TripPublishedScreen() {
  useLightStatusBar();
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

  const shareLink = trip ? `https://bshtaxiservices.com/trip/${trip.trip_code}` : "";

  const onShare = () => {
    if (!trip) return;
    Share.share({
      message: `Join my shared BSH Taxi trip (${trip.trip_code})!\nRoute: ${trip.pickup_location} → ${trip.destination_location}\nDate: ${formatShortDate(trip.travel_date)}, ${formatTime12h(trip.departure_time)}\nFare: ${formatCurrency(trip.fare_per_person)}/person\nSeats: ${trip.shared_seats}\n${shareLink}`,
    }).catch(() => {});
  };

  const onCancel = () => {
    if (!trip) return;
    Alert.alert("Cancel this trip?", "This trip will be removed from open passenger search.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Cancel Trip",
        style: "destructive",
        onPress: async () => {
          try {
            await updateTripStatus(trip.id, "cancelled");
            router.replace("/ride-sharing/my-trips");
          } catch (e) {
            setError(describeRideShareError(e).message);
          }
        },
      },
    ]);
  };

  return (
    <View style={s.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 38 }}>
        <RideShareHeroHeader
          title="Trip Published"
          goldWord="Successfully!"
          subtitle="Your shared trip is live and accepting passenger requests."
          icon="checkmark-circle"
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
              <View style={s.idRow}>
                <View style={s.idPill}>
                  <Ionicons name="ticket-outline" size={17} color="#0D7A48" />
                  <View>
                    <Text style={s.idLbl}>Trip ID</Text>
                    <Text style={s.idVal}>{trip.trip_code}</Text>
                  </View>
                </View>
                <View style={s.liveBadge}>
                  <View style={s.liveDot} />
                  <Text style={s.liveTxt}>Live - Accepting</Text>
                </View>
              </View>

              <View style={s.secHead}>
                <Ionicons name="car-sport" size={17} color={colors.royalBlue} />
                <Text style={s.secTitle}>Trip Details</Text>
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
                  <Text style={s.metaTxt}>{trip.trip_mode === "round_trip" ? "Round-trip" : "One-way"}</Text>
                </View>
              </View>

              <View style={s.vehicleRow}>
                <Image source={carImageFor(trip.vehicle_type, trip.vehicle_model)} style={s.carImg} resizeMode="contain" />
                <View style={{ flex: 1 }}>
                  <Text style={s.vehicleName}>{trip.vehicle_model}</Text>
                  <Text style={s.regBadge}>{trip.vehicle_registration}</Text>
                </View>
                <View style={s.seatStat}>
                  <Text style={s.seatLbl}>Total</Text>
                  <Text style={s.seatNum}>{trip.total_seats}</Text>
                </View>
                <View style={s.seatStat}>
                  <Text style={s.seatLbl}>Shared</Text>
                  <Text style={s.seatNum}>{trip.shared_seats}</Text>
                </View>
              </View>

              <View style={s.fareAmenities}>
                <View>
                  <Text style={s.fareLbl}>Fare per Person</Text>
                  <Text style={s.fareVal}>{formatCurrency(trip.fare_per_person)}</Text>
                </View>
                <AmenityChips items={trip.amenities} />
              </View>

              {/* Share Trip Box */}
              <View style={s.shareBox}>
                <Text style={s.shareTitle}>Share Trip with Others</Text>
                <Text style={s.shareSub}>Invite people to fill seats faster.</Text>
                <View style={s.shareRow}>
                  <Text style={s.shareLink} numberOfLines={1}>{shareLink}</Text>
                  <Pressable onPress={onShare} style={s.shareBtn}>
                    <Ionicons name="share-social" size={14} color={colors.deepNavy} />
                    <Text style={s.shareBtnTxt}>Share Trip</Text>
                  </Pressable>
                </View>
              </View>

              {/* Requests preview */}
              <View style={s.reqPreview}>
                <Ionicons name="people-outline" size={22} color="#64748B" />
                <Text style={s.reqTitle}>Passenger Requests ({trip.pending_requests_count ?? 0})</Text>
                <Text style={s.reqSub}>Share your trip link to get passengers quickly.</Text>
              </View>

              {/* 4 Bottom Quick Actions (matches Screenshot 1!) */}
              <View style={s.actionsGrid}>
                <Pressable onPress={() => router.push({ pathname: "/ride-sharing/requests", params: { tripId: trip.id } })} style={[s.actTile, { backgroundColor: "#EFF6FF" }]}>
                  <Ionicons name="people" size={20} color={colors.royalBlue} />
                  <Text style={s.actTxt}>Manage{"\n"}Requests</Text>
                </Pressable>
                <Pressable onPress={() => router.push({ pathname: "/ride-sharing/trip-earnings", params: { tripId: trip.id } })} style={[s.actTile, { backgroundColor: "#E8F8F0" }]}>
                  <Ionicons name="cash-outline" size={20} color="#059669" />
                  <Text style={s.actTxt}>Trip{"\n"}Earnings</Text>
                </Pressable>
                <Pressable onPress={onCancel} style={[s.actTile, { backgroundColor: "#FFF4DB" }]}>
                  <Ionicons name="close-circle-outline" size={20} color="#D97706" />
                  <Text style={s.actTxt}>Cancel{"\n"}Trip</Text>
                </Pressable>
                <Pressable onPress={() => router.replace(`/ride-sharing/${encodeURIComponent(trip.id)}`)} style={[s.actTile, { backgroundColor: "#F3EEFF" }]}>
                  <Ionicons name="document-text-outline" size={20} color="#6D28D9" />
                  <Text style={s.actTxt}>Trip{"\n"}Details</Text>
                </Pressable>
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
  body: { paddingHorizontal: 14, marginTop: -28 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 14,
    gap: 11,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  idRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  idPill: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: "#E8F8F0", borderRadius: 11, paddingHorizontal: 10, paddingVertical: 6 },
  idLbl: { fontFamily: fonts.semibold, fontSize: 9.5, color: "#0D7A48" },
  idVal: { fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy },
  liveBadge: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#E8F8F0", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.success },
  liveTxt: { fontFamily: fonts.bold, fontSize: 11, color: "#0D7A48" },

  secHead: { flexDirection: "row", alignItems: "center", gap: 6 },
  secTitle: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.deepNavy },
  routeBox: { backgroundColor: "#F6F9FE", borderRadius: 12, padding: 10, gap: 6 },
  routeLine: { flexDirection: "row", alignItems: "center", gap: 5 },
  routeCity: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy, flexShrink: 1 },
  metaStrip: { flexDirection: "row", justifyContent: "space-between" },
  metaTxt: { fontFamily: fonts.semibold, fontSize: 11, color: colors.textMuted },

  vehicleRow: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#F6F9FE", borderRadius: 12, padding: 10 },
  carImg: { width: 66, height: 38 },
  vehicleName: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  regBadge: { alignSelf: "flex-start", fontFamily: fonts.bold, fontSize: 10, color: colors.deepNavy, backgroundColor: "#FFFFFF", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 5, marginTop: 2 },
  seatStat: { alignItems: "center", paddingHorizontal: 7 },
  seatLbl: { fontFamily: fonts.semibold, fontSize: 9.5, color: colors.textMuted },
  seatNum: { fontFamily: fonts.bold, fontSize: 16, color: colors.royalBlue },

  fareAmenities: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  fareLbl: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.textMuted },
  fareVal: { fontFamily: fonts.heading, fontSize: 20, color: colors.deepNavy },

  shareBox: { backgroundColor: "#FFF8E6", borderWidth: 1, borderColor: "#FCE5AE", borderRadius: 14, padding: 11, gap: 5 },
  shareTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy },
  shareSub: { fontFamily: fonts.body, fontSize: 11, color: "#78350F" },
  shareRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 3 },
  shareLink: { flex: 1, backgroundColor: "#FFFFFF", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, fontFamily: fonts.semibold, fontSize: 11, color: colors.deepNavy, overflow: "hidden" },
  shareBtn: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: colors.gold, borderRadius: 999, paddingHorizontal: 13, paddingVertical: 9 },
  shareBtnTxt: { fontFamily: fonts.bold, fontSize: 12, color: colors.deepNavy },

  reqPreview: { backgroundColor: "#F6F9FE", borderRadius: 13, padding: 13, alignItems: "center", gap: 3 },
  reqTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy },
  reqSub: { fontFamily: fonts.body, fontSize: 11, color: colors.textMuted, textAlign: "center" },

  actionsGrid: { flexDirection: "row", gap: 7 },
  actTile: { flex: 1, borderRadius: 13, paddingVertical: 10, paddingHorizontal: 4, alignItems: "center", gap: 4 },
  actTxt: { fontFamily: fonts.bold, fontSize: 10, color: colors.deepNavy, textAlign: "center", lineHeight: 13 },
});
