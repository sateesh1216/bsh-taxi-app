import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { Screen } from "../components/Screen";
import { GlassCard } from "../components/GlassCard";
import { Button } from "../components/Button";
import { FadeInView } from "../components/Motion";
import { BottomBar, Stepper } from "../components/Flow";
import { Rows } from "../components/Rows";
import { CarCard, DateTimeField, Field, Label, Segmented } from "../components/Form";
import { LocationField } from "../components/Search";
import { CAR_TYPES, LOCAL_FARES, LOCAL_PACKAGES, TERMS_AND_CONDITIONS, TOUR_FARES, TOUR_PACKAGES } from "../data/catalog";
import { popularDrop, popularPickup, type PlaceSuggestion } from "../data/site";
import { ApiError, startPayNow, submitEnquiry } from "../lib/api";
import { KINDS, buildPayload, buildPayNow, fareFor, formatCurrency, newDraft, rows, tourPkg, validateContact, validateTrip, whatsappMessage, outstationPayQuote, type Draft, type ServiceKind } from "../lib/booking";
import { getEnquiry, saveEnquiry } from "../lib/storage";
import { useAuth } from "../lib/auth";
import { useT, type Key } from "../lib/i18n";
import { getSavedPlaces, type SavedPlaces } from "../lib/prefs";
import { whatsappSupport } from "../lib/contact";
import { colors } from "../theme/colors";
import { fonts } from "../theme/fonts";

const TITLES: Record<ServiceKind, string> = { local: "Local Taxi", outstation: "Outstation Cab", airport: "Airport Taxi", tour: "Tour Packages" };

export default function Book() {
  const { t } = useT();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ type?: string; drop?: string; pickup?: string; car?: string; tourId?: string; round?: string; date?: string; step?: string; rebook?: string }>();
  const initial = KINDS.find((k) => k === params.type) ?? "local";
  const initialCarId = params.car ? CAR_TYPES.find((c) => c.id === params.car || c.name.toLowerCase().includes(String(params.car).toLowerCase()))?.id : undefined;
  const initialTourId = params.tourId ? TOUR_PACKAGES.find((p) => p.id === params.tourId)?.id : undefined;
  const initialRound = params.round === "1" || params.round === "true";
  const parsedDate = params.date ? new Date(String(params.date)) : null;
  const initialDate = parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate : undefined;
  const [d, setD] = useState<Draft>(() => {
    const x = newDraft(initial, params.drop ?? "");
    return {
      ...x,
      ...(params.pickup ? { pickup: params.pickup } : {}),
      ...(initialCarId ? { carId: initialCarId } : {}),
      ...(initialTourId ? { tourId: initialTourId } : {}),
      ...(initial === "outstation" && initialRound ? { round: true } : {}),
      ...(initialDate ? { date: initialDate } : {}),
    };
  });
  const [step, setStep] = useState(() => {
    const target = Number(params.step);
    if (target === 2 || target === 3) {
      const checkDraft: Draft = {
        ...newDraft(initial, params.drop ?? ""),
        ...(params.pickup ? { pickup: params.pickup } : {}),
        ...(initialCarId ? { carId: initialCarId } : {}),
        ...(initialTourId ? { tourId: initialTourId } : {}),
        ...(initial === "outstation" && initialRound ? { round: true } : {}),
      };
      if (validateTrip(checkDraft) === null) return initial === "tour" && target === 3 ? 4 : target;
    }
    if (initial === "tour" && initialTourId) return 2;
    return 1;
  });
  const [tourSelected, setTourSelected] = useState(Boolean(initialTourId || params.rebook));
  const [busy, setBusy] = useState<"enquiry" | "pay" | null>(null);
  const [paymentChoice, setPaymentChoice] = useState<"advance" | "full">("full");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SavedPlaces>({ home: "", office: "" });

  useEffect(() => { getSavedPlaces().then(setSaved); }, [user]);
  useEffect(() => { if (user) setD((p) => ({ ...p, name: p.name || user.name, email: p.email || user.email, mobile: p.mobile || (user.phone ? user.phone.replace(/^\+91/, "") : "") })); }, [user]);
  useEffect(() => {
    if (!params.rebook) return;
    let active = true;
    getEnquiry(String(params.rebook)).then((saved) => {
      if (!active || !saved) return;
      const values = Object.fromEntries(saved.rows.map((r) => [r.label.toLowerCase(), r.value]));
      const title = saved.title.toLowerCase();
      const kind: ServiceKind = title.includes("airport") ? "airport" : title.includes("outstation") ? "outstation" : title.includes("tour") ? "tour" : "local";
      const carName = String(values.car || "").toLowerCase();
      const carId = CAR_TYPES.find((c) => c.name.toLowerCase() === carName || carName.includes(c.name.toLowerCase()))?.id ?? CAR_TYPES[0].id;
      const localLabel = String(values.package || "");
      const localPkg = LOCAL_PACKAGES.find((p) => p.label.toLowerCase() === localLabel.toLowerCase())?.id ?? LOCAL_PACKAGES[0].id;
      const tourId = TOUR_PACKAGES.find((p) => p.name.toLowerCase() === localLabel.toLowerCase())?.id ?? TOUR_PACKAGES[0].id;
      const from = String(values.from || values.pickup || "");
      const to = String(values["last drop"] || values.to || "");
      const airportOrigin = from.toLowerCase().includes("airport");
      const pickup = kind === "airport" ? (airportOrigin ? to : from) : from;
      setD((prev) => ({ ...prev, kind, pickup: kind === "outstation" ? pickup || "Visakhapatnam" : pickup, drop: kind === "airport" ? "" : to, carId, localPkg, tourId, round: String(values.trip || "").toLowerCase().includes("round"), fromAirport: airportOrigin, date: new Date(), name: prev.name, email: prev.email }));
      if (kind === "tour") setTourSelected(true);
    }).catch(() => {});
    return () => { active = false; };
  }, [params.rebook]);

  const account = user ? { email: user.email } : undefined;
  const pickupList = useMemo<PlaceSuggestion[]>(() => [
    ...(saved.home ? [{ primary: t("place_home"), secondary: saved.home, fullLabel: saved.home, lat: "", lon: "" }] : []),
    ...(saved.office ? [{ primary: t("place_office"), secondary: saved.office, fullLabel: saved.office, lat: "", lon: "" }] : []),
    ...popularPickup,
  ], [saved, t]);

  const set = (p: Partial<Draft>) => { setError(null); setD((prev) => ({ ...prev, ...p })); };
  const fixedFare = fareFor(d);
  const routeQuote = outstationPayQuote(d);
  const fare = fixedFare ?? routeQuote?.fare ?? null;
  const canPay = d.kind === "local" || d.kind === "tour" || Boolean(routeQuote);
  const carStep = d.kind === "tour" ? 3 : 2;
  const confirmStep = d.kind === "tour" ? 4 : 3;
  const labels = d.kind === "tour"
    ? [t("lbl_package"), t("step_trip"), t("step_car"), t("step_confirm")]
    : [t("step_trip"), t("step_car"), t("step_confirm")];

  function carFare(id: Draft["carId"]) {
    if (d.kind === "local") return formatCurrency(LOCAL_FARES[id][d.localPkg]);
    if (d.kind === "tour") return formatCurrency(TOUR_FARES[d.tourId][id]);
    if (d.kind === "outstation") { const q = outstationPayQuote({ ...d, carId: id }); return q ? formatCurrency(q.fare) : t("on_call"); }
    return t("on_call");
  }

  function next() {
    if (d.kind === "tour") {
      if (step === 1 && !tourSelected) return setError(t("v_choose_package"));
      if (step === 2) { const e = validateTrip(d); if (e) return setError(t(e)); }
    } else if (step === 1) {
      const e = validateTrip(d);
      if (e) return setError(t(e));
    }
    setError(null);
    setStep((s) => Math.min(confirmStep, s + 1));
  }
  function back() {
    setError(null);
    if (step === 1) router.back(); else setStep((s) => s - 1);
  }

  async function onEnquiry() {
    const err = validateTrip(d) ?? validateContact(d);
    if (err) return setError(t(err));
    setBusy("enquiry");
    try {
      const res = await submitEnquiry(buildPayload(d, account));
      const rawNum = res.enquiry?.enquiry_number ?? (res as unknown as { enquiry?: { id?: unknown } })?.enquiry?.id;
      const number = rawNum != null ? String(rawNum) : `local-${Date.now()}`;
      await saveEnquiry({ number, id: res.enquiry?.id, status: "pending", title: TITLES[d.kind], rows: rows(d), fare, createdAt: new Date().toISOString(), whatsapp: whatsappMessage(d, number) });
      router.replace({ pathname: "/confirmed", params: { number } });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Unable to send your enquiry. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function onPay() {
    const err = validateTrip(d) ?? validateContact(d);
    if (err) return setError(t(err));
    setBusy("pay");
    try {
      const res = await startPayNow({
        ...buildPayNow(d, account, routeQuote?.planA),
        payment_type: paymentChoice,
        ...(paymentChoice === "advance" ? { advance_percentage: 25 as const } : {}),
      });
      const payUrl = (res?.redirectUrl || res?.checkoutUrl || "").trim();
      if (!/^https?:\/\//i.test(payUrl)) throw new ApiError("Could not open the payment page. Please try again.");
      const rawNum = res.enquiry?.enquiry_number ?? (res as unknown as { enquiry?: { id?: unknown } })?.enquiry?.id;
      const number = rawNum != null ? String(rawNum) : `local-${Date.now()}`;
      await saveEnquiry({ number, id: (res.enquiry as { id?: string })?.id, status: "pending", title: TITLES[d.kind], rows: rows(d), fare, createdAt: new Date().toISOString(), whatsapp: whatsappMessage(d, number) }).catch(() => {});
      try {
        await WebBrowser.openBrowserAsync(payUrl);
      } catch {
        await Linking.openURL(payUrl);
      }
      router.replace({ pathname: "/payment-result", params: { ref: res.payment?.merchant_txn_id ?? "", number } });
    } catch (e) {
      if (e instanceof ApiError && e.status >= 500) {
        const detail = e.message && e.message !== "Something went wrong. Please try again." ? ` (${e.message})` : "";
        setError(`Payment server error${detail}. Please use Send Enquiry or Quick WhatsApp to book.`);
      } else {
        setError(e instanceof ApiError ? e.message : "Unable to start the payment. Please try again.");
      }
    } finally {
      setBusy(null);
    }
  }

  const tripRows = rows(d).filter((r) => r.label !== "Name" && r.label !== "Mobile" && r.label !== "Car");

  return (
    <View style={{ flex: 1 }}>
      <Screen bottomPad={130} scrollKey={step}>
        <LinearGradient colors={[colors.deepNavy, "#0B3A75"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
          <View pointerEvents="none" style={s.heroGlow} />
          <View style={s.heroTop}>
            <Pressable accessibilityRole="button" accessibilityLabel={t("back")} onPress={back} style={s.back}>
              <Ionicons name="chevron-back" size={21} color="#FFFFFF" />
            </Pressable>
            <View style={s.eyebrowPill}>
              <Text style={s.eyebrow}>{t("book_eyebrow")}</Text>
            </View>
          </View>
          <Text style={s.h1}>{t(`title_${d.kind}` as Key)}</Text>
          <Stepper step={step} labels={labels} dark />
        </LinearGradient>

        {step === 1 && (
          <FadeInView key="step-1" duration={300} distance={10} style={s.form}>
            <Segmented options={KINDS.map((k) => ({ value: k, label: t(`kind_${k}` as Key) }))} value={d.kind} onChange={(kind) => { set({ kind, pickup: kind === "outstation" ? "Visakhapatnam" : "", drop: "" }); setTourSelected(false); }} />

            {d.kind === "local" && (
              <>
                <LocationField label={t("lbl_pickup_loc")} value={d.pickup} onChangeText={(pickup) => set({ pickup })} placeholder={t("ph_pickup_area")} popular={pickupList} limitToVizag />
                <LocationField label={t("lbl_last_drop")} value={d.drop} onChangeText={(drop) => set({ drop })} placeholder={t("ph_last_drop")} popular={pickupList} limitToVizag />
                <Label>{t("lbl_package")}</Label>
                <Segmented options={LOCAL_PACKAGES.map((p) => ({ value: p.id, label: p.label.replace(" Hours", "hr").replace(" KM", "km") }))} value={d.localPkg} onChange={(localPkg) => set({ localPkg })} />
              </>
            )}
            {d.kind === "outstation" && (
              <>
                <LocationField label={t("lbl_pickup")} value={d.pickup} onChangeText={(pickup) => set({ pickup })} placeholder={t("ph_pickup")} popular={pickupList} limitToVizag />
                <LocationField label={t("lbl_drop")} value={d.drop} onChangeText={(drop) => set({ drop })} placeholder={t("ph_drop")} popular={popularDrop} />
                <Segmented options={[{ value: "one", label: t("one_way") }, { value: "round", label: t("round_trip") }]} value={d.round ? "round" : "one"} onChange={(v) => set({ round: v === "round" })} />
                <Text style={s.tourSub}>Fixed online fares are available for selected Vizag round-trip routes. Other routes are confirmed by our team.</Text>
              </>
            )}
            {d.kind === "airport" && (
              <>
                <Segmented options={[{ value: "from", label: t("from_airport") }, { value: "to", label: t("to_airport") }]} value={d.fromAirport ? "from" : "to"} onChange={(v) => set({ fromAirport: v === "from", pickup: "" })} />
                <LocationField label={d.fromAirport ? t("lbl_drop_loc") : t("lbl_pickup_loc")} value={d.pickup} onChangeText={(pickup) => set({ pickup })} placeholder={t("ph_airport_loc")} popular={pickupList} limitToVizag />
              </>
            )}
            {d.kind === "tour" && (
              <>
                <Label>{t("choose_package")}</Label>
                {TOUR_PACKAGES.map((x) => {
                  const on = tourSelected && x.id === d.tourId;
                  return (
                    <Pressable key={x.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => { set({ tourId: x.id }); setTourSelected(true); }}>
                      <GlassCard r={16} style={[{ padding: 14 }, on && { borderColor: colors.royalBlue, borderWidth: 1.5, backgroundColor: "#F2F7FF" }]}>
                        <Text style={s.tourName}>{x.name}</Text>
                        <Text style={s.tourSub}>{x.days}D / {x.nights}N · {x.description}</Text>
                      </GlassCard>
                    </Pressable>
                  );
                })}
                {tourSelected && tourPkg(d).highlights.length > 0 && (
                  <Text style={s.tourSub}>{t("covers")}: {tourPkg(d).highlights.slice(0, 5).join(", ")}…</Text>
                )}
              </>
            )}

            {d.kind !== "tour" && (
              <View style={{ flexDirection: "row", gap: 10 }}>
                <DateTimeField label={t("lbl_date")} mode="date" value={d.date} minimumDate={new Date()} onChange={(date) => set({ date })} />
                <DateTimeField label={t("lbl_time")} mode="time" value={d.time} onChange={(time) => set({ time })} />
              </View>
            )}
          </FadeInView>
        )}

        {step === 2 && d.kind === "tour" && (
          <FadeInView key="step-tour-trip" duration={300} distance={10} style={s.form}>
            <GlassCard r={16} style={{ padding: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, backgroundColor: "#F2F7FF", borderColor: colors.royalBlue, borderWidth: 1.2 }}>
              <View style={{ flex: 1 }}>
                <Text style={s.tourName}>{tourPkg(d).name}</Text>
                <Text style={s.tourSub}>{tourPkg(d).days}D / {tourPkg(d).nights}N · {tourPkg(d).description}</Text>
              </View>
              <Pressable accessibilityRole="button" onPress={() => { setError(null); setStep(1); }} hitSlop={8}>
                <Text style={{ fontFamily: fonts.bold, fontSize: 13, color: colors.royalBlue }}>Change</Text>
              </Pressable>
            </GlassCard>
            <LocationField label={t("lbl_pickup_loc")} value={d.pickup} onChangeText={(pickup) => set({ pickup })} placeholder={t("ph_pickup_area")} popular={pickupList} limitToVizag />
            <LocationField label={t("lbl_last_drop")} value={d.drop} onChangeText={(drop) => set({ drop })} placeholder={t("ph_last_drop")} popular={pickupList} />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <DateTimeField label={t("lbl_date")} mode="date" value={d.date} minimumDate={new Date()} onChange={(date) => set({ date })} />
              <DateTimeField label={t("lbl_pickup_time")} mode="time" value={d.time} onChange={(time) => set({ time })} />
            </View>
          </FadeInView>
        )}

        {step === carStep && (
          <FadeInView key="step-car" duration={300} distance={10} style={s.form}>
            <Label>{t("choose_car")}</Label>
            <View style={{ gap: 10 }}>
              {CAR_TYPES.map((c) => (
                <CarCard key={c.id} name={c.name} subtitle={c.subtitle} seats={c.seats} image={c.image} fare={carFare(c.id)} selected={c.id === d.carId} onPress={() => set({ carId: c.id })} />
              ))}
            </View>
          </FadeInView>
        )}

        {step === confirmStep && (
          <FadeInView key="step-3" duration={300} distance={10} style={s.form}>
            <Label>{t("your_trip")}</Label>
            <GlassCard style={{ paddingHorizontal: 16, paddingVertical: 6 }}>
              <Rows rows={[...tripRows, { label: "Car", value: CAR_TYPES.find((c) => c.id === d.carId)?.name ?? "" }]} />
            </GlassCard>
            <GlassCard style={s.fare}>
              <Text style={s.fareLabel}>{fare !== null ? t("fare_fixed") : t("fare_label")}</Text>
              <Text style={s.fareValue}>{fare !== null ? formatCurrency(fare) : t("fare_on_call")}</Text>
            </GlassCard>

            <Label>{t("your_details")}</Label>
            <Field label={t("lbl_name")} value={d.name} onChangeText={(name) => set({ name })} placeholder={t("ph_name")} />
            <Field label={t("lbl_mobile")} value={d.mobile} onChangeText={(mobile) => set({ mobile })} placeholder={t("ph_mobile")} keyboardType="phone-pad" autoCapitalize="none" />
            <Field label={t("lbl_email")} value={d.email} onChangeText={(email) => set({ email })} placeholder="name@example.com" keyboardType="email-address" autoCapitalize="none" />

            <View style={s.paymentOptions}>
              {canPay && fare !== null && (
                <>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: paymentChoice === "full" }}
                    onPress={() => setPaymentChoice("full")}
                    style={{ flex: 1, minWidth: 140 }}
                  >
                    <GlassCard style={[s.paymentOption, paymentChoice === "full" && s.payOption]}>
                      <View style={s.paymentOptionHeading}>
                        <Ionicons name="card-outline" size={17} color={colors.amber} />
                        <Text style={s.paymentOptionTitle}>Pay Full</Text>
                      </View>
                      <Text style={s.paymentOptionText}>{formatCurrency(fare)} securely online now.</Text>
                      {paymentChoice === "full" && <Text style={s.paymentSelected}>Selected</Text>}
                    </GlassCard>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: paymentChoice === "advance" }}
                    onPress={() => setPaymentChoice("advance")}
                    style={{ flex: 1, minWidth: 140 }}
                  >
                    <GlassCard style={[s.paymentOption, paymentChoice === "advance" && s.payOption]}>
                      <View style={s.paymentOptionHeading}>
                        <Ionicons name="wallet-outline" size={17} color={colors.amber} />
                        <Text style={s.paymentOptionTitle}>Pay 25% Advance</Text>
                      </View>
                      <Text style={s.paymentOptionText}>
                        {formatCurrency(Math.round(fare * 0.25))} now · Balance {formatCurrency(fare - Math.round(fare * 0.25))} later
                      </Text>
                      {paymentChoice === "advance" && <Text style={s.paymentSelected}>Selected</Text>}
                    </GlassCard>
                  </Pressable>
                </>
              )}
              <Pressable
                accessibilityRole="button"
                onPress={onEnquiry}
                disabled={busy !== null}
                style={{ width: "100%" }}
              >
                <GlassCard style={s.paymentOption}>
                  <View style={s.paymentOptionHeading}>
                    <Ionicons name="send-outline" size={17} color={colors.white} />
                    <Text style={s.paymentOptionTitle}>Book Now</Text>
                  </View>
                  <Text style={s.paymentOptionText}>No payment now. Our team will call you to confirm your ride{canPay ? "." : " and fare."}</Text>
                </GlassCard>
              </Pressable>
            </View>
            <Text style={s.paymentNote}>{canPay ? "Fixed fare. Tolls, parking and waiting charges (if any) are extra." : "Our team confirms the fare on call before your trip."}</Text>
            <Button label={t("quick_whatsapp")} variant="success" onPress={() => { const e = validateTrip(d) ?? validateContact(d); e ? setError(t(e)) : whatsappSupport(whatsappMessage(d)); }} />
            <Text style={s.terms}>{TERMS_AND_CONDITIONS.map((x, i) => `${i + 1}. ${x}`).join("\n")}</Text>
          </FadeInView>
        )}
      </Screen>

      <BottomBar>
        {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
        {busy ? (
          <ActivityIndicator color={colors.royalBlue} style={{ flex: 1, minHeight: 50 }} />
        ) : (
          <>
            {step > 1 && <Button label={t("back")} variant="glass" onPress={back} style={{ flex: 1 }} />}
            {step < confirmStep ? (
              <Button
                label={
                  d.kind === "tour" && step === 1
                    ? t("next")
                    : step === carStep - 1
                      ? t("next_car")
                      : t("next_confirm")
                }
                variant="gold"
                onPress={next}
                style={{ flex: 2 }}
              />
            ) : canPay ? (
              <>
                <Button label={t("send_enquiry")} variant="glass" onPress={onEnquiry} disabled={busy !== null} style={{ flex: 1 }} />
                <Button
                  label={paymentChoice === "advance"
                    ? `Pay 25% Advance ${formatCurrency(Math.round((fare ?? 0) * 0.25))}`
                    : `Pay Full ${formatCurrency(fare)}`}
                  variant="gold"
                  onPress={onPay}
                  style={{ flex: 1.35 }}
                />
              </>
            ) : (
              <Button label="Book Now" variant="gold" onPress={onEnquiry} style={{ flex: 2 }} />
            )}
          </>
        )}
      </BottomBar>
    </View>
  );
}

const s = StyleSheet.create({
  hero: {
    borderRadius: 22,
    padding: 16,
    overflow: "hidden",
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 5,
  },
  heroGlow: { position: "absolute", width: 150, height: 150, borderRadius: 75, backgroundColor: "rgba(33,165,232,0.18)", right: -45, top: -45 },
  heroTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  back: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.14)", borderWidth: 1, borderColor: "rgba(255,255,255,0.24)" },
  eyebrowPill: { backgroundColor: "rgba(255,184,0,0.16)", borderWidth: 1, borderColor: "rgba(255,184,0,0.4)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.4, color: colors.gold },
  h1: { marginTop: 12, fontFamily: fonts.heading, fontSize: 27, color: "#FFFFFF" },
  form: { marginTop: 18, gap: 14 },
  tourName: { fontFamily: fonts.bold, fontSize: 16, color: colors.deepNavy },
  tourSub: { marginTop: 2, fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.textMuted },
  fare: { padding: 16, gap: 4, backgroundColor: "#EBF3FF", borderColor: "#C7DAFF" },
  fareLabel: { fontFamily: fonts.bold, fontSize: 12, color: colors.royalBlue },
  fareValue: { fontFamily: fonts.heading, fontSize: 24, color: colors.deepNavy },
  paymentOptions: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  paymentOption: { flex: 1, padding: 12, gap: 7 },
  payOption: { borderColor: colors.royalBlue, borderWidth: 1.5, backgroundColor: "#F2F7FF" },
  paymentOptionHeading: { flexDirection: "row", alignItems: "center", gap: 6 },
  paymentOptionTitle: { fontFamily: fonts.bold, fontSize: 13, color: colors.deepNavy },
  paymentOptionText: { fontFamily: fonts.body, fontSize: 11, lineHeight: 16, color: colors.textMuted },
  paymentSelected: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.success, marginTop: 2 },
  paymentNote: { fontFamily: fonts.body, fontSize: 11.5, lineHeight: 16, color: colors.textMuted },
  error: { position: "absolute", bottom: "100%", marginBottom: 16, left: 0, right: 0, textAlign: "center", fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 17, color: colors.danger, backgroundColor: "#FEF3F2", borderWidth: 1, borderColor: "#FECDCA", paddingVertical: 8, paddingHorizontal: 12, borderRadius: 12, overflow: "hidden" },
  terms: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18, color: colors.textMuted },
});
