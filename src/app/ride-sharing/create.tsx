import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { KeyboardSafeScrollView } from "../../components/KeyboardSafeView";
import { Button } from "../../components/Button";
import { DateTimeField, Field, Label } from "../../components/Form";
import { LocationField } from "../../components/Search";
import { RideShareAuthGate, RideShareErrorBanner, RideShareHeroHeader } from "../../components/RideSharing";
import { popularDrop, popularPickup } from "../../data/site";
import { formatCurrency, toHHMM, toISODate } from "../../lib/booking";
import { useAuth } from "../../lib/auth";
import { useLightStatusBar } from "../../lib/statusBar";
import { carImageFor, describeRideShareError, normalizeRegNumber } from "../../lib/rideSharing";
import { createSharedTrip, getCreatorProfile, type VehicleType } from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

const CAR_PICKER: { type: VehicleType; label: string; range: string; defaultSeats: number; defaultModel: string }[] = [
  { type: "Sedan", label: "Dzire", range: "4–5 Seats", defaultSeats: 5, defaultModel: "Dzire" },
  { type: "MUV", label: "Ertiga", range: "6–7 Seats", defaultSeats: 7, defaultModel: "Ertiga" },
  { type: "Innova Crysta", label: "Innova", range: "7–8 Seats", defaultSeats: 7, defaultModel: "Innova Crysta" },
];

const AMENITY_OPTIONS: { id: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: "AC", icon: "snow-outline" },
  { id: "Music", icon: "musical-notes-outline" },
  { id: "Wi-Fi", icon: "wifi-outline" },
  { id: "Luggage", icon: "briefcase-outline" },
];

function validateTripForm(
  pickup: string,
  destination: string,
  vehicleModel: string,
  vehicleReg: string,
  totalSeats: number,
  sharedSeats: number,
  farePerPerson: number,
  totalFare: number,
  travelDate: Date,
  departureTime: Date,
): string | null {
  if (pickup.trim().length < 2) return "Please enter a valid pickup location.";
  if (destination.trim().length < 2) return "Please enter a valid destination location.";
  if (pickup.trim().toLowerCase() === destination.trim().toLowerCase()) {
    return "Pickup and destination cannot be the same.";
  }
  if (vehicleModel.trim().length < 2) return "Please enter your vehicle model.";
  if (normalizeRegNumber(vehicleReg).length < 6) {
    return "Please enter a valid vehicle registration number (e.g., AP31 DE 4821).";
  }
  if (sharedSeats < 1 || sharedSeats > totalSeats) {
    return "Seats to share must be between 1 and total vehicle seats.";
  }
  if (farePerPerson <= 0 || totalFare <= 0) {
    return "Please enter a valid fare amount.";
  }
  const dt = new Date(
    travelDate.getFullYear(),
    travelDate.getMonth(),
    travelDate.getDate(),
    departureTime.getHours(),
    departureTime.getMinutes(),
  );
  if (dt.getTime() < Date.now() - 5 * 60_000) {
    return "Departure date and time must be in the future.";
  }
  return null;
}

export default function CreateTripScreen() {
  useLightStatusBar();
  const { user } = useAuth();

  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");
  const [tripMode, setTripMode] = useState<"one_way" | "round_trip">("one_way");
  const [viaInput, setViaInput] = useState("");
  const [viaLocations, setViaLocations] = useState<string[]>([]);
  const [travelDate, setTravelDate] = useState<Date>(() => new Date());
  const [departureTime, setDepartureTime] = useState<Date>(() => {
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    return d;
  });
  const [vehicleType, setVehicleType] = useState<VehicleType>("Sedan");
  const [vehicleModel, setVehicleModel] = useState("Dzire");
  const [vehicleReg, setVehicleReg] = useState("");
  const [totalSeats, setTotalSeats] = useState(5);
  const [sharedSeats, setSharedSeats] = useState(4);
  const [fareMode, setFareMode] = useState<"per_person" | "total">("per_person");
  const [fareInput, setFareInput] = useState("");
  const [amenities, setAmenities] = useState<string[]>(["AC", "Music"]);
  const [instructions, setInstructions] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    getCreatorProfile()
      .then((profile) => {
        if (!active || !profile) return;
        if (profile.vehicle_model) setVehicleModel(profile.vehicle_model);
        if (profile.vehicle_registration) setVehicleReg(profile.vehicle_registration);
        if (profile.vehicle_type) setVehicleType(profile.vehicle_type as VehicleType);
        if (profile.seating_capacity && profile.seating_capacity >= 2) {
          setTotalSeats(profile.seating_capacity);
          setSharedSeats(Math.max(1, profile.seating_capacity - 1));
        }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [user]);

  const rawFare = Number(fareInput.replace(/[^\d.]/g, "")) || 0;
  const farePerPerson = fareMode === "per_person"
    ? Math.round(rawFare)
    : sharedSeats > 0 ? Math.ceil(rawFare / sharedSeats) : 0;
  const totalFare = fareMode === "total"
    ? Math.round(rawFare)
    : Math.round(rawFare * sharedSeats);

  const toggleAmenity = (id: string) => {
    setAmenities((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
  };

  const addVia = () => {
    const clean = viaInput.trim();
    if (!clean) return;
    if (viaLocations.length >= 6) {
      Alert.alert("Maximum stops reached", "You can add up to 6 via locations.");
      return;
    }
    if (!viaLocations.some((v) => v.toLowerCase() === clean.toLowerCase())) {
      setViaLocations((prev) => [...prev, clean]);
    }
    setViaInput("");
  };

  const publish = async () => {
    setError(null);
    const problem = validateTripForm(
      pickup,
      destination,
      vehicleModel,
      vehicleReg,
      totalSeats,
      sharedSeats,
      farePerPerson,
      totalFare,
      travelDate,
      departureTime,
    );
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    try {
      const trip = await createSharedTrip({
        pickup_location: pickup.trim(),
        destination_location: destination.trim(),
        via_locations: viaLocations,
        trip_mode: tripMode,
        travel_date: toISODate(travelDate),
        departure_time: toHHMM(departureTime),
        vehicle_type: vehicleType,
        vehicle_model: vehicleModel.trim(),
        vehicle_registration: normalizeRegNumber(vehicleReg),
        amenities,
        total_seats: totalSeats,
        shared_seats: sharedSeats,
        total_fare: totalFare,
        fare_per_person: farePerPerson,
        instructions: instructions.trim() || undefined,
      });
      router.replace({
        pathname: "/ride-sharing/trip-published",
        params: { tripId: trip.id },
      });
    } catch (e) {
      setError(describeRideShareError(e).message);
    } finally {
      setBusy(false);
    }
  };

  if (!user) {
    return (
      <View style={s.root}>
        <RideShareHeroHeader title="Create New" goldWord="Shared Trip" subtitle="Set up a ride, share seats and travel together." icon="car-sport" />
        <View style={{ padding: 16 }}>
          <RideShareAuthGate title="Sign in to Create a Trip" message="Only authenticated BSH Taxi users can publish shared trips." />
        </View>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <KeyboardSafeScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 38 }}>
        <RideShareHeroHeader
          title="Create New"
          goldWord="Shared Trip"
          subtitle="Set up a ride, share seats and travel together."
          icon="car-sport"
          bottomExtra={40}
        />

        <View style={s.card}>
          {/* 1. Trip Route */}
          <View style={s.secHead}>
            <Ionicons name="people" size={17} color={colors.royalBlue} />
            <Text style={s.secTitle}>Trip Route</Text>
          </View>
          <LocationField label="Pickup Location *" value={pickup} onChangeText={setPickup} placeholder="Your starting location" popular={popularPickup} />
          <LocationField label="Destination *" value={destination} onChangeText={setDestination} placeholder="Where are you heading?" popular={popularDrop} />

          <View style={s.modeRow}>
            {(["one_way", "round_trip"] as const).map((m) => (
              <Pressable
                key={m}
                onPress={() => setTripMode(m)}
                style={[s.modePill, tripMode === m && s.modePillOn]}
              >
                <Text style={[s.modeTxt, tripMode === m && s.modeTxtOn]}>
                  {m === "one_way" ? "One-way" : "Round-trip"}
                </Text>
              </Pressable>
            ))}
          </View>

          <View style={{ gap: 6 }}>
            <Label>Via Locations (Optional)</Label>
            <View style={s.viaRow}>
              <TextInput
                value={viaInput}
                onChangeText={setViaInput}
                placeholder="Add stopover (e.g., Borra Caves)"
                placeholderTextColor="#94A3B8"
                style={s.viaInput}
                returnKeyType="done"
                onSubmitEditing={addVia}
              />
              <Pressable onPress={addVia} style={s.viaAdd}>
                <Ionicons name="add" size={20} color="#FFFFFF" />
              </Pressable>
            </View>
            {viaLocations.length > 0 ? (
              <View style={s.chipsWrap}>
                {viaLocations.map((v, idx) => (
                  <View key={`${v}-${idx}`} style={s.viaChip}>
                    <Text style={s.viaChipTxt}>{v}</Text>
                    <Pressable onPress={() => setViaLocations((p) => p.filter((_, i) => i !== idx))} hitSlop={8}>
                      <Ionicons name="close-circle" size={14} color="#64748B" />
                    </Pressable>
                  </View>
                ))}
              </View>
            ) : null}
          </View>

          <View style={s.divider} />

          {/* 2. Date & Time */}
          <View style={s.secHead}>
            <Ionicons name="calendar-outline" size={17} color={colors.royalBlue} />
            <Text style={s.secTitle}>Trip Date & Time</Text>
          </View>
          <View style={s.twoCol}>
            <DateTimeField label="Travel Date *" mode="date" value={travelDate} minimumDate={new Date()} onChange={setTravelDate} />
            <DateTimeField label="Departure Time *" mode="time" value={departureTime} onChange={setDepartureTime} />
          </View>

          <View style={s.divider} />

          {/* 3. Visual Vehicle Picker (matches Screenshot 2!) */}
          <View style={s.secHead}>
            <Ionicons name="car-outline" size={17} color={colors.royalBlue} />
            <Text style={s.secTitle}>Vehicle & Seats</Text>
          </View>
          <View style={s.carGrid}>
            {CAR_PICKER.map((item) => {
              const active = vehicleType === item.type;
              return (
                <Pressable
                  key={item.type}
                  onPress={() => {
                    setVehicleType(item.type);
                    setVehicleModel(item.defaultModel);
                    setTotalSeats(item.defaultSeats);
                    setSharedSeats(Math.max(1, item.defaultSeats - 1));
                  }}
                  style={[s.carCard, active && s.carCardActive]}
                >
                  {active ? (
                    <View style={s.carCheck}>
                      <Ionicons name="checkmark" size={11} color={colors.deepNavy} />
                    </View>
                  ) : null}
                  <Image source={carImageFor(item.type, item.label)} style={s.carImg} resizeMode="contain" />
                  <Text style={s.carLbl}>{item.label}</Text>
                  <Text style={s.carRange}>{item.range}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={s.twoCol}>
            <View style={{ flex: 1 }}>
              <Field label="Vehicle Model *" value={vehicleModel} onChangeText={setVehicleModel} placeholder="Dzire / Ertiga" />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Registration No. *" value={vehicleReg} onChangeText={(v) => setVehicleReg(v.toUpperCase())} placeholder="AP31 DE 4821" autoCapitalize="none" />
            </View>
          </View>

          {/* Seats Stepper Row */}
          <View style={s.seatRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.seatTitle}>Available Seats to Share</Text>
              <Text style={s.seatSub}>Total vehicle seats: {totalSeats} (you occupy 1 seat)</Text>
            </View>
            <View style={s.stepper}>
              <Pressable onPress={() => setSharedSeats((n) => Math.max(1, n - 1))} style={s.stepBtn}>
                <Ionicons name="remove" size={15} color={colors.deepNavy} />
              </Pressable>
              <Text style={s.stepVal}>{sharedSeats}</Text>
              <Pressable onPress={() => setSharedSeats((n) => Math.min(totalSeats, n + 1))} style={s.stepBtn}>
                <Ionicons name="add" size={15} color={colors.deepNavy} />
              </Pressable>
            </View>
          </View>

          <View style={s.divider} />

          {/* 4. Fare Settings (Radio toggle matching Screenshot 2!) */}
          <View style={s.secHead}>
            <Ionicons name="cash-outline" size={17} color={colors.royalBlue} />
            <Text style={s.secTitle}>Fare Settings</Text>
          </View>

          <Pressable onPress={() => setFareMode("per_person")} style={s.radioRow}>
            <Ionicons name={fareMode === "per_person" ? "radio-button-on" : "radio-button-off"} size={20} color={colors.royalBlue} />
            <Text style={s.radioTxt}>Set fare per person</Text>
            {fareMode === "per_person" ? (
              <TextInput
                value={fareInput}
                onChangeText={(v) => setFareInput(v.replace(/[^\d]/g, ""))}
                placeholder="₹550"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                style={s.fareInputBox}
              />
            ) : (
              <Text style={s.fareReadout}>{farePerPerson > 0 ? formatCurrency(farePerPerson) : "₹0"}</Text>
            )}
          </Pressable>

          <Pressable onPress={() => setFareMode("total")} style={s.radioRow}>
            <Ionicons name={fareMode === "total" ? "radio-button-on" : "radio-button-off"} size={20} color={colors.royalBlue} />
            <Text style={s.radioTxt}>Set total fare for shared seats</Text>
            {fareMode === "total" ? (
              <TextInput
                value={fareInput}
                onChangeText={(v) => setFareInput(v.replace(/[^\d]/g, ""))}
                placeholder="₹2200"
                placeholderTextColor="#94A3B8"
                keyboardType="number-pad"
                style={s.fareInputBox}
              />
            ) : (
              <Text style={s.fareReadout}>{totalFare > 0 ? formatCurrency(totalFare) : "₹0"}</Text>
            )}
          </Pressable>

          <View style={s.divider} />

          {/* 5. Trip Preferences (Amenities) */}
          <View style={s.secHead}>
            <Ionicons name="options-outline" size={17} color={colors.royalBlue} />
            <Text style={s.secTitle}>Trip Preferences (Optional)</Text>
          </View>
          <View style={s.amenitiesGrid}>
            {AMENITY_OPTIONS.map((a) => {
              const on = amenities.includes(a.id);
              return (
                <Pressable key={a.id} onPress={() => toggleAmenity(a.id)} style={[s.amenityBtn, on && s.amenityBtnOn]}>
                  <Ionicons name={a.icon} size={15} color={on ? colors.royalBlue : colors.textMuted} />
                  <Text style={[s.amenityTxt, on && { color: colors.deepNavy, fontFamily: fonts.bold }]}>{a.id}</Text>
                  <Ionicons name={on ? "checkbox" : "square-outline"} size={16} color={on ? colors.royalBlue : "#94A3B8"} />
                </Pressable>
              );
            })}
          </View>

          {/* 6. Trip Notes */}
          <View style={{ gap: 6 }}>
            <Label>Trip Notes (Optional)</Label>
            <TextInput
              value={instructions}
              onChangeText={setInstructions}
              placeholder="Add any details for passengers (pickup landmark, luggage, etc.)"
              placeholderTextColor="#94A3B8"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              style={s.textArea}
            />
          </View>

          {error ? <RideShareErrorBanner message={error} /> : null}

          {busy ? (
            <ActivityIndicator color={colors.royalBlue} style={{ minHeight: 50 }} />
          ) : (
            <Button label="Create Shared Trip" variant="gold" onPress={() => void publish()} />
          )}
        </View>
      </KeyboardSafeScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  card: {
    marginTop: -24,
    marginHorizontal: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 14,
    gap: 12,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  secHead: { flexDirection: "row", alignItems: "center", gap: 7 },
  secTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  divider: { height: 1, backgroundColor: "#EEF3FA" },
  twoCol: { flexDirection: "row", gap: 9 },

  modeRow: { flexDirection: "row", gap: 8 },
  modePill: { flex: 1, height: 36, borderRadius: 18, borderWidth: 1, borderColor: "#DCE7F5", backgroundColor: "#F6F9FE", alignItems: "center", justifyContent: "center" },
  modePillOn: { backgroundColor: colors.deepNavy, borderColor: colors.deepNavy },
  modeTxt: { fontFamily: fonts.semibold, fontSize: 12.5, color: colors.deepNavy },
  modeTxtOn: { fontFamily: fonts.bold, color: "#FFFFFF" },

  viaRow: { flexDirection: "row", gap: 8 },
  viaInput: { flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.glassBorder, backgroundColor: "#FFFFFF", paddingHorizontal: 12, fontFamily: fonts.body, fontSize: 13.5, color: colors.deepNavy },
  viaAdd: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.royalBlue, alignItems: "center", justifyContent: "center" },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  viaChip: { flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#EBF3FF", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  viaChipTxt: { fontFamily: fonts.semibold, fontSize: 11.5, color: colors.deepNavy },

  carGrid: { flexDirection: "row", gap: 8 },
  carCard: { flex: 1, borderRadius: 14, borderWidth: 1.5, borderColor: "#E2EAF5", backgroundColor: "#F8FAFE", paddingVertical: 10, paddingHorizontal: 5, alignItems: "center", gap: 2 },
  carCardActive: { borderColor: colors.gold, backgroundColor: "#FFFBF0" },
  carCheck: { position: "absolute", top: 5, right: 5, width: 18, height: 18, borderRadius: 9, backgroundColor: colors.gold, alignItems: "center", justifyContent: "center" },
  carImg: { width: 70, height: 38 },
  carLbl: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.deepNavy },
  carRange: { fontFamily: fonts.semibold, fontSize: 10, color: colors.royalBlue },

  seatRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, backgroundColor: "#F6F9FE", borderRadius: 13, padding: 11 },
  seatTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy },
  seatSub: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textMuted, marginTop: 1 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#DCE7F5", borderRadius: 12, padding: 4 },
  stepBtn: { width: 28, height: 28, borderRadius: 8, backgroundColor: "#F4F7FC", alignItems: "center", justifyContent: "center" },
  stepVal: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy, minWidth: 18, textAlign: "center" },

  radioRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  radioTxt: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, color: colors.deepNavy },
  fareInputBox: { width: 92, height: 38, borderRadius: 10, borderWidth: 1.5, borderColor: colors.royalBlue, backgroundColor: "#FFFFFF", textAlign: "right", paddingHorizontal: 10, fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy },
  fareReadout: { width: 92, textAlign: "right", fontFamily: fonts.bold, fontSize: 14, color: colors.textMuted, backgroundColor: "#F1F5F9", paddingVertical: 8, paddingHorizontal: 10, borderRadius: 10, overflow: "hidden" },

  amenitiesGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  amenityBtn: { width: "48.3%", flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 12, borderWidth: 1, borderColor: "#DCE7F5", backgroundColor: "#F6F9FE", paddingHorizontal: 10, paddingVertical: 9 },
  amenityBtnOn: { borderColor: "#C7DAFF", backgroundColor: "#EBF3FF" },
  amenityTxt: { flex: 1, fontFamily: fonts.semibold, fontSize: 12.5, color: colors.textMuted },

  textArea: { minHeight: 76, borderRadius: 13, borderWidth: 1, borderColor: colors.glassBorder, backgroundColor: "#F8FAFE", paddingHorizontal: 12, paddingVertical: 10, fontFamily: fonts.body, fontSize: 13.5, color: colors.deepNavy },
});
