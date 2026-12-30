import * as Application from "expo-application";
import Constants from "expo-constants";
import { Linking, Platform } from "react-native";
import { API_BASE, COMPANY_KEY } from "./api";

const ANDROID_PACKAGE = Constants.expoConfig?.android?.package || "com.bshtaxiservices.app";
const DEFAULT_PLAY_STORE_URL = `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;

export type StoreUpdateInfo = {
  currentVersion: string;
  latestVersion: string;
  forceUpdate: boolean;
  title: string;
  message: string;
  releaseNotes: string[];
  storeUrl: string;
};

type RawUpdateConfig = {
  latestVersion?: string;
  latest_version?: string;
  version?: string;
  minVersion?: string;
  min_version?: string;
  forceUpdate?: boolean;
  force_update?: boolean;
  title?: string;
  message?: string;
  releaseNotes?: string[] | string;
  release_notes?: string[] | string;
  storeUrl?: string;
  store_url?: string;
  androidUrl?: string;
  android_url?: string;
  iosUrl?: string;
  ios_url?: string;
  apkUrl?: string;
  apk_url?: string;
  android?: Partial<RawUpdateConfig>;
  ios?: Partial<RawUpdateConfig>;
  data?: RawUpdateConfig;
};

/**
 * Returns the running app version (native build version on standalone builds,
 * falling back to app.json version in Expo Go / web).
 */
export function getCurrentAppVersion(): string {
  // In Expo Go, Application.nativeApplicationVersion reports Expo Go's version.
  if (Constants.appOwnership === "expo") {
    return Constants.expoConfig?.version || "0.0.0";
  }
  return Application.nativeApplicationVersion || Constants.expoConfig?.version || "0.0.0";
}

function parseVersion(raw: string): number[] {
  const cleaned = raw.trim().replace(/^v/i, "").split("-")[0] || "0";
  return cleaned.split(".").map((part) => {
    const n = Number.parseInt(part, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  });
}

/** Returns 1 if a > b, -1 if a < b, 0 if equal. */
export function compareVersions(a: string, b: string): number {
  const pa = parseVersion(a);
  const pb = parseVersion(b);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va > vb) return 1;
    if (va < vb) return -1;
  }
  return 0;
}

function normalizeNotes(notes?: string[] | string): string[] {
  if (!notes) return [];
  if (Array.isArray(notes)) {
    return notes.map((n) => String(n).trim()).filter(Boolean).slice(0, 5);
  }
  return notes
    .split(/\r?\n|;/)
    .map((n) => n.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 5);
}

function resolveUpdateUrl(cfg: RawUpdateConfig): string {
  const explicit =
    Platform.OS === "android"
      ? cfg.androidUrl || cfg.android_url || cfg.apkUrl || cfg.apk_url || cfg.storeUrl || cfg.store_url
      : Platform.OS === "ios"
        ? cfg.iosUrl || cfg.ios_url || cfg.storeUrl || cfg.store_url
        : cfg.storeUrl || cfg.store_url;
  if (explicit && /^https?:\/\/|^market:\/\/|^itms-apps:\/\//i.test(explicit.trim())) {
    return explicit.trim();
  }
  return Platform.OS === "android" ? DEFAULT_PLAY_STORE_URL : "";
}

function getCheckUrl(currentVersion: string): string {
  const custom = (process.env.EXPO_PUBLIC_UPDATE_CHECK_URL || "").trim();
  if (custom) {
    const sep = custom.includes("?") ? "&" : "?";
    return `${custom}${sep}platform=${encodeURIComponent(Platform.OS)}&version=${encodeURIComponent(currentVersion)}&company=${encodeURIComponent(COMPANY_KEY)}`;
  }
  return `${API_BASE}/api/app-version?platform=${encodeURIComponent(Platform.OS)}&company=${encodeURIComponent(COMPANY_KEY)}&version=${encodeURIComponent(currentVersion)}`;
}

/**
 * Checks the configured backend / JSON endpoint for a newer store/APK version.
 * Returns null when up to date, offline, or when the endpoint is not configured yet.
 */
export async function checkStoreUpdate(): Promise<StoreUpdateInfo | null> {
  if (Platform.OS === "web") return null;

  const currentVersion = getCurrentAppVersion();
  const url = getCheckUrl(currentVersion);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);

  try {
    const res = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "application/json",
        "X-Company-Key": COMPANY_KEY,
      },
      signal: controller.signal,
    });
    if (!res.ok) return null;

    const json = (await res.json()) as RawUpdateConfig;
    const envelope = json?.data && typeof json.data === "object" ? json.data : json;
    const platformBlock =
      Platform.OS === "android"
        ? envelope?.android
        : Platform.OS === "ios"
          ? envelope?.ios
          : undefined;
    const cfg: RawUpdateConfig = { ...envelope, ...(platformBlock ?? {}) };

    const latestVersion = (cfg.latestVersion || cfg.latest_version || cfg.version || "").trim();
    if (!latestVersion || compareVersions(latestVersion, currentVersion) <= 0) {
      return null;
    }

    const minVersion = (cfg.minVersion || cfg.min_version || "").trim();
    const forceUpdate =
      Boolean(cfg.forceUpdate ?? cfg.force_update) ||
      (Boolean(minVersion) && compareVersions(minVersion, currentVersion) > 0);

    const storeUrl = resolveUpdateUrl(cfg);
    // Avoid showing an unactionable popup on iOS if no App Store URL is configured.
    if (!storeUrl) return null;

    return {
      currentVersion,
      latestVersion,
      forceUpdate,
      title: (cfg.title || "").trim() || (forceUpdate ? "Update Required" : "New Update Available"),
      message:
        (cfg.message || "").trim() ||
        (forceUpdate
          ? "A new version of BSH Taxi Services is required to continue booking rides."
          : "A newer version of BSH Taxi Services is available with improvements and fixes."),
      releaseNotes: normalizeNotes(cfg.releaseNotes ?? cfg.release_notes),
      storeUrl,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function openUpdateUrl(url: string): Promise<boolean> {
  if (!url) return false;
  try {
    const supported = await Linking.canOpenURL(url);
    if (!supported) return false;
    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}
