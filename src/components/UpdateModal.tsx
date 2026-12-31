import { ActivityIndicator, Modal, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import type { StoreUpdateInfo } from "../lib/appUpdate";
import { colors } from "../theme/colors";
import { fonts } from "../theme/fonts";

export type UpdateModalProps =
  | {
      visible: boolean;
      kind: "store";
      info: StoreUpdateInfo;
      busy?: boolean;
      error?: string;
      onUpdate: () => void;
      onDismiss: () => void;
    }
  | {
      visible: boolean;
      kind: "ota";
      readyToRestart: boolean;
      busy?: boolean;
      error?: string;
      onUpdate: () => void;
      onDismiss: () => void;
    };

export function UpdateModal(props: UpdateModalProps) {
  const { visible, busy = false, error, onUpdate, onDismiss } = props;
  const isStore = props.kind === "store";
  const forceUpdate = isStore ? props.info.forceUpdate : false;

  const title = isStore
    ? props.info.title
    : props.readyToRestart
      ? "Update Ready to Install"
      : "New Update Available";

  const message = isStore
    ? props.info.message
    : props.readyToRestart
      ? "The latest improvements have been downloaded. Restart now to apply the update."
      : "A quick update for BSH Taxi Services is ready with improvements and fixes.";

  const buttonLabel = isStore
    ? "Update Now"
    : props.readyToRestart
      ? "Restart & Update"
      : busy
        ? "Downloading…"
        : "Update Now";

  const notes = isStore ? props.info.releaseNotes : [];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => {
        if (!forceUpdate && !busy) onDismiss();
      }}
    >
      <View style={s.overlay}>
        <View style={s.card}>
          <LinearGradient
            colors={[colors.deepNavy, colors.royalBlue]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.hero}
          >
            {!forceUpdate && !busy ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close update popup"
                onPress={onDismiss}
                hitSlop={10}
                style={s.closeBtn}
              >
                <Ionicons name="close" size={18} color="#FFFFFF" />
              </Pressable>
            ) : null}

            <View style={s.iconBadge}>
              <Ionicons
                name={isStore ? "cloud-download" : "sparkles"}
                size={28}
                color={colors.deepNavy}
              />
            </View>

            <Text style={s.heroTitle}>{title}</Text>

            {isStore ? (
              props.info.isVersionCode || !props.info.latestVersion ? (
                <View style={s.versionPill}>
                  <Ionicons name="logo-google-playstore" size={13} color={colors.gold} />
                  <Text style={[s.versionText, s.versionNew]}>
                    New version on Google Play
                  </Text>
                </View>
              ) : (
                <View style={s.versionPill}>
                  <Text style={s.versionText}>v{props.info.currentVersion}</Text>
                  <Ionicons name="arrow-forward" size={12} color={colors.gold} />
                  <Text style={[s.versionText, s.versionNew]}>v{props.info.latestVersion}</Text>
                </View>
              )
            ) : (
              <View style={s.versionPill}>
                <Ionicons name="checkmark-circle" size={13} color={colors.gold} />
                <Text style={[s.versionText, s.versionNew]}>
                  {props.readyToRestart ? "Ready to apply" : "Quick in-app update"}
                </Text>
              </View>
            )}
          </LinearGradient>

          <View style={s.body}>
            <Text style={s.message}>{message}</Text>

            {notes.length > 0 ? (
              <View style={s.notesBox}>
                <Text style={s.notesHeading}>What&apos;s new</Text>
                {notes.map((note, idx) => (
                  <View key={`${idx}-${note}`} style={s.noteRow}>
                    <Ionicons name="checkmark-circle" size={15} color={colors.success} />
                    <Text style={s.noteText}>{note}</Text>
                  </View>
                ))}
              </View>
            ) : null}

            {error ? <Text style={s.errorText}>{error}</Text> : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={buttonLabel}
              disabled={busy}
              onPress={onUpdate}
              style={({ pressed }) => [
                s.primaryBtn,
                busy && { opacity: 0.78 },
                pressed && !busy && { opacity: 0.9, transform: [{ scale: 0.99 }] },
              ]}
            >
              {busy ? (
                <ActivityIndicator size="small" color={colors.deepNavy} />
              ) : (
                <Ionicons
                  name={isStore ? (Platform.OS === "android" ? "logo-google-playstore" : "download-outline") : "refresh"}
                  size={18}
                  color={colors.deepNavy}
                />
              )}
              <Text style={s.primaryBtnText}>{buttonLabel}</Text>
            </Pressable>

            {!forceUpdate ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Later"
                disabled={busy}
                onPress={onDismiss}
                style={({ pressed }) => [s.laterBtn, pressed && { opacity: 0.65 }]}
              >
                <Text style={s.laterText}>Later</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(6, 15, 36, 0.62)",
    alignItems: "center",
    justifyContent: "center",
    padding: 22,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    overflow: "hidden",
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 10,
  },
  hero: {
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: "center",
    gap: 10,
  },
  closeBtn: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  iconBadge: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },
  heroTitle: {
    fontFamily: fonts.heading,
    fontSize: 21,
    lineHeight: 26,
    color: "#FFFFFF",
    textAlign: "center",
  },
  versionPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.22)",
  },
  versionText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: "#DCE8FF",
  },
  versionNew: {
    fontFamily: fonts.bold,
    color: colors.gold,
  },
  body: {
    padding: 20,
    gap: 12,
  },
  message: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
    color: "#475569",
    textAlign: "center",
  },
  notesBox: {
    backgroundColor: "#F4F8FF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#DCE6F5",
    padding: 12,
    gap: 7,
  },
  notesHeading: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.deepNavy,
    marginBottom: 1,
  },
  noteRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  noteText: {
    flex: 1,
    fontFamily: fonts.body,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.deepNavy,
  },
  errorText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.danger,
    textAlign: "center",
  },
  primaryBtn: {
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.gold,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 2,
    shadowColor: colors.gold,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryBtnText: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.deepNavy,
  },
  laterBtn: {
    paddingVertical: 6,
    alignItems: "center",
  },
  laterText: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    color: "#64748B",
  },
});
