import { useCallback, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { Screen } from "../../components/Screen";
import { GlassCard } from "../../components/GlassCard";
import { Button } from "../../components/Button";
import { FadeInView, ScalePressable } from "../../components/Motion";
import { Field, Segmented } from "../../components/Form";
import { LocationField } from "../../components/Search";
import { callSupport, whatsappSupport } from "../../lib/contact";
import { AuthError, useAuth } from "../../lib/auth";
import { useT, type Key } from "../../lib/i18n";
import { setSavedPlaces, syncSavedPlaces } from "../../lib/prefs";
import { popularPickup } from "../../data/site";
import { SUPPORT_PHONE_DISPLAY } from "../../data/bookingConfig";
import { colors } from "../../theme/colors";
import { fonts } from "../../theme/fonts";

type IconName = keyof typeof Ionicons.glyphMap;

const QUICK_LINKS: { titleKey: Key; subtitleKey: Key; icon: IconName; bg: string; border: string; iconColor: string; action: () => void }[] = [
  { titleKey: "qa_bookings", subtitleKey: "qa_bookings_sub", icon: "receipt-outline", bg: "#EBF3FF", border: "#D6E5FC", iconColor: colors.royalBlue, action: () => router.push("/bookings") },
  { titleKey: "qa_offers", subtitleKey: "qa_offers_sub", icon: "pricetag-outline", bg: "#FFF4DB", border: "#FCE5AE", iconColor: "#E89600", action: () => router.push("/offers") },
  { titleKey: "qa_fleet", subtitleKey: "qa_fleet_sub", icon: "car-sport-outline", bg: "#E8F8F0", border: "#CEF0DF", iconColor: colors.success, action: () => router.push("/fleet") },
  { titleKey: "qa_explore", subtitleKey: "qa_explore_sub", icon: "compass-outline", bg: "#F1EEFF", border: "#E0DAFC", iconColor: "#5E4AE3", action: () => router.push("/explore") },
];

const INFO_LINKS: { titleKey: Key; subtitleKey: Key; icon: IconName; href: string }[] = [
  { titleKey: "info_about", subtitleKey: "info_about_sub", icon: "information-circle-outline", href: "/about" },
  { titleKey: "info_contact", subtitleKey: "info_contact_sub", icon: "call-outline", href: "/contact" },
  { titleKey: "info_reviews", subtitleKey: "info_reviews_sub", icon: "star-outline", href: "/reviews" },
  { titleKey: "info_privacy", subtitleKey: "info_privacy_sub", icon: "shield-checkmark-outline", href: "/legal?type=privacy" },
  { titleKey: "info_terms", subtitleKey: "info_terms_sub", icon: "document-text-outline", href: "/legal?type=terms" },
];

function initials(name: string, email: string) {
  const value = (name || email || "G").trim();
  return value.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

export default function Profile() {
  const { t, lang, setLang } = useT();
  const { user, signOut, deleteAccount } = useAuth();
  const [home, setHome] = useState("");
  const [office, setOffice] = useState("");
  const [savedMsg, setSavedMsg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletePw, setDeletePw] = useState("");

  useFocusEffect(useCallback(() => {
    let active = true;
    syncSavedPlaces().then((p) => {
      if (active) { setHome(p.home); setOffice(p.office); }
    }).catch(() => {});
    return () => { active = false; };
  }, [user]));

  async function savePlaces() {
    setSaving(true);
    try {
      await setSavedPlaces(
        { home: home.trim(), office: office.trim() },
        user ? { name: user.name, email: user.email } : undefined,
      );
      setSavedMsg(true);
      setTimeout(() => setSavedMsg(false), 2200);
    } catch {
      Alert.alert("Could not save addresses", "Please try again.");
    } finally {
      setSaving(false);
    }
  }

  function confirmSignOut() {
    Alert.alert("Sign out?", "You can sign in again to access your account.", [
      { text: t("cancel"), style: "cancel" },
      { text: t("sign_out"), style: "destructive", onPress: () => { void signOut(); } },
    ]);
  }

  function confirmDelete() {
    if (!deletePw) return Alert.alert("Enter your password", "We need your password to delete your account.");
    Alert.alert(t("delete_title"), t("delete_body"), [
      { text: t("cancel"), style: "cancel" },
      { text: t("delete"), style: "destructive", onPress: async () => {
        try { await deleteAccount(deletePw); }
        catch (e) { Alert.alert(e instanceof AuthError ? e.message : "Something went wrong. Please try again."); }
      } },
    ]);
  }

  return (
    <Screen>
      <FadeInView duration={340} distance={10}>
        <LinearGradient colors={[colors.deepNavy, "#0B3A75"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.hero}>
        <View pointerEvents="none" style={s.heroGlow} />
        <View style={s.heroTop}>
          <View style={s.eyebrowPill}>
            <Text style={s.eyebrow}>BSH TAXI SERVICES</Text>
          </View>
          {user ? (
            <View style={s.memberTag}>
              <Ionicons name="shield-checkmark" size={12} color={colors.success} />
              <Text style={s.memberText}>{t("signed_in_badge")}</Text>
            </View>
          ) : null}
        </View>

        {user ? (
          <View style={s.heroUserRow}>
            <View style={s.avatar}><Text style={s.initial}>{initials(user.name, user.email)}</Text></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.name}>{user.name || "BSH Taxi customer"}</Text>
              <Text style={s.mail}>{user.email}</Text>
              {user.phone ? <Text style={s.mail}>{user.phone}</Text> : null}
            </View>
            <Pressable accessibilityRole="button" onPress={confirmSignOut} style={s.signOutPill}>
              <Text style={s.signOutText}>{t("sign_out")}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={{ gap: 10, marginTop: 10 }}>
            <Text style={s.title}>{t("profile_title")}</Text>
            <Text style={s.subtitle}>{t("profile_subtitle")}</Text>
            <Button label={t("sign_in")} variant="gold" onPress={() => router.push("/login")} style={{ marginTop: 4 }} />
          </View>
        )}
        </LinearGradient>
      </FadeInView>

      <View style={s.sectionHead}>
        <Text style={s.sectionTitle}>{t("quick_access")}</Text>
        <Text style={s.sectionHint}>{t("quick_access_hint")}</Text>
      </View>
      <View style={s.quickGrid}>
        {QUICK_LINKS.map((item, idx) => (
          <FadeInView key={item.titleKey} delay={70 + idx * 55} distance={12} style={s.quickCell}>
            <ScalePressable accessibilityLabel={t(item.titleKey)} onPress={item.action}>
              <View style={[s.quickCard, { backgroundColor: item.bg, borderColor: item.border }]}>
                <Ionicons name={item.icon} size={23} color={item.iconColor} />
                <Text style={s.quickTitle}>{t(item.titleKey)}</Text>
                <Text style={s.quickSub}>{t(item.subtitleKey)}</Text>
                <View style={s.quickArrow}><Ionicons name="arrow-forward" size={14} color={colors.deepNavy} /></View>
              </View>
            </ScalePressable>
          </FadeInView>
        ))}
      </View>

      <View style={s.sectionHead}>
        <Text style={s.sectionTitle}>Ride Sharing</Text>
        <Text style={s.sectionHint}>Manage your creator profile, shared trips and requests</Text>
      </View>
      <GlassCard style={s.linkCard}>
        <Pressable accessibilityRole="button" onPress={() => router.push("/ride-sharing/creator")} style={s.infoLink}>
          <View style={[s.infoIcon, { backgroundColor: "#E8F8F0" }]}><Ionicons name="speedometer-outline" size={19} color="#059669" /></View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.linkTitle}>Ride Creator Dashboard</Text>
            <Text style={s.linkSub}>Vehicle profile, passenger requests & earnings</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push("/ride-sharing/my-trips")} style={[s.infoLink, s.linkBorder]}>
          <View style={s.infoIcon}><Ionicons name="people-outline" size={19} color={colors.royalBlue} /></View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.linkTitle}>My Shared Trips</Text>
            <Text style={s.linkSub}>Created, joined, pending & completed shared rides</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push("/ride-sharing/notifications")} style={[s.infoLink, s.linkBorder]}>
          <View style={[s.infoIcon, { backgroundColor: "#FFF4DB" }]}><Ionicons name="notifications-outline" size={19} color="#D97706" /></View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.linkTitle}>Ride Sharing Alerts</Text>
            <Text style={s.linkSub}>Join requests, approvals & cancellation updates</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </Pressable>
      </GlassCard>

      <View style={s.sectionHead}>
        <Text style={s.sectionTitle}>{t("saved_addresses")}</Text>
        <Text style={s.sectionHint}>{t("saved_addresses_hint")}</Text>
      </View>
      <GlassCard style={s.card}>
        <View style={s.fieldHeading}><View style={s.addressIcon}><Ionicons name="home-outline" size={17} color={colors.royalBlue} /></View><Text style={s.fieldTitle}>{t("home_address")}</Text></View>
        <LocationField label="" value={home} onChangeText={setHome} placeholder={t("ph_home_addr")} popular={popularPickup} limitToVizag />
        <View style={s.fieldHeading}><View style={s.addressIcon}><Ionicons name="briefcase-outline" size={17} color={colors.royalBlue} /></View><Text style={s.fieldTitle}>{t("office_address")}</Text></View>
        <LocationField label="" value={office} onChangeText={setOffice} placeholder={t("ph_office_addr")} popular={popularPickup} limitToVizag />
        <Button label={saving ? t("saving") : savedMsg ? t("addresses_saved") : t("save_addresses")} variant="primary" onPress={savePlaces} disabled={saving} />
        <Text style={s.helper}>{t("saved_addr_note")}</Text>
      </GlassCard>

      <View style={s.sectionHead}>
        <Text style={s.sectionTitle}>{t("app_preferences")}</Text>
        <Text style={s.sectionHint}>{t("app_preferences_hint")}</Text>
      </View>
      <GlassCard style={s.card}>
        <View style={s.preferenceHead}>
          <View style={s.preferenceIcon}><Ionicons name="language-outline" size={19} color={colors.royalBlue} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.fieldTitle}>{t("app_language")}</Text>
            <Text style={s.helper}>{t("language_hint")}</Text>
          </View>
        </View>
        <Segmented
          options={[
            { value: "en", label: t("language_english") },
            { value: "te", label: t("language_telugu") },
            { value: "hi", label: t("language_hindi") },
          ]}
          value={lang}
          onChange={setLang}
        />
      </GlassCard>

      <View style={s.sectionHead}>
        <Text style={s.sectionTitle}>{t("help_support")}</Text>
        <Text style={s.sectionHint}>{t("support_here")}</Text>
      </View>
      <GlassCard style={s.supportCard}>
        <View style={s.supportTop}>
          <View style={s.supportIcon}><Ionicons name="headset" size={23} color={colors.royalBlue} /></View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={s.cardTitle}>{t("support_247_title")}</Text>
            <Text style={s.copy}>{t("support_247_sub")}</Text>
            <Text style={s.phone}>{SUPPORT_PHONE_DISPLAY}</Text>
          </View>
        </View>
        <View style={s.supportActions}>
          <Button label={t("call_us")} variant="primary" onPress={callSupport} style={{ flex: 1 }} />
          <Button label={t("whatsapp")} variant="success" onPress={() => whatsappSupport()} style={{ flex: 1 }} />
        </View>
      </GlassCard>

      <View style={s.sectionHead}>
        <Text style={s.sectionTitle}>{t("information")}</Text>
        <Text style={s.sectionHint}>{t("company_policies")}</Text>
      </View>
      <GlassCard style={s.linkCard}>
        {INFO_LINKS.map((item, index) => (
          <Pressable key={item.titleKey} accessibilityRole="button" onPress={() => router.push(item.href as never)} style={[s.infoLink, index > 0 && s.linkBorder]}>
            <View style={s.infoIcon}><Ionicons name={item.icon} size={19} color={colors.royalBlue} /></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.linkTitle}>{t(item.titleKey)}</Text>
              <Text style={s.linkSub}>{t(item.subtitleKey)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>
        ))}
      </GlassCard>

      {user ? (
        <View style={s.dangerArea}>
          <Text style={s.dangerTitle}>{t("account_management")}</Text>
          <Text style={s.helper}>{t("account_mgmt_hint")}</Text>
          {deleting ? (
            <>
              <Field label={t("lbl_password")} value={deletePw} onChangeText={setDeletePw} placeholder="••••••••" autoCapitalize="none" secure />
              <Button label={t("delete")} variant="outline" onPress={confirmDelete} />
              <Button label={t("cancel")} variant="glass" onPress={() => { setDeleting(false); setDeletePw(""); }} />
            </>
          ) : (
            <Button label={t("delete_account")} variant="outline" onPress={() => setDeleting(true)} />
          )}
        </View>
      ) : null}

      <Text style={s.footer}>BSH Taxi Services · Visakhapatnam{"\n"}Travel comfortably. Travel confidently.</Text>
    </Screen>
  );
}

const s = StyleSheet.create({
  hero: {
    borderRadius: 22,
    padding: 18,
    marginBottom: 4,
    overflow: "hidden",
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 14,
    elevation: 5,
  },
  heroGlow: { position: "absolute", width: 150, height: 150, borderRadius: 75, backgroundColor: "rgba(33,165,232,0.18)", right: -45, top: -45 },
  heroTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  eyebrowPill: { backgroundColor: "rgba(255,184,0,0.16)", borderWidth: 1, borderColor: "rgba(255,184,0,0.4)", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.4, color: colors.gold },
  memberTag: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 20, backgroundColor: "rgba(22,167,101,0.18)" },
  memberText: { fontFamily: fonts.bold, fontSize: 10.5, color: "#D1FAE5" },
  heroUserRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 14 },
  avatar: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.royalBlue, borderWidth: 2, borderColor: "rgba(255,255,255,0.4)", alignItems: "center", justifyContent: "center" },
  initial: { fontFamily: fonts.heading, fontSize: 22, color: "#FFFFFF" },
  name: { fontFamily: fonts.heading, fontSize: 19, color: "#FFFFFF" },
  mail: { fontFamily: fonts.body, fontSize: 12.5, color: "#D4E3FA" },
  signOutPill: { backgroundColor: "rgba(255,255,255,0.16)", borderWidth: 1, borderColor: "rgba(255,255,255,0.28)", borderRadius: 18, paddingHorizontal: 12, paddingVertical: 7 },
  signOutText: { fontFamily: fonts.bold, fontSize: 12, color: "#FFFFFF" },
  title: { fontFamily: fonts.heading, fontSize: 28, color: "#FFFFFF" },
  subtitle: { fontFamily: fonts.body, fontSize: 13, color: "#D4E3FA" },

  cardTitle: { fontFamily: fonts.bold, fontSize: 16.5, color: colors.deepNavy },
  copy: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textMuted },
  sectionHead: { marginTop: 22, marginBottom: 10, gap: 2 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.deepNavy },
  sectionHint: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted },
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  quickCell: { width: "48.5%" },
  quickCard: { minHeight: 138, borderRadius: 18, borderWidth: 1, padding: 13, gap: 4 },
  quickTitle: { marginTop: 5, fontFamily: fonts.bold, fontSize: 14.5, color: colors.deepNavy },
  quickSub: { fontFamily: fonts.body, fontSize: 11.5, lineHeight: 16, color: colors.textMuted },
  quickArrow: { marginTop: "auto", alignSelf: "flex-end", width: 26, height: 26, borderRadius: 13, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  card: { padding: 16, gap: 12 },
  fieldHeading: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  addressIcon: { width: 29, height: 29, borderRadius: 9, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
  fieldTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.deepNavy },
  helper: { fontFamily: fonts.body, fontSize: 11.5, lineHeight: 17, color: colors.textMuted },
  preferenceHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  preferenceIcon: { width: 40, height: 40, borderRadius: 13, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
  supportCard: { padding: 16, gap: 14 },
  supportTop: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  supportIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
  phone: { marginTop: 4, fontFamily: fonts.heading, fontSize: 19, color: colors.deepNavy },
  supportActions: { flexDirection: "row", gap: 9 },
  linkCard: { paddingHorizontal: 14 },
  infoLink: { minHeight: 62, flexDirection: "row", alignItems: "center", gap: 11 },
  linkBorder: { borderTopWidth: 1, borderTopColor: colors.divider },
  infoIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
  linkTitle: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  linkSub: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textMuted },
  dangerArea: { marginTop: 22, padding: 16, borderWidth: 1, borderColor: "#FEE4E2", borderRadius: 18, gap: 10, backgroundColor: "#FFFBFA" },
  dangerTitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.danger },
  footer: { marginTop: 24, marginBottom: 10, textAlign: "center", fontFamily: fonts.body, fontSize: 11, lineHeight: 18, color: colors.textMuted },
});
