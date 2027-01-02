import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import Svg, { Rect, Text as SvgText } from "react-native-svg";
import { Button } from "../../components/Button";
import {
  RideShareAuthGate,
  RideShareEmptyState,
  RideShareErrorBanner,
  RideShareHeroHeader,
} from "../../components/RideSharing";
import { formatCurrency } from "../../lib/booking";
import { useAuth } from "../../lib/auth";
import { useLightStatusBar } from "../../lib/statusBar";
import { describeRideShareError, formatShortDate } from "../../lib/rideSharing";
import { getCreatorEarnings, type CreatorEarningsAnalytics } from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

const PERIODS = ["daily", "weekly", "monthly", "custom"] as const;

export default function EarningsAnalyticsScreen() {
  useLightStatusBar();
  const { user } = useAuth();
  const [period, setPeriod] = useState<(typeof PERIODS)[number]>("monthly");
  const [data, setData] = useState<CreatorEarningsAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (!user) { setLoading(false); return; }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      setData(await getCreatorEarnings(period));
    } catch (e) {
      setData(null);
      setError(describeRideShareError(e).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, period]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const shareReport = () => {
    if (!data) return;
    Share.share({
      message: [
        `BSH Taxi — Earnings Report (${period.toUpperCase()})`,
        `Total Trips: ${data.total_trips}`,
        `Total Passengers: ${data.total_passengers}`,
        `Total Earnings: ${formatCurrency(data.total_earnings)}`,
        `Platform Fee: -${formatCurrency(data.platform_fee)}`,
        `Net Earnings: ${formatCurrency(data.net_earnings)}`,
      ].join("\n"),
    }).catch(() => {});
  };

  if (!user) {
    return (
      <View style={s.root}>
        <RideShareHeroHeader title="Earnings" goldWord="Analytics" subtitle="Track your revenue, trips and performance." icon="bar-chart" />
        <View style={{ padding: 16 }}>
          <RideShareAuthGate title="Sign in to View Earnings" />
        </View>
      </View>
    );
  }

  const trend = data?.trend ?? [];
  const maxVal = Math.max(1, ...trend.map((t) => t.earnings));

  return (
    <View style={s.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 38 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} colors={[colors.royalBlue]} />}
      >
        <RideShareHeroHeader
          title="Earnings"
          goldWord="Analytics"
          subtitle="Track your revenue, trips and performance over time."
          icon="bar-chart"
          bottomExtra={40}
        />

        <View style={s.body}>
          {/* Period Switcher (matches Screenshot 7!) */}
          <View style={s.periodBar}>
            {PERIODS.map((p) => (
              <Pressable key={p} onPress={() => setPeriod(p)} style={[s.periodBtn, period === p && s.periodBtnOn]}>
                <Text style={[s.periodTxt, period === p && s.periodTxtOn]}>
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </Text>
              </Pressable>
            ))}
          </View>

          {error ? <RideShareErrorBanner message={error} onRetry={() => void load()} /> : null}

          {loading ? (
            <ActivityIndicator color={colors.royalBlue} style={{ marginTop: 32 }} />
          ) : data ? (
            <>
              <View style={s.kpiGrid}>
                <View style={[s.kpiBox, { backgroundColor: "#EFF6FF" }]}>
                  <Ionicons name="car-outline" size={18} color={colors.royalBlue} />
                  <Text style={s.kpiVal}>{data.total_trips}</Text>
                  <Text style={s.kpiLbl}>Total Trips</Text>
                </View>
                <View style={[s.kpiBox, { backgroundColor: "#E8F8F0" }]}>
                  <Ionicons name="people-outline" size={18} color="#059669" />
                  <Text style={s.kpiVal}>{data.total_passengers}</Text>
                  <Text style={s.kpiLbl}>Passengers</Text>
                </View>
                <View style={[s.kpiBox, { backgroundColor: "#FFF8E6" }]}>
                  <Ionicons name="cash-outline" size={18} color="#D97706" />
                  <Text style={s.kpiVal}>{formatCurrency(data.total_earnings)}</Text>
                  <Text style={s.kpiLbl}>Total Earned</Text>
                </View>
                <View style={[s.kpiBox, { backgroundColor: "#F3EEFF" }]}>
                  <Ionicons name="wallet-outline" size={18} color="#6D28D9" />
                  <Text style={s.kpiVal}>{formatCurrency(data.net_earnings)}</Text>
                  <Text style={s.kpiLbl}>Net Earnings</Text>
                </View>
              </View>

              {/* Earnings Trend Chart */}
              <View style={s.card}>
                <Text style={s.cardTitle}>Earnings Trend</Text>
                {trend.length === 0 ? (
                  <RideShareEmptyState icon="bar-chart-outline" title="No trend data yet" message="Completed shared trips will populate your earnings chart." />
                ) : (
                  <Svg width="100%" height={155} viewBox="0 0 320 155">
                    {trend.slice(-6).map((pt, i, arr) => {
                      const barW = 34;
                      const gap = (320 - arr.length * barW) / (arr.length + 1);
                      const x = gap + i * (barW + gap);
                      const h = Math.max(8, Math.round((pt.earnings / maxVal) * 105));
                      const y = 128 - h;
                      return (
                        <ReactFragmentLike key={pt.label} x={x} y={y} w={barW} h={h} label={pt.label} val={pt.earnings} last={i === arr.length - 1} />
                      );
                    })}
                  </Svg>
                )}
              </View>

              {/* Payout History */}
              <View style={s.card}>
                <Text style={s.cardTitle}>Payout History</Text>
                {data.payouts.length === 0 ? (
                  <Text style={s.emptyTxt}>No payouts recorded yet.</Text>
                ) : (
                  data.payouts.map((pay) => (
                    <View key={pay.id} style={s.payoutRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={s.payAmt}>{formatCurrency(pay.amount)}</Text>
                        <Text style={s.payDate}>{formatShortDate(pay.paid_at)} · Ref {pay.reference}</Text>
                      </View>
                      <View style={[s.payPill, pay.status === "paid" ? s.paidBg : s.pendBg]}>
                        <Text style={[s.payPillTxt, { color: pay.status === "paid" ? "#0D7A48" : "#9A6200" }]}>
                          {pay.status.toUpperCase()}
                        </Text>
                      </View>
                    </View>
                  ))
                )}
              </View>

              <Button label="Share Earnings Report" variant="gold" onPress={shareReport} />
            </>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

function ReactFragmentLike({ x, y, w, h, label, val, last }: { x: number; y: number; w: number; h: number; label: string; val: number; last: boolean }) {
  return (
    <>
      <Rect x={x} y={y} width={w} height={h} rx={6} fill={last ? colors.royalBlue : "#60A5FA"} />
      <SvgText x={x + w / 2} y={y - 5} textAnchor="middle" fontSize={9.5} fontWeight="bold" fill={colors.deepNavy}>
        {val >= 1000 ? `₹${(val / 1000).toFixed(1)}k` : `₹${Math.round(val)}`}
      </SvgText>
      <SvgText x={x + w / 2} y={146} textAnchor="middle" fontSize={9.5} fill="#64748B">
        {label}
      </SvgText>
    </>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  body: { paddingHorizontal: 14, marginTop: -24, gap: 11 },
  periodBar: { flexDirection: "row", backgroundColor: "#FFFFFF", borderRadius: 999, borderWidth: 1, borderColor: "#DCE7F5", padding: 4, elevation: 2 },
  periodBtn: { flex: 1, height: 34, borderRadius: 999, alignItems: "center", justifyContent: "center" },
  periodBtnOn: { backgroundColor: colors.gold },
  periodTxt: { fontFamily: fonts.semibold, fontSize: 12, color: colors.textMuted },
  periodTxtOn: { fontFamily: fonts.bold, color: colors.deepNavy },

  kpiGrid: { flexDirection: "row", gap: 6 },
  kpiBox: { flex: 1, borderRadius: 14, paddingVertical: 11, paddingHorizontal: 3, alignItems: "center", gap: 2 },
  kpiVal: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  kpiLbl: { fontFamily: fonts.semibold, fontSize: 9.5, color: colors.textMuted },

  card: { backgroundColor: "#FFFFFF", borderRadius: 18, borderWidth: 1, borderColor: "#DCE7F5", padding: 14, gap: 10 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  emptyTxt: { fontFamily: fonts.body, fontSize: 12.5, color: colors.textMuted, textAlign: "center", paddingVertical: 12 },

  payoutRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#F6F9FE", borderRadius: 12, padding: 11 },
  payAmt: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  payDate: { fontFamily: fonts.body, fontSize: 11, color: colors.textMuted, marginTop: 1 },
  payPill: { borderRadius: 999, paddingHorizontal: 9, paddingVertical: 3.5 },
  paidBg: { backgroundColor: "#E8F8F0" },
  pendBg: { backgroundColor: "#FFF4DB" },
  payPillTxt: { fontFamily: fonts.bold, fontSize: 10 },
});
