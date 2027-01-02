import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import {
  RideShareAuthGate,
  RideShareEmptyState,
  RideShareErrorBanner,
  RideShareHeroHeader,
} from "../../components/RideSharing";
import { useAuth } from "../../lib/auth";
import { useLightStatusBar } from "../../lib/statusBar";
import { describeRideShareError, formatRelativeTime } from "../../lib/rideSharing";
import {
  listRideNotifications,
  markAllRideNotificationsRead,
  markRideNotificationRead,
  type RideSharingNotification,
} from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

type Cat = "all" | "requests" | "trips" | "payments" | "updates";

function categoryOf(type: string): Exclude<Cat, "all"> {
  const t = type.toLowerCase();
  if (t.includes("request")) return "requests";
  if (t.includes("pay") || t.includes("payout") || t.includes("earn")) return "payments";
  if (t.includes("trip") || t.includes("completed") || t.includes("cancel")) return "trips";
  return "updates";
}

function ctaFor(type: string): string {
  const c = categoryOf(type);
  if (c === "requests") return "View Request";
  if (c === "payments") return "View Payment";
  if (type.toLowerCase().includes("review")) return "View Review";
  return "View Trip";
}

export default function RideNotificationsScreen() {
  useLightStatusBar();
  const { user } = useAuth();
  const [cat, setCat] = useState<Cat>("all");
  const [items, setItems] = useState<RideSharingNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (!user) { setLoading(false); return; }
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const res = await listRideNotifications();
      setItems(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch (e) {
      setItems([]);
      setError(describeRideShareError(e).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useFocusEffect(useCallback(() => {
    void load();
  }, [load]));

  const onTap = (n: RideSharingNotification) => {
    if (!n.is_read) {
      markRideNotificationRead(n.id).catch(() => {});
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
      setUnreadCount((c) => Math.max(0, c - 1));
    }
    const c = categoryOf(n.type);
    if (c === "requests") {
      router.push(n.trip_id ? { pathname: "/ride-sharing/requests", params: { tripId: n.trip_id } } : "/ride-sharing/requests");
    } else if (c === "payments") {
      router.push(n.trip_id ? { pathname: "/ride-sharing/trip-earnings", params: { tripId: n.trip_id } } : "/ride-sharing/earnings");
    } else if (n.type.toLowerCase().includes("review")) {
      router.push("/ride-sharing/reviews");
    } else if (n.trip_id) {
      router.push(`/ride-sharing/${encodeURIComponent(n.trip_id)}`);
    } else {
      router.push("/ride-sharing/my-trips");
    }
  };

  const markAll = async () => {
    try {
      await markAllRideNotificationsRead();
      setItems((prev) => prev.map((x) => ({ ...x, is_read: true })));
      setUnreadCount(0);
    } catch (e) {
      setError(describeRideShareError(e).message);
    }
  };

  if (!user) {
    return (
      <View style={s.root}>
        <RideShareHeroHeader title="Notifications" subtitle="Stay updated with trips, requests, payments and more." icon="notifications" />
        <View style={{ padding: 16 }}>
          <RideShareAuthGate title="Sign in to View Notifications" />
        </View>
      </View>
    );
  }

  const count = (k: Cat) => (k === "all" ? items.length : items.filter((i) => categoryOf(i.type) === k).length);
  const filtered = cat === "all" ? items : items.filter((i) => categoryOf(i.type) === cat);

  return (
    <View style={s.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 38 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} colors={[colors.royalBlue]} />}
      >
        <RideShareHeroHeader
          title="Notifications"
          subtitle="Stay updated with your trips, requests, payments and more."
          icon="notifications"
          unreadCount={unreadCount}
          bottomExtra={40}
        />

        <View style={s.body}>
          {/* 5 Category Tabs (matches Screenshot 9!) */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tabsRow}>
            {([
              { id: "all", label: `All (${count("all")})` },
              { id: "requests", label: `Requests (${count("requests")})` },
              { id: "trips", label: `Trips (${count("trips")})` },
              { id: "payments", label: `Payments (${count("payments")})` },
              { id: "updates", label: `Updates (${count("updates")})` },
            ] as const).map((t) => (
              <Pressable key={t.id} onPress={() => setCat(t.id)} style={[s.tabPill, cat === t.id && s.tabPillOn]}>
                <Text style={[s.tabTxt, cat === t.id && s.tabTxtOn]}>{t.label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {error ? <RideShareErrorBanner message={error} onRetry={() => void load()} /> : null}

          {loading ? (
            <ActivityIndicator color={colors.royalBlue} style={{ marginTop: 32 }} />
          ) : filtered.length === 0 && !error ? (
            <RideShareEmptyState
              icon="notifications-off-outline"
              title="No notifications here"
              message="Updates on requests, bookings, payments and reviews will appear here."
            />
          ) : (
            <View style={{ gap: 9 }}>
              {filtered.map((n) => {
                const c = categoryOf(n.type);
                const iconBg = c === "payments" ? "#E8F8F0" : c === "requests" ? "#EFF6FF" : c === "trips" ? "#F3EEFF" : "#FFF8E6";
                const iconCol = c === "payments" ? "#059669" : c === "requests" ? colors.royalBlue : c === "trips" ? "#6D28D9" : "#D97706";
                return (
                  <Pressable key={n.id} onPress={() => onTap(n)} style={[s.item, !n.is_read && s.itemUnread]}>
                    <View style={[s.iconBox, { backgroundColor: iconBg }]}>
                      {!n.is_read ? <View style={s.redDot} /> : null}
                      <Ionicons
                        name={c === "payments" ? "wallet-outline" : c === "requests" ? "people-outline" : c === "trips" ? "car-outline" : "notifications-outline"}
                        size={20}
                        color={iconCol}
                      />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <View style={s.titleRow}>
                        <Text style={s.title} numberOfLines={1}>{n.title}</Text>
                        <Text style={s.time}>{formatRelativeTime(n.created_at)}</Text>
                      </View>
                      <Text style={s.msg} numberOfLines={2}>{n.message}</Text>
                      <View style={s.ctaRow}>
                        <View style={s.ctaPill}>
                          <Text style={s.ctaTxt}>{ctaFor(n.type)} ›</Text>
                        </View>
                      </View>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Bottom Bar (matches Screenshot 9!) */}
          <View style={s.bottomBar}>
            <Pressable onPress={() => router.push("/profile")} style={s.settingsBtn}>
              <Ionicons name="settings-outline" size={16} color={colors.royalBlue} />
              <Text style={s.settingsTxt}>Settings</Text>
            </Pressable>
            <Pressable disabled={unreadCount === 0} onPress={() => void markAll()} style={[s.markBtn, unreadCount === 0 && { opacity: 0.55 }]}>
              <Ionicons name="checkmark" size={16} color={colors.deepNavy} />
              <Text style={s.markTxt}>Mark All as Read</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  body: { paddingHorizontal: 14, marginTop: -24, gap: 11 },
  tabsRow: { gap: 7, paddingVertical: 2 },
  tabPill: { height: 34, borderRadius: 17, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#DCE7F5", paddingHorizontal: 12, justifyContent: "center" },
  tabPillOn: { backgroundColor: colors.gold, borderColor: "#F2B100" },
  tabTxt: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.deepNavy },
  tabTxtOn: { fontFamily: fonts.bold, color: colors.deepNavy },

  item: { flexDirection: "row", gap: 10, backgroundColor: "#FFFFFF", borderRadius: 16, borderWidth: 1, borderColor: "#E2EAF5", padding: 12 },
  itemUnread: { backgroundColor: "#FFFBF0", borderColor: "#FCE5AE" },
  iconBox: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  redDot: { position: "absolute", top: -2, left: -2, width: 9, height: 9, borderRadius: 5, backgroundColor: "#EF4444", borderWidth: 1.5, borderColor: "#FFFFFF" },
  titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  time: { fontFamily: fonts.semibold, fontSize: 10, color: colors.textMuted },
  msg: { fontFamily: fonts.body, fontSize: 12, lineHeight: 16.5, color: "#475569" },
  ctaRow: { flexDirection: "row", justifyContent: "flex-end", marginTop: 2 },
  ctaPill: { backgroundColor: "#FFF4DB", borderWidth: 1, borderColor: "#FCE5AE", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3.5 },
  ctaTxt: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.deepNavy },

  bottomBar: { flexDirection: "row", gap: 9, marginTop: 4 },
  settingsBtn: { flex: 1, height: 42, borderRadius: 21, borderWidth: 1, borderColor: "#C7DAFF", backgroundColor: "#FFFFFF", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  settingsTxt: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.royalBlue },
  markBtn: { flex: 1.15, height: 42, borderRadius: 21, backgroundColor: colors.gold, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 },
  markTxt: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.deepNavy },
});
