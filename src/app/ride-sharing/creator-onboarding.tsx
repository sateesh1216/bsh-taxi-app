import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { KeyboardSafeScrollView } from "../../components/KeyboardSafeView";
import { Button } from "../../components/Button";
import { Field, Label } from "../../components/Form";
import { RideShareAuthGate, RideShareErrorBanner, RideShareHeroHeader } from "../../components/RideSharing";
import { useAuth } from "../../lib/auth";
import { useLightStatusBar } from "../../lib/statusBar";
import { describeRideShareError, normalizeRegNumber, VEHICLE_TYPES } from "../../lib/rideSharing";
import { getCreatorProfile, saveCreatorProfile, type VehicleType } from "../../lib/rideSharingApi";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

const STEPS = ["Account", "Driver & Vehicle", "Review"] as const;

export default function CreatorOnboardingScreen() {
  useLightStatusBar();
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [drivingLicense, setDrivingLicense] = useState("");
  const [aadhaar, setAadhaar] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [vehicleType, setVehicleType] = useState<VehicleType>("Sedan");
  const [seatingCapacity, setSeatingCapacity] = useState("4");
  const [rcNumber, setRcNumber] = useState("");
  const [insuranceNumber, setInsuranceNumber] = useState("");
  const [permitNumber, setPermitNumber] = useState("");
  const [loading, setLoading] = useState(Boolean(user));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    getCreatorProfile()
      .then((p) => {
        if (!active || !p) return;
        setDrivingLicense(p.driving_license_number || "");
        setRegNumber(p.vehicle_registration || "");
        setVehicleModel(p.vehicle_model || "");
        if (p.vehicle_type) setVehicleType(p.vehicle_type as VehicleType);
        if (p.seating_capacity) setSeatingCapacity(String(p.seating_capacity));
        setRcNumber(p.rc_number || "");
        setInsuranceNumber(p.insurance_number || "");
        setPermitNumber(p.commercial_permit_number || "");
      })
      .catch(() => { /* new profile */ })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [user]);

  const validateVehicle = (): string | null => {
    if (drivingLicense.trim().length < 6) return "Please enter a valid Driving Licence number.";
    const cleanAadhaar = aadhaar.replace(/\D/g, "");
    if (cleanAadhaar && cleanAadhaar.length !== 12) return "Aadhaar number must be 12 digits.";
    if (normalizeRegNumber(regNumber).length < 6) return "Please enter a valid vehicle registration number.";
    if (vehicleModel.trim().length < 2) return "Please enter your vehicle model.";
    const cap = Number(seatingCapacity);
    if (!Number.isFinite(cap) || cap < 2 || cap > 30) return "Seating capacity must be between 2 and 30.";
    return null;
  };

  const activate = async () => {
    const issue = validateVehicle();
    if (issue) { setError(issue); return; }
    setSaving(true);
    setError(null);
    try {
      await saveCreatorProfile({
        driving_license_number: drivingLicense.trim().toUpperCase(),
        aadhaar_number: aadhaar.replace(/\D/g, ""),
        vehicle_type: vehicleType,
        vehicle_model: vehicleModel.trim(),
        vehicle_registration: normalizeRegNumber(regNumber),
        seating_capacity: Number(seatingCapacity),
        rc_number: rcNumber.trim() || undefined,
        insurance_number: insuranceNumber.trim() || undefined,
        commercial_permit_number: permitNumber.trim() || undefined,
      });
      Alert.alert(
        "Ride Creator Profile Saved",
        "Your driver and vehicle details are saved! You can now create shared trips faster.",
        [{ text: "Open Creator Hub", onPress: () => router.replace("/ride-sharing/creator") }],
      );
    } catch (e) {
      setError(describeRideShareError(e).message);
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <View style={s.root}>
        <RideShareHeroHeader
          title="Ride Creator"
          goldWord="Profile"
          subtitle="Sign in with your BSH Taxi account to register your driver & vehicle details."
          icon="shield-checkmark"
        />
        <View style={{ padding: 16 }}>
          <RideShareAuthGate title="Sign in First" message="Ride Creator registration uses your existing BSH Taxi account." />
        </View>
      </View>
    );
  }

  return (
    <View style={s.root}>
      <KeyboardSafeScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 38 }}>
        <RideShareHeroHeader
          title="Sign Up as a"
          goldWord="Ride Creator"
          subtitle="Register your driver & vehicle details to offer shared trips on BSH Taxi."
          icon="car-sport"
          bottomExtra={34}
        />

        <View style={s.card}>
          {/* 3-Step Indicator (matches screenshots 3-5) */}
          <View style={s.stepperRow}>
            {STEPS.map((label, idx) => {
              const done = idx < step;
              const active = idx === step;
              return (
                <Pressable key={label} onPress={() => idx <= step && setStep(idx)} style={s.stepItem}>
                  <View style={[s.stepCircle, done && s.stepDone, active && s.stepActive]}>
                    {done ? (
                      <Ionicons name="checkmark" size={16} color="#FFFFFF" />
                    ) : (
                      <Ionicons
                        name={idx === 0 ? "person" : idx === 1 ? "car" : "checkmark-done"}
                        size={15}
                        color={active ? colors.deepNavy : "#94A3B8"}
                      />
                    )}
                  </View>
                  <Text style={[s.stepLabel, (active || done) && { color: colors.deepNavy, fontFamily: fonts.bold }]}>
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {loading ? (
            <ActivityIndicator color={colors.royalBlue} style={{ paddingVertical: 30 }} />
          ) : step === 0 ? (
            <View style={{ gap: 12 }}>
              <Text style={s.sectionTitle}>Account Details</Text>
              <View style={s.readOnlyBox}>
                <Text style={s.readLbl}>Full Name</Text>
                <Text style={s.readVal}>{user.name || "—"}</Text>
              </View>
              <View style={s.readOnlyBox}>
                <Text style={s.readLbl}>Mobile Number</Text>
                <Text style={s.readVal}>{user.phone || "—"}</Text>
              </View>
              <View style={s.readOnlyBox}>
                <Text style={s.readLbl}>Email Address</Text>
                <Text style={s.readVal}>{user.email || "—"}</Text>
              </View>
              <Text style={s.hint}>Linked directly to your verified BSH Taxi account.</Text>
              <Button label="Next: Driver & Vehicle Details →" variant="gold" onPress={() => setStep(1)} />
            </View>
          ) : step === 1 ? (
            <View style={{ gap: 12 }}>
              <Text style={s.sectionTitle}>Driver Verification</Text>
              <Field
                label="Driving Licence Number *"
                value={drivingLicense}
                onChangeText={(v) => setDrivingLicense(v.toUpperCase())}
                placeholder="e.g., AP3120190012345"
                autoCapitalize="none"
              />
              <Field
                label="Aadhaar Number (12 digits, optional update)"
                value={aadhaar}
                onChangeText={(v) => setAadhaar(v.replace(/\D/g, "").slice(0, 12))}
                placeholder="XXXX XXXX XXXX"
                keyboardType="number-pad"
                autoCapitalize="none"
              />

              <Text style={[s.sectionTitle, { marginTop: 4 }]}>Vehicle Details</Text>
              <Field
                label="Registration Number *"
                value={regNumber}
                onChangeText={(v) => setRegNumber(v.toUpperCase())}
                placeholder="e.g., AP31 DE 4821"
                autoCapitalize="none"
              />
              <Field
                label="Vehicle Model *"
                value={vehicleModel}
                onChangeText={setVehicleModel}
                placeholder="e.g., Swift Dzire / Ertiga"
              />
              <View style={{ gap: 6 }}>
                <Label>Vehicle Type *</Label>
                <View style={s.typeGrid}>
                  {VEHICLE_TYPES.map((vt) => (
                    <Pressable
                      key={vt.id}
                      onPress={() => { setVehicleType(vt.id); setSeatingCapacity(String(vt.defaultSeats)); }}
                      style={[s.typeChip, vehicleType === vt.id && s.typeChipOn]}
                    >
                      <Text style={[s.typeChipText, vehicleType === vt.id && { color: "#FFFFFF" }]}>{vt.id}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
              <Field
                label="Vehicle Seating Capacity *"
                value={seatingCapacity}
                onChangeText={(v) => setSeatingCapacity(v.replace(/\D/g, "").slice(0, 2))}
                placeholder="e.g., 5"
                keyboardType="number-pad"
                autoCapitalize="none"
              />
              <Field label="Vehicle RC Number (Optional)" value={rcNumber} onChangeText={setRcNumber} placeholder="Enter RC reference" autoCapitalize="none" />
              <Field label="Vehicle Insurance Number (Optional)" value={insuranceNumber} onChangeText={setInsuranceNumber} placeholder="Enter policy number" autoCapitalize="none" />
              <Field label="Commercial Permit (Optional)" value={permitNumber} onChangeText={setPermitNumber} placeholder="All India / State permit" autoCapitalize="none" />

              {error ? <RideShareErrorBanner message={error} /> : null}
              <Button
                label="Next: Review & Activate →"
                variant="gold"
                onPress={() => {
                  const issue = validateVehicle();
                  if (issue) { setError(issue); return; }
                  setError(null);
                  setStep(2);
                }}
              />
            </View>
          ) : (
            <View style={{ gap: 12 }}>
              <Text style={s.sectionTitle}>Verify & Complete Registration</Text>
              <View style={s.reviewRow}>
                <Ionicons name="checkmark-circle" size={19} color={colors.success} />
                <View style={{ flex: 1 }}>
                  <Text style={s.reviewTitle}>Account Details</Text>
                  <Text style={s.reviewSub}>{user.name} · {user.phone || user.email}</Text>
                </View>
              </View>
              <View style={s.reviewRow}>
                <Ionicons name="checkmark-circle" size={19} color={colors.success} />
                <View style={{ flex: 1 }}>
                  <Text style={s.reviewTitle}>Driver Verification</Text>
                  <Text style={s.reviewSub}>DL: {drivingLicense}{aadhaar ? ` · Aadhaar ending ${aadhaar.slice(-4)}` : ""}</Text>
                </View>
              </View>
              <View style={s.reviewRow}>
                <Ionicons name="checkmark-circle" size={19} color={colors.success} />
                <View style={{ flex: 1 }}>
                  <Text style={s.reviewTitle}>Vehicle Details</Text>
                  <Text style={s.reviewSub}>{vehicleModel} ({vehicleType}) · {normalizeRegNumber(regNumber)} · {seatingCapacity} seats</Text>
                </View>
              </View>

              <View style={s.infoBox}>
                <Ionicons name="shield-checkmark-outline" size={18} color="#059669" />
                <Text style={s.infoText}>
                  Your Aadhaar is stored masked on the backend. BSH Taxi admin will verify your documents before marking your badge Verified.
                </Text>
              </View>

              {error ? <RideShareErrorBanner message={error} /> : null}

              <Button
                label={saving ? "Saving..." : "Activate Ride Creator Account"}
                variant="gold"
                onPress={() => void activate()}
                disabled={saving}
              />
              <Button label="Back to Edit" variant="outline" onPress={() => setStep(1)} />
            </View>
          )}
        </View>
      </KeyboardSafeScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  card: {
    marginTop: -20,
    marginHorizontal: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 15,
    gap: 14,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  stepperRow: { flexDirection: "row", justifyContent: "space-between", paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: "#EEF3FA" },
  stepItem: { flex: 1, alignItems: "center", gap: 5 },
  stepCircle: { width: 32, height: 32, borderRadius: 16, backgroundColor: "#F1F5F9", alignItems: "center", justifyContent: "center" },
  stepActive: { backgroundColor: colors.gold },
  stepDone: { backgroundColor: colors.success },
  stepLabel: { fontFamily: fonts.semibold, fontSize: 11, color: "#64748B", textAlign: "center" },

  sectionTitle: { fontFamily: fonts.bold, fontSize: 15.5, color: colors.deepNavy },
  readOnlyBox: { backgroundColor: "#F6F9FE", borderWidth: 1, borderColor: "#E2EAF5", borderRadius: 13, paddingHorizontal: 13, paddingVertical: 10 },
  readLbl: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.textMuted },
  readVal: { fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy, marginTop: 2 },
  hint: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted },

  typeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  typeChip: { borderRadius: 10, borderWidth: 1, borderColor: "#DCE7F5", backgroundColor: "#F6F9FE", paddingHorizontal: 10, paddingVertical: 7 },
  typeChipOn: { backgroundColor: colors.deepNavy, borderColor: colors.deepNavy },
  typeChipText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.deepNavy },

  reviewRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: "#F6F9FE", borderRadius: 13, padding: 11 },
  reviewTitle: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  reviewSub: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted, marginTop: 2 },
  infoBox: { flexDirection: "row", gap: 8, backgroundColor: "#E8F8F0", borderRadius: 12, padding: 11 },
  infoText: { flex: 1, fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: "#0D7A48" },
});
