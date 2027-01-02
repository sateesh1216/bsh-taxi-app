import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Button } from "../../components/Button";
import {
  DriverAvatar,
  RideShareAuthGate,
  RideShareEmptyState,
  RideShareErrorBanner,
  RideShareHeroHeader,
} from "../../components/RideSharing";
import { useAuth } from "../../lib/auth";
import { useLightStatusBar } from "../../lib/statusBar";
import { describeRideShareError, formatShortDate } from "../../lib/rideSharing";
import { getCreatorReviews, type ReviewsSummary } from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

type Filter = "all" | "positive" | "neutral" | "negative";

export default function CreatorReviewsScreen() {
  useLightStatusBar();
  const { user } = useAuth();
  const [filter, setFilter] = useState<Filter>("all");
  const [summary, setSummary] = useState<ReviewsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (!user) { setLoading(false); return; }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      setSummary(await getCreatorReviews());
    } catch (e) {
      setSummary(null);
      setError(describeRideShareError(e).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  if (!user) {
    return (
      <View style={s.root}>
        <RideShareHeroHeader title="Ratings &" goldWord="Reviews" subtitle="See what passengers say about your rides." icon="star" />
        <View style={{ padding: 16 }}>
          <RideShareAuthGate title="Sign in to View Reviews" />
        </View>
      </View>
    );
  }

  const total = summary?.total_reviews ?? 0;
  const reviews = (summary?.reviews ?? []).filter((r) => {
    if (filter === "positive") return r.rating >= 4;
    if (filter === "neutral") return r.rating === 3;
    if (filter === "negative") return r.rating <= 2;
    return true;
  });

  return (
    <View style={s.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 38 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} colors={[colors.royalBlue]} />}
      >
        <RideShareHeroHeader
          title="Ratings &"
          goldWord="Reviews"
          subtitle="See what passengers say about your trips and service."
          icon="star"
          bottomExtra={40}
        />

        <View style={s.body}>
          {error ? <RideShareErrorBanner message={error} onRetry={() => void load()} /> : null}

          {loading ? (
            <ActivityIndicator color={colors.royalBlue} style={{ marginTop: 32 }} />
          ) : summary ? (
            <>
              <View style={s.card}>
                <View style={s.topRow}>
                  <DriverAvatar name={user.name || user.email} size={48} verified />
                  <View style={{ flex: 1 }}>
                    <Text style={s.name}>{user.name || "Ride Creator"}</Text>
                    <Text style={s.sub}>Ride Creator</Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <View style={s.ratingInline}>
                      <Ionicons name="star" size={20} color={colors.gold} />
                      <Text style={s.avgVal}>{summary.average_rating.toFixed(1)}</Text>
                      <Text style={s.avgDen}>/ 5</Text>
                    </View>
                    <Text style={s.sub}>({total} reviews)</Text>
                  </View>
                </View>

                <View style={s.kpiRow}>
                  <View style={[s.kpiBox, { backgroundColor: "#EFF6FF" }]}><Text style={s.kpiVal}>{total}</Text><Text style={s.kpiLbl}>Total</Text></View>
                  <View style={[s.kpiBox, { backgroundColor: "#E8F8F0" }]}><Text style={s.kpiVal}>{summary.positive_count}</Text><Text style={s.kpiLbl}>Positive</Text></View>
                  <View style={[s.kpiBox, { backgroundColor: "#FFF8E6" }]}><Text style={s.kpiVal}>{summary.neutral_count}</Text><Text style={s.kpiLbl}>Neutral</Text></View>
                  <View style={[s.kpiBox, { backgroundColor: "#FEF3F2" }]}><Text style={s.kpiVal}>{summary.negative_count}</Text><Text style={s.kpiLbl}>Negative</Text></View>
                </View>

                <Text style={s.secTitle}>Rating Breakdown</Text>
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = summary.breakdown[star] ?? 0;
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  return (
                    <View key={star} style={s.barRow}>
                      <Text style={s.starLbl}>{star} ★</Text>
                      <View style={s.barTrack}><View style={[s.barFill, { width: `${pct}%` }]} /></View>
                      <Text style={s.pctTxt}>{count} ({pct}%)</Text>
                    </View>
                  );
                })}
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterRow}>
                {([
                  { id: "all", label: `All (${total})` },
                  { id: "positive", label: `Positive (${summary.positive_count})` },
                  { id: "neutral", label: `Neutral (${summary.neutral_count})` },
                  { id: "negative", label: `Negative (${summary.negative_count})` },
                ] as const).map((f) => (
                  <Pressable key={f.id} onPress={() => setFilter(f.id)} style={[s.fPill, filter === f.id && s.fPillOn]}>
                    <Text style={[s.fTxt, filter === f.id && s.fTxtOn]}>{f.label}</Text>
                  </Pressable>
                ))}
              </ScrollView>

              {reviews.length === 0 ? (
                <RideShareEmptyState icon="chatbubble-ellipses-outline" title="No reviews yet" message="Passenger feedback from completed shared trips will appear here." />
              ) : (
                <View style={{ gap: 10 }}>
                  {reviews.map((r) => (
                    <View key={r.id} style={s.reviewCard}>
                      <View style={s.rHead}>
                        <DriverAvatar name={r.reviewer_name} photo={r.reviewer_photo} size={38} />
                        <View style={{ flex: 1 }}>
                          <Text style={s.rName}>{r.reviewer_name}</Text>
                          <Text style={s.sub}>
                            {r.route_label ? `${r.route_label} · ` : ""}{formatShortDate(r.travel_date || r.created_at)}
                          </Text>
                        </View>
                        <View style={s.rBadge}>
                          <Text style={s.rBadgeTxt}>{r.rating.toFixed(1)} ★</Text>
                        </View>
                      </View>
                      {r.feedback ? <Text style={s.rBody}>{r.feedback}</Text> : null}
                    </View>
                  ))}
                </View>
              )}

              <Button
                label="Share My Rating"
                variant="gold"
                onPress={() => Share.share({ message: `I'm rated ${summary.average_rating.toFixed(1)}/5 across ${total} shared rides on BSH Taxi Services!` })}
              />
            </>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  body: { paddingHorizontal: 14, marginTop: -24, gap: 11 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, borderWidth: 1, borderColor: "#DCE7F5", padding: 14, gap: 10 },
  topRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { fontFamily: fonts.bold, fontSize: 16, color: colors.deepNavy },
  sub: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textMuted },
  ratingInline: { flexDirection: "row", alignItems: "baseline", gap: 3 },
  avgVal: { fontFamily: fonts.heading, fontSize: 22, color: colors.deepNavy },
  avgDen: { fontFamily: fonts.semibold, fontSize: 12, color: colors.textMuted },
  kpiRow: { flexDirection: "row", gap: 6 },
  kpiBox: { flex: 1, borderRadius: 12, paddingVertical: 9, alignItems: "center" },
  kpiVal: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  kpiLbl: { fontFamily: fonts.semibold, fontSize: 10, color: colors.textMuted },
  secTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy, marginTop: 2 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  starLbl: { width: 32, fontFamily: fonts.bold, fontSize: 12, color: colors.deepNavy },
  barTrack: { flex: 1, height: 8, borderRadius: 999, backgroundColor: "#EEF2F7", overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 999, backgroundColor: colors.gold },
  pctTxt: { width: 64, textAlign: "right", fontFamily: fonts.semibold, fontSize: 11, color: colors.textMuted },

  filterRow: { gap: 7 },
  fPill: { height: 34, borderRadius: 17, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#DCE7F5", paddingHorizontal: 13, justifyContent: "center" },
  fPillOn: { backgroundColor: colors.gold, borderColor: "#F2B100" },
  fTxt: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.deepNavy },
  fTxtOn: { fontFamily: fonts.bold, color: colors.deepNavy },

  reviewCard: { backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: "#DCE7F5", padding: 12, gap: 7 },
  rHead: { flexDirection: "row", alignItems: "center", gap: 9 },
  rName: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  rBadge: { backgroundColor: "#E8F8F0", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  rBadgeTxt: { fontFamily: fonts.bold, fontSize: 11.5, color: "#0D7A48" },
  rBody: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: "#334155" },
});
