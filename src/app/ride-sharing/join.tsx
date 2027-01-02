import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import DateTimePicker from "@react-native-community/datetimepicker";
import Ionicons from "@expo/vector-icons/Ionicons";
import { KeyboardSafeScrollView } from "../../components/KeyboardSafeView";
import { Button } from "../../components/Button";
import { TaxiRouteMotion } from "../../components/Motion";
import {
  RideShareEmptyState,
  RideShareErrorBanner,
  RideShareHeroHeader,
  SharedTripCard,
} from "../../components/RideSharing";
import { toISODate } from "../../lib/booking";
import { useLightStatusBar } from "../../lib/statusBar";
import { describeRideShareError, formatShortDate } from "../../lib/rideSharing";
import { searchSharedTrips, type SharedTrip } from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

type SortKey = "fare_asc" | "time_asc" | "seats_desc" | "rating_desc";

const SORT_OPTIONS: { id: SortKey; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: "time_asc", label: "Earliest Departure", icon: "time-outline" },
  { id: "fare_asc", label: "Lowest Fare First", icon: "cash-outline" },
  { id: "seats_desc", label: "Most Seats Available", icon: "people-outline" },
  { id: "rating_desc", label: "Highest Rated Driver", icon: "star-outline" },
];

export default function JoinTripScreen() {
  useLightStatusBar();
  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [useDateFilter, setUseDateFilter] = useState(false);
  const [travelDate, setTravelDate] = useState<Date>(() => new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [passengers, setPassengers] = useState(1);
  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("time_asc");
  const [sortOpen, setSortOpen] = useState(false);
  const [trips, setTrips] = useState<SharedTrip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = useCallback(async (isRefresh = false, sortOverride?: SortKey) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const minN = Number(minBudget.replace(/[^\d.]/g, ""));
      const maxN = Number(maxBudget.replace(/[^\d.]/g, ""));
      const list = await searchSharedTrips({
        pickup: pickup.trim() || undefined,
        destination: destination.trim() || undefined,
        date: useDateFilter ? toISODate(travelDate) : undefined,
        passengers: passengers > 0 ? passengers : undefined,
        minBudget: Number.isFinite(minN) && minN > 0 ? minN : undefined,
        maxBudget: Number.isFinite(maxN) && maxN > 0 ? maxN : undefined,
        sort: sortOverride ?? sortBy,
        limit: 40,
      });
      setTrips(list);
    } catch (e) {
      setTrips([]);
      setError(describeRideShareError(e).message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [pickup, destination, useDateFilter, travelDate, passengers, minBudget, maxBudget, sortBy]);

  useFocusEffect(useCallback(() => {
    void runSearch();
  }, [runSearch]));

  const resetAll = () => {
    setPickup("");
    setDestination("");
    setUseDateFilter(false);
    setPassengers(1);
    setMinBudget("");
    setMaxBudget("");
    setSortBy("time_asc");
    void searchSharedTrips({ sort: "time_asc", limit: 40 })
      .then((list) => { setTrips(list); setError(null); })
      .catch((e) => setError(describeRideShareError(e).message));
  };

  return (
    <View style={s.root}>
      <KeyboardSafeScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 34 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void runSearch(true)} colors={[colors.royalBlue]} />
        }
      >
        <RideShareHeroHeader
          title="Join a"
          goldWord="Trip"
          subtitle="Find shared rides, travel together and save on your journey."
          icon="people"
          bottomExtra={42}
        />

        {/* Floating Search Card (matches Screenshots 1 & 9 with crisp alignment) */}
        <View style={s.filterCard}>
          <TaxiRouteMotion />

          {/* Pickup / Swap / Destination Row */}
          <View style={s.routeRow}>
            <View style={s.inputBox}>
              <Ionicons name="location" size={16} color={colors.royalBlue} />
              <View style={s.inputTextWrap}>
                <Text style={s.inputLbl}>Pickup</Text>
                <TextInput
                  value={pickup}
                  onChangeText={setPickup}
                  placeholder="Your location"
                  placeholderTextColor="#64748B"
                  style={s.inputVal}
                  returnKeyType="next"
                />
              </View>
            </View>

            <Pressable
              accessibilityLabel="Swap pickup and destination"
              onPress={() => { setPickup(destination); setDestination(pickup); }}
              style={s.swapBtn}
            >
              <Ionicons name="swap-horizontal" size={17} color={colors.royalBlue} />
            </Pressable>

            <View style={s.inputBox}>
              <Ionicons name="location" size={16} color={colors.gold} />
              <View style={s.inputTextWrap}>
                <Text style={s.inputLbl}>Destination</Text>
                <TextInput
                  value={destination}
                  onChangeText={setDestination}
                  placeholder="Where to?"
                  placeholderTextColor="#64748B"
                  style={s.inputVal}
                  returnKeyType="search"
                  onSubmitEditing={() => void runSearch()}
                />
              </View>
            </View>
          </View>

          {/* Travel Date + Seats Row */}
          <View style={s.twoCol}>
            <Pressable
              onPress={() => {
                setUseDateFilter(true);
                setShowDatePicker(true);
              }}
              style={[s.selectBox, useDateFilter && s.selectBoxActive]}
            >
              <Ionicons name="calendar-outline" size={17} color={colors.royalBlue} />
              <View style={s.inputTextWrap}>
                <Text style={s.inputLbl}>Travel Date</Text>
                <Text style={s.selectVal} numberOfLines={1}>
                  {useDateFilter ? formatShortDate(toISODate(travelDate)) : "Any date"}
                </Text>
              </View>
              {useDateFilter ? (
                <Pressable onPress={(e) => { e.stopPropagation?.(); setUseDateFilter(false); }} hitSlop={8}>
                  <Ionicons name="close-circle" size={15} color="#94A3B8" />
                </Pressable>
              ) : (
                <Ionicons name="chevron-down" size={15} color={colors.textMuted} />
              )}
            </Pressable>

            <View style={s.selectBox}>
              <Ionicons name="person-outline" size={17} color={colors.royalBlue} />
              <View style={s.inputTextWrap}>
                <Text style={s.inputLbl}>Available Seats</Text>
                <Text style={s.selectVal}>{passengers} Seat{passengers === 1 ? "" : "s"}</Text>
              </View>
              <View style={s.miniStepper}>
                <Pressable onPress={() => setPassengers((p) => Math.max(1, p - 1))} style={s.miniBtn}>
                  <Ionicons name="remove" size={13} color={colors.deepNavy} />
                </Pressable>
                <Pressable onPress={() => setPassengers((p) => Math.min(10, p + 1))} style={s.miniBtn}>
                  <Ionicons name="add" size={13} color={colors.deepNavy} />
                </Pressable>
              </View>
            </View>
          </View>

          {showDatePicker && Platform.OS === "ios" ? (
            <View style={s.iosDateWrap}>
              <DateTimePicker
                value={travelDate}
                mode="date"
                display="compact"
                themeVariant="light"
                minimumDate={new Date()}
                onChange={(_, d) => {
                  if (d) setTravelDate(d);
                  setShowDatePicker(false);
                }}
              />
            </View>
          ) : null}
          {showDatePicker && Platform.OS !== "ios" ? (
            <DateTimePicker
              value={travelDate}
              mode="date"
              minimumDate={new Date()}
              onChange={(e, d) => {
                setShowDatePicker(false);
                if (e.type === "set" && d) setTravelDate(d);
              }}
            />
          ) : null}

          {/* Budget per Person (Min - Max) */}
          <View style={s.budgetRow}>
            <View style={s.budgetLabelWrap}>
              <Ionicons name="wallet-outline" size={16} color={colors.royalBlue} />
              <Text style={s.budgetLabel}>Budget / Person (₹)</Text>
            </View>
            <View style={s.budgetInputs}>
              <TextInput
                value={minBudget}
                onChangeText={(v) => setMinBudget(v.replace(/[^\d]/g, ""))}
                placeholder="Min"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                style={s.budgetInput}
              />
              <Text style={s.budgetDash}>—</Text>
              <TextInput
                value={maxBudget}
                onChangeText={(v) => setMaxBudget(v.replace(/[^\d]/g, ""))}
                placeholder="Max"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                style={s.budgetInput}
              />
            </View>
          </View>

          <Button
            label={loading ? "Searching Shared Rides..." : "Search Shared Rides"}
            variant="gold"
            onPress={() => void runSearch()}
            disabled={loading}
          />
        </View>

        {/* Results Section */}
        <View style={s.resultsWrap}>
          <View style={s.resultsHead}>
            <View style={s.resultsTitleRow}>
              <Ionicons name="car-sport" size={18} color={colors.royalBlue} />
              <Text style={s.resultsTitle}>Available Shared Rides</Text>
              <View style={s.countBadge}>
                <Text style={s.countBadgeText}>{trips.length}</Text>
              </View>
            </View>

            <Pressable onPress={() => setSortOpen(true)} style={s.sortBtn}>
              <Ionicons name="options-outline" size={15} color={colors.royalBlue} />
              <Text style={s.sortBtnText}>Sort & Filter</Text>
            </Pressable>
          </View>

          {error ? <RideShareErrorBanner message={error} onRetry={() => void runSearch()} /> : null}

          {loading ? (
            <ActivityIndicator color={colors.royalBlue} style={{ paddingVertical: 34 }} />
          ) : trips.length === 0 && !error ? (
            <RideShareEmptyState
              icon="car-outline"
              title="No matching shared rides"
              message="Try clearing filters, picking another date, or create your own shared trip so others can join."
              actionLabel="Create a Trip"
              onAction={() => router.push("/ride-sharing/create")}
            />
          ) : (
            <View style={{ gap: 11 }}>
              {trips.map((trip) => (
                <SharedTripCard
                  key={trip.id}
                  trip={trip}
                  onPress={() => router.push(`/ride-sharing/${encodeURIComponent(trip.id)}`)}
                  onAction={() =>
                    trip.is_owner
                      ? router.push({ pathname: "/ride-sharing/requests", params: { tripId: trip.id } })
                      : router.push(`/ride-sharing/${encodeURIComponent(trip.id)}`)
                  }
                />
              ))}
            </View>
          )}
        </View>
      </KeyboardSafeScrollView>

      {/* Sort & Reset Modal */}
      <Modal visible={sortOpen} transparent animationType="fade" onRequestClose={() => setSortOpen(false)}>
        <Pressable style={s.modalBackdrop} onPress={() => setSortOpen(false)}>
          <Pressable style={s.modalCard} onPress={() => {}}>
            <Text style={s.modalTitle}>Sort Shared Rides</Text>
            {SORT_OPTIONS.map((opt) => {
              const active = opt.id === sortBy;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => {
                    setSortBy(opt.id);
                    setSortOpen(false);
                    void runSearch(false, opt.id);
                  }}
                  style={[s.sortOption, active && s.sortOptionActive]}
                >
                  <Ionicons name={opt.icon} size={18} color={active ? colors.royalBlue : colors.textMuted} />
                  <Text style={[s.sortOptionText, active && { color: colors.royalBlue, fontFamily: fonts.bold }]}>
                    {opt.label}
                  </Text>
                  {active ? <Ionicons name="checkmark-circle" size={18} color={colors.royalBlue} /> : null}
                </Pressable>
              );
            })}
            <Button
              label="Reset All Filters"
              variant="outline"
              onPress={() => {
                setSortOpen(false);
                resetAll();
              }}
              style={{ marginTop: 6 }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  filterCard: {
    marginTop: -26,
    marginHorizontal: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 13,
    gap: 10,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.09,
    shadowRadius: 14,
    elevation: 4,
  },
  routeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  inputBox: {
    flex: 1,
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F6F9FE",
    borderWidth: 1,
    borderColor: "#E2EAF5",
    borderRadius: 13,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  inputTextWrap: { flex: 1, minWidth: 0 },
  inputLbl: { fontFamily: fonts.semibold, fontSize: 9.8, color: "#64748B" },
  inputVal: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.deepNavy, padding: 0, marginTop: 1 },
  swapBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#EBF3FF",
    borderWidth: 1,
    borderColor: "#D6E5FC",
    alignItems: "center",
    justifyContent: "center",
  },
  twoCol: { flexDirection: "row", gap: 8 },
  selectBox: {
    flex: 1,
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#F6F9FE",
    borderWidth: 1,
    borderColor: "#E2EAF5",
    borderRadius: 13,
    paddingHorizontal: 9,
  },
  selectBoxActive: { borderColor: colors.royalBlue, backgroundColor: "#F2F7FF" },
  selectVal: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.deepNavy, marginTop: 1 },
  miniStepper: { flexDirection: "row", gap: 4 },
  miniBtn: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DCE7F5",
    alignItems: "center",
    justifyContent: "center",
  },
  iosDateWrap: { alignItems: "flex-start" },

  budgetRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    backgroundColor: "#F6F9FE",
    borderWidth: 1,
    borderColor: "#E2EAF5",
    borderRadius: 13,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  budgetLabelWrap: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  budgetLabel: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.deepNavy },
  budgetInputs: { flexDirection: "row", alignItems: "center", gap: 6 },
  budgetInput: {
    width: 64,
    height: 32,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    backgroundColor: "#FFFFFF",
    textAlign: "center",
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.deepNavy,
    padding: 0,
  },
  budgetDash: { fontFamily: fonts.bold, color: "#64748B" },

  resultsWrap: { paddingHorizontal: 14, paddingTop: 16, gap: 11 },
  resultsHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  resultsTitleRow: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 },
  resultsTitle: { fontFamily: fonts.bold, fontSize: 15.5, color: colors.deepNavy, flexShrink: 1 },
  countBadge: { backgroundColor: "#EBF3FF", borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  countBadgeText: { fontFamily: fonts.bold, fontSize: 11, color: colors.royalBlue },
  sortBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#DCE7F5",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sortBtnText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.royalBlue },

  modalBackdrop: { flex: 1, backgroundColor: "rgba(8,43,89,0.45)", justifyContent: "flex-end", padding: 14 },
  modalCard: { backgroundColor: "#FFFFFF", borderRadius: 22, padding: 18, gap: 8 },
  modalTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.deepNavy, marginBottom: 4 },
  sortOption: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: "#F6F9FE",
  },
  sortOptionActive: { backgroundColor: "#EBF3FF", borderWidth: 1, borderColor: "#C7DAFF" },
  sortOptionText: { flex: 1, fontFamily: fonts.semibold, fontSize: 13.5, color: colors.deepNavy },
});
