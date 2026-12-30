import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { Screen } from "../../components/Screen";
import { GlassCard } from "../../components/GlassCard";
import { Button } from "../../components/Button";
import { FadeInView, ScalePressable } from "../../components/Motion";
import { cacheBookings, filterVisibleBookings, hideBookingKeys, listEnquiries, removeEnquiry, type SavedEnquiry } from "../../lib/storage";
import { ApiError, deleteMyBooking, listMyBookings } from "../../lib/api";
import { PAYMENT_LABEL, statusLabel, toSaved } from "../../lib/bookings";
import { formatCurrency } from "../../lib/booking";
import { useT } from "../../lib/i18n";
import { useAuth } from "../../lib/auth";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

export default function Bookings() {
  const { t } = useT();
  const [items, setItems] = useState<SavedEnquiry[]>([]);
  const [synced, setSynced] = useState(false);
  const [offline, setOffline] = useState(false);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const { user } = useAuth();

  // Signed in: the real list comes from the server (status, driver, payments update live).
  // The saved copy is shown first so the screen is never empty while loading or offline.
  const load = useCallback(async () => {
    setItems(await filterVisibleBookings(await listEnquiries()));
    if (!user) { setSynced(false); setOffline(false); return; }
    try {
      const fresh = await filterVisibleBookings((await listMyBookings()).map(toSaved));
      await cacheBookings(fresh);
      setItems(fresh); setSynced(true); setOffline(false);
    } catch {
      setSynced(false); setOffline(true);
    }
  }, [user]);

  const remove = async (e: SavedEnquiry, key: string) => {
    setDeletingKey(key);
    try {
      let localOnly = false;
      if (user && e.id) {
        try {
          await deleteMyBooking(e.id);
        } catch (err) {
          // If the backend doesn't expose DELETE /api/enquiries/my/:id yet, remove & hide it on this device.
          if (err instanceof ApiError && (err.status === 404 || err.status === 405 || err.status === 501)) {
            localOnly = true;
            await hideBookingKeys([e.id, e.number]);
          } else {
            Alert.alert("Could not delete", err instanceof ApiError ? err.message : "Please try again.");
            return;
          }
        }
      }
      await removeEnquiry(e.number, e.id);
      setItems((prev) => prev.filter((item) => (e.id ? item.id !== e.id : item.number !== e.number)));
      if (localOnly) {
        Alert.alert("Removed from app", "This booking was removed from your device.");
      }
    } finally {
      setDeletingKey(null);
    }
  };

  const confirmDelete = (e: SavedEnquiry, key: string) => {
    const label = e.title || "this booking";
    const num = e.number && !e.number.startsWith("local-") ? ` (No. ${e.number})` : "";
    Alert.alert(
      "Delete booking?",
      `Are you sure you want to delete ${label}${num}? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Delete", style: "destructive", onPress: () => { void remove(e, key); } },
      ],
    );
  };

  useFocusEffect(useCallback(() => {
    void load();
    const timer = setInterval(() => { void load(); }, 20_000);
    return () => clearInterval(timer);
  }, [load]));

  const open = (e: SavedEnquiry) =>
    e.id ? router.push({ pathname: "/booking-details", params: { id: e.id } }) : router.push({ pathname: "/confirmed", params: { number: e.number } });

  return (
    <Screen>
      <FadeInView duration={340} distance={10}>
        <LinearGradient colors={[colors.deepNavy, "#0B3A75"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
          <View pointerEvents="none" style={s.heroGlow} />
          <View style={s.heroTop}>
            <View style={s.eyebrowPill}>
              <Text style={s.eyebrow}>MY TRIPS</Text>
            </View>
            {user ? (
              <View style={[s.syncPill, offline && s.syncOffline]}>
                <Ionicons name={offline ? "cloud-offline-outline" : synced ? "checkmark-circle" : "phone-portrait-outline"} size={13} color={offline ? colors.gold : colors.success} />
                <Text style={[s.syncText, offline && { color: colors.gold }]}>
                  {offline ? "Offline" : synced ? t("saved_account") : t("saved_phone")}
                </Text>
              </View>
            ) : null}
          </View>
          <Text style={s.title}>{t("my_bookings")}</Text>
          <Text style={s.heroSub}>Track live trip updates, driver details, invoices and quick rebooking.</Text>
        </LinearGradient>
      </FadeInView>

      {!user ? (
        <GlassCard style={s.signInCard}>
          <View style={s.signInRow}>
            <View style={s.signInIcon}><Ionicons name="person-outline" size={20} color={colors.royalBlue} /></View>
            <Text style={[s.body, { flex: 1 }]}>{t("signin_keep")}</Text>
          </View>
          <Button label={t("sign_in")} variant="gold" onPress={() => router.push("/login")} />
        </GlassCard>
      ) : null}

      {items.length === 0 ? (
        <GlassCard style={s.emptyCard}>
          <View style={s.emptyIcon}><Ionicons name="car-sport-outline" size={28} color={colors.royalBlue} /></View>
          <Text style={s.emptyTitle}>No trips booked yet</Text>
          <Text style={[s.body, { textAlign: "center" }]}>{t("no_bookings")}</Text>
          <Button label={t("book_ride")} variant="gold" onPress={() => router.push("/book")} style={{ width: "100%" }} />
        </GlassCard>
      ) : (
        <View style={{ gap: 12 }}>
          {items.map((e, index) => {
            const rows = Array.isArray(e?.rows) ? e.rows : [];
            const route = rows
              .filter((r) => ["Pickup", "Last drop", "From", "To", "Package"].includes(r?.label))
              .map((r) => r?.value)
              .filter(Boolean)
              .join(" → ");
            const num = typeof e?.number === "string" ? e.number : String(e?.number ?? "");
            const isLocal = num.startsWith("local-");
            const dateStr = e?.createdAt
              ? new Date(e.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
              : "";
            const key = num || `booking-${index}`;
            return (
              <FadeInView key={key} delay={Math.min(index, 6) * 55} distance={14}>
                <ScalePressable onPress={() => open(e)}>
                  <GlassCard style={s.card}>
                  <View style={s.row}>
                    <View style={s.rowLeft}>
                      <View style={s.tripBadge}><Ionicons name="receipt-outline" size={18} color="#FFFFFF" /></View>
                      <View style={{ flex: 1 }}>
                        <Text style={s.kind}>{e?.title || "Booking"}</Text>
                        <Text style={s.meta}>
                          {isLocal || !num ? "" : `No. ${num} · `}
                          {dateStr}
                        </Text>
                      </View>
                    </View>
                    <View style={s.farePill}>
                      <Text style={s.fare}>{e?.fare !== null && e?.fare !== undefined ? formatCurrency(e.fare) : "On call"}</Text>
                    </View>
                  </View>

                  {route ? (
                    <View style={s.routeBox}>
                      <Ionicons name="location-outline" size={15} color={colors.royalBlue} />
                      <Text style={s.route} numberOfLines={2}>{route}</Text>
                    </View>
                  ) : null}

                  <View style={s.chips}>
                    <Text style={[s.chip, e.status === "cancelled" && s.chipBad, (e.status === "confirmed" || e.status === "completed") && s.chipGood]}>
                      {statusLabel(e.status)}
                    </Text>
                    {e.paymentStatus ? (
                      <Text style={[s.chip, e.paymentStatus === "paid" && s.chipGood]}>
                        {PAYMENT_LABEL[e.paymentStatus] ?? e.paymentStatus}
                      </Text>
                    ) : null}
                  </View>

                  <View style={s.actions}>
                    <Button label="View details" variant="glass" onPress={() => open(e)} style={{ flex: 1, minHeight: 44 }} />
                    <Button label="Book again" variant="primary" onPress={() => router.push({ pathname: "/book", params: { rebook: num } })} style={{ flex: 1, minHeight: 44 }} />
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Delete booking ${num || e?.title || ""}`.trim()}
                      disabled={deletingKey !== null}
                      onPress={() => confirmDelete(e, key)}
                      hitSlop={4}
                      style={({ pressed }) => [s.deleteBtn, deletingKey === key && { opacity: 0.7 }, pressed && { opacity: 0.75 }]}
                    >
                      {deletingKey === key ? (
                        <ActivityIndicator size="small" color={colors.danger} />
                      ) : (
                        <Ionicons name="trash-outline" size={18} color={colors.danger} />
                      )}
                    </Pressable>
                  </View>
                </GlassCard>
                </ScalePressable>
              </FadeInView>
            );
          })}
        </View>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  hero: {
    borderRadius: 22,
    padding: 18,
    marginBottom: 16,
    overflow: "hidden",
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 5,
  },
  heroGlow: { position: "absolute", width: 150, height: 150, borderRadius: 75, backgroundColor: "rgba(33,165,232,0.18)", right: -45, top: -45 },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  eyebrowPill: { backgroundColor: "rgba(255,184,0,0.16)", borderWidth: 1, borderColor: "rgba(255,184,0,0.4)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 1.4, color: colors.gold },
  syncPill: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "rgba(22,167,101,0.16)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  syncOffline: { backgroundColor: "rgba(255,184,0,0.16)" },
  syncText: { fontFamily: fonts.semibold, fontSize: 11, color: "#D1FAE5" },
  title: { marginTop: 12, fontFamily: fonts.heading, fontSize: 28, color: "#FFFFFF" },
  heroSub: { marginTop: 4, fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: "#D4E3FA" },

  signInCard: { padding: 16, gap: 12, marginBottom: 16 },
  signInRow: { flexDirection: "row", alignItems: "center", gap: 11 },
  signInIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
  emptyCard: { padding: 24, gap: 12, alignItems: "center" },
  emptyIcon: { width: 58, height: 58, borderRadius: 29, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.deepNavy },
  body: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 20, color: colors.textMuted },

  card: { padding: 15, gap: 10 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 },
  rowLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  tripBadge: { width: 36, height: 36, borderRadius: 11, backgroundColor: colors.royalBlue, alignItems: "center", justifyContent: "center" },
  kind: { fontFamily: fonts.bold, fontSize: 15.5, color: colors.deepNavy },
  meta: { marginTop: 1, fontFamily: fonts.body, fontSize: 11.5, color: colors.textMuted },
  farePill: { backgroundColor: "#EBF3FF", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 5 },
  fare: { fontFamily: fonts.bold, fontSize: 13, color: colors.royalBlue },
  routeBox: { flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: colors.homeBg, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 },
  route: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, color: colors.deepNavy },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { fontFamily: fonts.bold, fontSize: 11, color: colors.royalBlue, backgroundColor: "#EBF3FF", paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20, overflow: "hidden" },
  chipGood: { color: colors.success, backgroundColor: "#E8F8F0" },
  chipBad: { color: colors.danger, backgroundColor: "#FEF3F2" },
  actions: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  deleteBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FEF3F2",
    borderWidth: 1,
    borderColor: "#FECACA",
    alignItems: "center",
    justifyContent: "center",
  },
});
