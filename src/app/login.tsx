import { useState } from "react";
import { ActivityIndicator, Image, ImageBackground, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "../components/Button";
import { FadeInView } from "../components/Motion";
import { Field, Segmented } from "../components/Form";
import { AuthError, useAuth, validatePassword } from "../lib/auth";
import { REQUIRE_LOGIN } from "../lib/authConfig";
import { cleanIndianMobile } from "../lib/booking";
import { useT } from "../lib/i18n";
import { useLightStatusBar } from "../lib/statusBar";
import { colors } from "../theme/colors";
import { fonts } from "../theme/fonts";

type Mode = "in" | "up" | "forgot" | "reset";
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HERO_IMAGE = require("../../assets/site/Destinations-Vizag-local-taxi-services-bshtaxiservices.webp");

export default function Login() {
  const { t } = useT();
  const auth = useAuth();
  const insets = useSafeAreaInsets();
  useLightStatusBar();

  const [mode, setMode] = useState<Mode>("in");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const done = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const fail = (e: unknown) => setError(e instanceof AuthError ? e.message : "Something went wrong. Please try again.");
  const go = (m: Mode, keepInfo = false) => { setMode(m); setError(null); if (!keepInfo) setInfo(null); setPassword(""); setConfirm(""); };

  async function run(task: () => Promise<void>) {
    setError(null); setInfo(null); setBusy(true);
    try { await task(); } catch (e) { fail(e); } finally { setBusy(false); }
  }

  const signIn = () => {
    if (!identifier.trim() || !password) return setError(!identifier.trim() ? t("need_identifier") : t("need_fields"));
    return run(async () => { await auth.signIn(identifier, password); done(); });
  };

  const signUp = () => {
    if (name.trim().length < 2) return setError(t("need_name"));
    if (!cleanIndianMobile(phone)) return setError(t("v_mobile"));
    if (!EMAIL_RE.test(email.trim())) return setError(t("need_email"));
    const weak = validatePassword(password);
    if (weak) return setError(weak);
    if (password !== confirm) return setError(t("pw_mismatch"));
    return run(async () => {
      await auth.signUp({ name, phone: cleanIndianMobile(phone) as string, email, password, confirmPassword: confirm });
      done();
    });
  };

  const sendCode = () => {
    if (!EMAIL_RE.test(email.trim())) return setError(t("need_email"));
    return run(async () => { await auth.requestPasswordReset(email); setMode("reset"); setInfo(t("code_sent")); });
  };

  const resetPassword = () => {
    if (!/^\d{6}$/.test(code.trim())) return setError(t("need_code"));
    const weak = validatePassword(password);
    if (weak) return setError(weak);
    if (password !== confirm) return setError(t("pw_mismatch"));
    return run(async () => {
      await auth.confirmPasswordReset(email, code, password);
      setIdentifier(email.trim()); setCode(""); setPassword(""); setConfirm("");
      setMode("in"); setInfo(t("pw_reset_done"));
    });
  };

  const forgotOrReset = mode === "forgot" || mode === "reset";

  return (
    <View style={s.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={s.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {/* ---------- Top Deep Navy Scenic Hero ---------- */}
          <View style={s.heroContainer}>
            <ImageBackground source={HERO_IMAGE} style={s.heroBg} resizeMode="cover">
              <LinearGradient
                colors={["rgba(8,43,89,0.95)", "rgba(8,43,89,0.82)", "rgba(8,43,89,0.45)"]}
                start={{ x: 0, y: 0.2 }}
                end={{ x: 1, y: 0.8 }}
                style={StyleSheet.absoluteFill}
              />
              <View style={[s.heroInner, { paddingTop: insets.top + 10 }]}>
                <View style={s.topRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t("back")}
                    onPress={done}
                    style={s.backBtn}
                  >
                    <Ionicons name="chevron-back" size={21} color="#FFFFFF" />
                  </Pressable>
                  <Image
                    source={require("../../assets/images/logo-on-dark.webp")}
                    style={s.logo}
                    resizeMode="contain"
                    accessibilityLabel="BSH Taxi Services"
                  />
                  <View style={s.eyebrowPill}>
                    <Text style={s.eyebrow}>ACCOUNT</Text>
                  </View>
                </View>

                <FadeInView delay={40} distance={10}>
                  <Text style={s.heroTitle}>
                    {forgotOrReset ? t("reset_pw") : (
                      <>
                        {"Welcome to "}
                        <Text style={s.heroTitleGold}>BSH Taxi</Text>
                      </>
                    )}
                  </Text>
                  <Text style={s.sub}>
                    {forgotOrReset ? (mode === "forgot" ? t("enter_email") : t("code_sent")) : t("login_sub")}
                  </Text>
                </FadeInView>
              </View>
            </ImageBackground>

            {/* ---------- Floating White Auth Card ---------- */}
            <FadeInView delay={110} distance={16}>
              <View style={s.authCard}>
                {!forgotOrReset && (
                  <Segmented
                    options={[{ value: "in", label: t("sign_in") }, { value: "up", label: t("create_account") }]}
                    value={mode as "in" | "up"}
                    onChange={(m) => go(m)}
                  />
                )}

                {mode === "up" && (
                  <View style={s.fields}>
                    <Field label={t("lbl_fullname")} value={name} onChangeText={setName} placeholder={t("ph_name")} />
                    <Field label={t("lbl_mobile")} value={phone} onChangeText={setPhone} placeholder={t("ph_mobile")} keyboardType="phone-pad" autoCapitalize="none" />
                    <Field label="Email" value={email} onChangeText={setEmail} placeholder="name@example.com" keyboardType="email-address" autoCapitalize="none" />
                    <Field label={t("lbl_password")} value={password} onChangeText={setPassword} placeholder="••••••••" autoCapitalize="none" secure />
                    <Field label={t("lbl_confirm_pw")} value={confirm} onChangeText={setConfirm} placeholder="••••••••" autoCapitalize="none" secure />
                    <Text style={s.hint}>{t("pw_rules")}</Text>
                  </View>
                )}

                {mode === "in" && (
                  <View style={s.fields}>
                    <Field label={t("lbl_identifier")} value={identifier} onChangeText={setIdentifier} placeholder="name@example.com / 98XXXXXXXX" keyboardType="email-address" autoCapitalize="none" />
                    <Field label={t("lbl_password")} value={password} onChangeText={setPassword} placeholder="••••••••" autoCapitalize="none" secure />
                  </View>
                )}

                {mode === "forgot" && (
                  <View style={s.fields}>
                    <Field label="Email" value={email} onChangeText={setEmail} placeholder="name@example.com" keyboardType="email-address" autoCapitalize="none" />
                  </View>
                )}

                {mode === "reset" && (
                  <View style={s.fields}>
                    <Field label={t("lbl_reset_code")} value={code} onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))} placeholder="123456" keyboardType="number-pad" autoCapitalize="none" />
                    <Field label={t("lbl_new_pw")} value={password} onChangeText={setPassword} placeholder="••••••••" autoCapitalize="none" secure />
                    <Field label={t("lbl_confirm_pw")} value={confirm} onChangeText={setConfirm} placeholder="••••••••" autoCapitalize="none" secure />
                    <Text style={s.hint}>{t("pw_rules")}</Text>
                  </View>
                )}

                {error ? (
                  <View style={s.errorBox}>
                    <Ionicons name="alert-circle" size={17} color={colors.danger} />
                    <Text accessibilityRole="alert" style={s.error}>{error}</Text>
                  </View>
                ) : null}

                {info ? (
                  <View style={s.infoBox}>
                    <Ionicons name="checkmark-circle" size={17} color={colors.success} />
                    <Text style={s.info}>{info}</Text>
                  </View>
                ) : null}

                {busy ? (
                  <ActivityIndicator color={colors.royalBlue} style={{ minHeight: 50 }} />
                ) : (
                  <View style={{ gap: 10 }}>
                    {mode === "in" && <Button label={t("sign_in")} variant="gold" onPress={signIn} />}
                    {mode === "up" && <Button label={t("create_account")} variant="gold" onPress={signUp} />}
                    {mode === "forgot" && <Button label={t("send_code")} variant="gold" onPress={sendCode} />}
                    {mode === "reset" && <Button label={t("reset_pw")} variant="gold" onPress={resetPassword} />}
                    {mode === "in" && <Button label={t("forgot_pw")} variant="outline" onPress={() => go("forgot")} />}
                    {forgotOrReset && <Button label={t("back_to_signin")} variant="outline" onPress={() => go("in")} />}
                  </View>
                )}
              </View>
            </FadeInView>
          </View>

          {/* ---------- Trust Badges ---------- */}
          <View style={s.trustBar}>
            <View style={s.trustItem}>
              <Ionicons name="shield-checkmark" size={14} color={colors.success} />
              <Text style={s.trustText}>Saved Trips</Text>
            </View>
            <View style={s.trustDivider} />
            <View style={s.trustItem}>
              <Ionicons name="flash" size={14} color={colors.gold} />
              <Text style={s.trustText}>Fast Checkout</Text>
            </View>
            <View style={s.trustDivider} />
            <View style={s.trustItem}>
              <Ionicons name="time-outline" size={14} color={colors.success} />
              <Text style={s.trustText}>24/7 Support</Text>
            </View>
          </View>

          {!forgotOrReset && (
            <View style={{ paddingHorizontal: 14, marginTop: 6 }}>
              <Button label={REQUIRE_LOGIN ? t("back") : t("continue_guest")} variant="glass" onPress={done} />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  scrollContent: { paddingBottom: 34 },

  heroContainer: { marginBottom: 12 },
  heroBg: { minHeight: 215, backgroundColor: colors.deepNavy },
  heroInner: { paddingHorizontal: 16, paddingBottom: 52 },
  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.24)",
    alignItems: "center",
    justifyContent: "center",
  },
  logo: { width: 136, height: 36, flexShrink: 1 },
  eyebrowPill: {
    backgroundColor: "rgba(255,184,0,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,184,0,0.4)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.2, color: colors.gold },
  heroTitle: { marginTop: 14, fontFamily: fonts.heading, fontSize: 30, lineHeight: 35, color: "#FFFFFF" },
  heroTitleGold: { color: colors.gold },
  sub: { marginTop: 5, fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: "#D4E3FA" },

  authCard: {
    marginTop: -34,
    marginHorizontal: 14,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E3ECF7",
    padding: 16,
    gap: 14,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.11,
    shadowRadius: 14,
    elevation: 5,
  },
  fields: { gap: 12 },
  hint: { fontFamily: fonts.body, fontSize: 12, lineHeight: 17, color: colors.textMuted },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FEF3F2",
    borderWidth: 1,
    borderColor: "#FECDCA",
    borderRadius: 12,
    padding: 10,
  },
  error: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, color: colors.danger },
  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#E8F8F0",
    borderWidth: 1,
    borderColor: "#CEF0DF",
    borderRadius: 12,
    padding: 10,
  },
  info: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, color: colors.success },

  trustBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 14,
    paddingVertical: 10,
  },
  trustItem: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5 },
  trustText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.deepNavy },
  trustDivider: { width: 1, height: 14, backgroundColor: "#D8E2F0" },
});
