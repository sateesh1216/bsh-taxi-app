import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Image, Linking, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import {
  AmenityChips,
  DriverAvatar,
  RideShareErrorBanner,
  RideShareHeroHeader,
  StatusBadge,
  TripMembersRow,
} from "../../components/RideSharing";
import { callSupport } from "../../lib/contact";
import { useAuth } from "../../lib/auth";
import { useLightStatusBar } from "../../lib/statusBar";
import { carImageFor, describeRideShareError, formatShortDate, formatTime12h } from "../../lib/rideSharing";
import { getSharedTrip, type SharedTrip } from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

export default function LiveTrackingScreen() {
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
    const timer = setInterval(() => { void load(); }, 20_000);
    return () => clearInterval(timer);
  }, [load]));

  const openMaps = () => {
    if (!trip) return;
    const url = trip.live_lat && trip.live_lng
      ? `https://www.google.com/maps/search/?api=1&query=${trip.live_lat},${trip.live_lng}`
      : `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(trip.pickup_location)}&destination=${encodeURIComponent(trip.destination_location)}`;
    Linking.openURL(url).catch(() => Alert.alert("Could not open Maps"));
  };

  const shareTrip = () => {
    if (!trip) return;
    const code = trip.my_request?.booking_code || trip.trip_code;
    Share.share({
      message: `BSH Taxi Shared Trip (${code})\nRoute: ${trip.pickup_location} → ${trip.destination_location}\nDriver: ${trip.creator_name}\nVehicle: ${trip.vehicle_model} (${trip.vehicle_registration})\nStatus: ${trip.status}`,
    }).catch(() => {});
  };

  const triggerSOS = () => {
    Alert.alert("Emergency Assistance", "Choose who you want to call immediately.", [
      { text: "Cancel", style: "cancel" },
      { text: "BSH 24/7 Support", onPress: () => callSupport() },
      { text: "Police / Emergency (112)", style: "destructive", onPress: () => Linking.openURL("tel:112") },
    ]);
  };

  return (
    <View style={s.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 38 }}>
        <RideShareHeroHeader
          title="Live Trip"
          goldWord="Tracking"
          subtitle="Track your shared ride status, route and contacts."
          icon="location"
          bottomExtra={40}
        />

        <View style={s.body}>
          {loading ? (
            <ActivityIndicator color={colors.royalBlue} style={{ marginTop: 40 }} />
          ) : error && !trip ? (
            <RideShareErrorBanner message={error} onRetry={() => void load()} />
          ) : trip ? (
            <View style={s.card}>
              {/* Header ID + Status */}
              <View style={s.idRow}>
                <View style={s.idPill}>
                  <Ionicons name="ticket-outline" size={16} color="#0D7A48" />
                  <View>
                    <Text style={s.idLbl}>Booking ID</Text>
                    <Text style={s.idVal}>{trip.my_request?.booking_code || trip.trip_code}</Text>
                  </View>
                </View>
                <StatusBadge status={trip.status} kind="trip" />
              </View>

              {/* Route Strip */}
              <View style={s.routeHeader}>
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

              {/* Styled Route Map Canvas (zero native map dependency needed!) */}
              <View style={s.mapWrap}>
                <Svg height={190} width="100%" viewBox="0 0 360 190">
                  <Rect x={0} y={0} width={360} height={190} fill="#DCEEFB" />
                  <Path d="M 0 110 Q 90 40, 175 95 T 360 65 L 360 190 L 0 190 Z" fill="#C4E6C3" opacity={0.85} />
                  <Path d="M 20 190 Q 120 130, 220 150 T 360 120 L 360 190 Z" fill="#A7D8A8" opacity={0.7} />
                  <Path d="M 54 146 Q 130 108, 175 100 T 304 44" stroke="#FFFFFF" strokeWidth={11} strokeLinecap="round" fill="none" />
                  <Path d="M 54 146 Q 130 108, 175 100 T 304 44" stroke={colors.royalBlue} strokeWidth={5} strokeLinecap="round" fill="none" />
                  <Circle cx={54} cy={146} r={9} fill={colors.royalBlue} stroke="#FFFFFF" strokeWidth={3} />
                  <Circle cx={304} cy={44} r={9} fill={colors.gold} stroke="#FFFFFF" strokeWidth={3} />
                  <Circle cx={175} cy={100} r={20} fill="rgba(7,85,217,0.18)" />
                  <Circle cx={175} cy={100} r={11} fill="#FFFFFF" stroke={colors.royalBlue} strokeWidth={2.5} />
                </Svg>

                <View style={s.pinStart}>
                  <Text style={s.pinTxt} numberOfLines={1}>{trip.pickup_location}</Text>
                </View>
                <View style={s.pinEnd}>
                  <Text style={s.pinTxt} numberOfLines={1}>{trip.destination_location}</Text>
                </View>
                <Pressable onPress={openMaps} style={s.mapsFab}>
                  <Ionicons name="navigate" size={14} color="#FFFFFF" />
                  <Text style={s.mapsFabTxt}>Open Maps</Text>
                </Pressable>
              </View>

              {/* Telemetry Strip (truthful backend values — never faked) */}
              <View style={s.etaBox}>
                <View style={s.etaCell}>
                  <Ionicons name="speedometer-outline" size={18} color="#D97706" />
                  <View style={{ flex: 1 }}>
                    <Text style={s.etaLbl}>Estimated Arrival</Text>
                    <Text style={s.etaVal}>{trip.eta_label || "Open Maps for ETA"}</Text>
                  </View>
                </View>
                <View style={s.etaDivider} />
                <View style={s.etaCell}>
                  <Ionicons name="git-branch-outline" size={18} color={colors.royalBlue} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.etaLbl}>Distance</Text>
                    <Text style={s.etaVal}>{trip.distance_km ? `${trip.distance_km} km` : "—"}</Text>
                  </View>
                </View>
              </View>

              {/* Driver & Vehicle */}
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

              {/* Members */}
              <TripMembersRow
                creatorName={trip.creator_name}
                creatorPhoto={trip.creator_photo}
                passengers={trip.passengers}
                currentUserId={user?.uid}
              />

              {/* Bottom 3 Action Pills (matches Screenshot 7) */}
              <View style={s.actionRow}>
                <Pressable onPress={() => router.push(`/ride-sharing/${encodeURIComponent(trip.id)}`)} style={s.pillOutline}>
                  <Ionicons name="document-text-outline" size={15} color={colors.royalBlue} />
                  <Text style={s.pillOutlineTxt}>Details</Text>
                </Pressable>
                <Pressable onPress={shareTrip} style={s.pillOutline}>
                  <Ionicons name="share-social-outline" size={15} color={colors.royalBlue} />
                  <Text style={s.pillOutlineTxt}>Share Trip</Text>
                </Pressable>
                <Pressable onPress={triggerSOS} style={s.pillDanger}>
                  <Ionicons name="call" size={14} color={colors.danger} />
                  <Text style={s.pillDangerTxt}>SOS</Text>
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
  body: { paddingHorizontal: 14, marginTop: -24 },
  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 13,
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

  routeHeader: { backgroundColor: "#F6F9FE", borderRadius: 12, padding: 10, gap: 6 },
  routeLine: { flexDirection: "row", alignItems: "center", gap: 5 },
  routeCity: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy, flexShrink: 1 },
  metaStrip: { flexDirection: "row", justifyContent: "space-between" },
  metaTxt: { fontFamily: fonts.semibold, fontSize: 11, color: colors.textMuted },

  mapWrap: { borderRadius: 16, overflow: "hidden", borderWidth: 1, borderColor: "#CBDFF5", height: 190 },
  pinStart: { position: "absolute", left: 10, bottom: 12, backgroundColor: "#FFFFFF", borderRadius: 9, paddingHorizontal: 8, paddingVertical: 4, maxWidth: 130, elevation: 2 },
  pinEnd: { position: "absolute", right: 10, top: 10, backgroundColor: "#FFFFFF", borderRadius: 9, paddingHorizontal: 8, paddingVertical: 4, maxWidth: 130, elevation: 2 },
  pinTxt: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.deepNavy },
  mapsFab: { position: "absolute", right: 10, bottom: 10, flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: colors.royalBlue, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6, elevation: 3 },
  mapsFabTxt: { fontFamily: fonts.bold, fontSize: 11, color: "#FFFFFF" },

  etaBox: { flexDirection: "row", alignItems: "center", backgroundColor: "#F6F9FE", borderRadius: 13, paddingVertical: 10, paddingHorizontal: 10, gap: 8 },
  etaCell: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8 },
  etaDivider: { width: 1, height: 28, backgroundColor: "#DCE7F5" },
  etaLbl: { fontFamily: fonts.semibold, fontSize: 10, color: colors.textMuted },
  etaVal: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy },

  driverBox: { backgroundColor: "#F6F9FE", borderRadius: 14, padding: 11, gap: 9 },
  driverRow: { flexDirection: "row", alignItems: "center", gap: 9 },
  driverName: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.deepNavy },
  inline: { flexDirection: "row", alignItems: "center", gap: 3 },
  ratingTxt: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.textMuted },
  contactBtn: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#C7DAFF", borderRadius: 999, paddingHorizontal: 9, paddingVertical: 5 },
  contactTxt: { fontFamily: fonts.bold, fontSize: 11, color: colors.royalBlue },
  vehicleRow: { flexDirection: "row", alignItems: "center", gap: 10, borderTopWidth: 1, borderTopColor: "#E6EEF8", paddingTop: 8 },
  carImg: { width: 72, height: 42 },
  vehicleName: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  regBadge: { alignSelf: "flex-start", fontFamily: fonts.bold, fontSize: 10, color: colors.deepNavy, backgroundColor: "#FFFFFF", paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },

  actionRow: { flexDirection: "row", gap: 7, marginTop: 2 },
  pillOutline: { flex: 1, height: 40, borderRadius: 20, borderWidth: 1, borderColor: "#C7DAFF", backgroundColor: "#FFFFFF", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5 },
  pillOutlineTxt: { fontFamily: fonts.bold, fontSize: 12, color: colors.royalBlue },
  pillDanger: { flex: 0.8, height: 40, borderRadius: 20, borderWidth: 1, borderColor: "#FECDCA", backgroundColor: "#FEF3F2", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5 },
  pillDangerTxt: { fontFamily: fonts.bold, fontSize: 12, color: colors.danger },
});
