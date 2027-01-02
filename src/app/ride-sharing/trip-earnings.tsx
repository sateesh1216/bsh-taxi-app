import { useCallback, useState } from "react";
import { ActivityIndicator, Image, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Button } from "../../components/Button";
import {
  DriverAvatar,
  RideShareEmptyState,
  RideShareErrorBanner,
  RideShareHeroHeader,
  StatusBadge,
} from "../../components/RideSharing";
import { formatCurrency } from "../../lib/booking";
import { useLightStatusBar } from "../../lib/statusBar";
import { carImageFor, describeRideShareError, formatShortDate, formatTime12h } from "../../lib/rideSharing";
import { getTripEarnings, type TripEarningsDetail } from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

export default function TripEarningsScreen() {
  useLightStatusBar();
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  const id = typeof tripId === "string" ? tripId : "";

  const [data, setData] = useState<TripEarningsDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!id) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      setData(await getTripEarnings(id));
    } catch (e) {
      setError(describeRideShareError(e).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const pct = data && data.total_fare > 0 ? Math.min(100, Math.round((data.collected_amount / data.total_fare) * 100)) : 0;

  const shareReceipt = () => {
    if (!data) return;
    Share.share({
      message: [
        `BSH Taxi — Trip Earnings Summary (${data.trip.trip_code})`,
        `Route: ${data.trip.pickup_location} → ${data.trip.destination_location}`,
        `Total Fare: ${formatCurrency(data.total_fare)}`,
        `Collected: ${formatCurrency(data.collected_amount)}`,
        `Pending: ${formatCurrency(data.pending_amount)}`,
        `Platform Fee: -${formatCurrency(data.platform_fee)}`,
        `Net Earnings: ${formatCurrency(data.net_earnings)}`,
      ].join("\n"),
    }).catch(() => {});
  };

  return (
    <View style={s.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 38 }}>
        <RideShareHeroHeader
          title="Trip Earnings"
          goldWord="& Payments"
          subtitle="Track fare collection, passenger payments and your earnings."
          icon="cash"
          bottomExtra={40}
        />

        <View style={s.body}>
          {loading ? (
            <ActivityIndicator color={colors.royalBlue} style={{ marginTop: 40 }} />
          ) : error && !data ? (
            <RideShareErrorBanner message={error} onRetry={() => void load()} />
          ) : data ? (
            <View style={s.card}>
              <View style={s.idRow}>
                <View style={s.idPill}>
                  <Ionicons name="ticket-outline" size={16} color="#0D7A48" />
                  <Text style={s.idVal}>{data.trip.trip_code}</Text>
                </View>
                <StatusBadge status={data.trip.status} kind="trip" />
              </View>

              <View style={s.routeBox}>
                <Text style={s.routeTxt}>{data.trip.pickup_location} → {data.trip.destination_location}</Text>
                <Text style={s.metaTxt}>
                  {formatShortDate(data.trip.travel_date)} · {formatTime12h(data.trip.departure_time)}
                </Text>
                <View style={s.vehicleRow}>
                  <Image source={carImageFor(data.trip.vehicle_type, data.trip.vehicle_model)} style={s.carImg} resizeMode="contain" />
                  <Text style={s.metaTxt}>{data.trip.vehicle_model} · {data.trip.vehicle_registration}</Text>
                </View>
              </View>

              <Text style={s.secTitle}>Payment Summary</Text>
              <View style={s.sumRow}>
                <View style={[s.sumBox, { backgroundColor: "#E8F8F0" }]}>
                  <Text style={s.sumVal}>{formatCurrency(data.total_fare)}</Text>
                  <Text style={s.sumLbl}>Total Fare</Text>
                </View>
                <View style={[s.sumBox, { backgroundColor: "#EFF6FF" }]}>
                  <Text style={s.sumVal}>{formatCurrency(data.collected_amount)}</Text>
                  <Text style={s.sumLbl}>Collected</Text>
                </View>
                <View style={[s.sumBox, { backgroundColor: "#FFF8E6" }]}>
                  <Text style={s.sumVal}>{formatCurrency(data.pending_amount)}</Text>
                  <Text style={s.sumLbl}>Pending</Text>
                </View>
              </View>

              <View style={{ gap: 5 }}>
                <View style={s.progHead}>
                  <Text style={s.metaTxt}>Collection Progress</Text>
                  <Text style={s.progPct}>{pct}%</Text>
                </View>
                <View style={s.progTrack}>
                  <View style={[s.progFill, { width: `${pct}%` }]} />
                </View>
              </View>

              <Text style={s.secTitle}>Passenger-wise Payment</Text>
              {data.payments.length === 0 ? (
                <RideShareEmptyState icon="people-outline" title="No passenger payments yet" message="Accepted passenger payments will be listed here." />
              ) : (
                <View style={{ gap: 8 }}>
                  {data.payments.map((p) => (
                    <View key={p.request_id} style={s.payRow}>
                      <DriverAvatar name={p.passenger_name} photo={p.passenger_photo} size={38} />
                      <View style={{ flex: 1 }}>
                        <Text style={s.pName}>{p.passenger_name}</Text>
                        <Text style={s.metaTxt}>Seats: {p.seats_booked}{p.seat_labels?.length ? ` (${p.seat_labels.join(", ")})` : ""}</Text>
                      </View>
                      <Text style={s.pAmt}>{formatCurrency(p.amount)}</Text>
                      <View style={[s.pStatus, p.status === "paid" ? s.pPaid : s.pPending]}>
                        <Text style={[s.pStatusTxt, { color: p.status === "paid" ? "#0D7A48" : "#9A6200" }]}>
                          {p.status === "paid" ? "Paid" : "Pending"}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              <Text style={s.secTitle}>Earnings Breakdown</Text>
              <View style={s.breakBox}>
                <View style={s.breakRow}><Text style={s.metaTxt}>Total Fare</Text><Text style={s.breakVal}>{formatCurrency(data.total_fare)}</Text></View>
                <View style={s.breakRow}><Text style={s.metaTxt}>Platform Fee</Text><Text style={s.breakVal}>− {formatCurrency(data.platform_fee)}</Text></View>
                <View style={s.netRow}><Text style={s.netLbl}>Your Earnings (Net)</Text><Text style={s.netVal}>{formatCurrency(data.net_earnings)}</Text></View>
              </View>

              <View style={s.btnRow}>
                <Button label="Share Receipt" variant="outline" onPress={shareReceipt} style={{ flex: 1 }} />
                <Button label="View Analytics" variant="gold" onPress={() => router.push("/ride-sharing/earnings")} style={{ flex: 1 }} />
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
  card: { backgroundColor: "#FFFFFF", borderRadius: 20, borderWidth: 1, borderColor: "#DCE7F5", padding: 14, gap: 11, elevation: 3 },
  idRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  idPill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#E8F8F0", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  idVal: { fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy },
  routeBox: { backgroundColor: "#F6F9FE", borderRadius: 13, padding: 11, gap: 4 },
  routeTxt: { fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy },
  metaTxt: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.textMuted },
  vehicleRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  carImg: { width: 56, height: 32 },
  secTitle: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.deepNavy, marginTop: 2 },
  sumRow: { flexDirection: "row", gap: 7 },
  sumBox: { flex: 1, borderRadius: 13, paddingVertical: 11, alignItems: "center", gap: 2 },
  sumVal: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  sumLbl: { fontFamily: fonts.semibold, fontSize: 10, color: colors.textMuted },
  progHead: { flexDirection: "row", justifyContent: "space-between" },
  progPct: { fontFamily: fonts.bold, fontSize: 12, color: "#0D7A48" },
  progTrack: { height: 9, borderRadius: 999, backgroundColor: "#E2EAF5", overflow: "hidden" },
  progFill: { height: "100%", borderRadius: 999, backgroundColor: colors.success },
  payRow: { flexDirection: "row", alignItems: "center", gap: 9, backgroundColor: "#F6F9FE", borderRadius: 12, padding: 9 },
  pName: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy },
  pAmt: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  pStatus: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  pPaid: { backgroundColor: "#E8F8F0" },
  pPending: { backgroundColor: "#FFF4DB" },
  pStatusTxt: { fontFamily: fonts.bold, fontSize: 10 },
  breakBox: { backgroundColor: "#F6F9FE", borderRadius: 13, padding: 11, gap: 7 },
  breakRow: { flexDirection: "row", justifyContent: "space-between" },
  breakVal: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy },
  netRow: { flexDirection: "row", justifyContent: "space-between", backgroundColor: "#E8F8F0", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  netLbl: { fontFamily: fonts.bold, fontSize: 13, color: "#0D7A48" },
  netVal: { fontFamily: fonts.heading, fontSize: 18, color: "#0D7A48" },
  btnRow: { flexDirection: "row", gap: 8, marginTop: 2 },
});
