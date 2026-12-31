import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import * as Updates from "expo-updates";
import { checkStoreUpdate, openUpdateUrl, type StoreUpdateInfo } from "../lib/appUpdate";
import { UpdateModal } from "./UpdateModal";

const RECHECK_INTERVAL_MS = 15 * 60 * 1000;

type Props = {
  /** Called whenever an update popup becomes visible or hidden so other popups can wait. */
  onVisibilityChange?: (visible: boolean) => void;
};

/**
 * Checks for both Store/APK version updates and EAS OTA updates whenever the
 * app opens or returns to the foreground, showing a popup on the Home screen.
 */
export function HomeUpdatePrompt({ onVisibilityChange }: Props) {
  const { isUpdateAvailable, isUpdatePending } = Updates.useUpdates();

  const [storeInfo, setStoreInfo] = useState<StoreUpdateInfo | null>(null);
  const [dismissedStoreVersion, setDismissedStoreVersion] = useState<string | null>(null);
  const [otaDismissed, setOtaDismissed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lastCheckAt = useRef(0);
  const checkingRef = useRef(false);

  const runCheck = useCallback(async (force = false) => {
    if (Platform.OS === "web" || checkingRef.current) return;
    const now = Date.now();
    if (!force && now - lastCheckAt.current < RECHECK_INTERVAL_MS) return;

    checkingRef.current = true;
    lastCheckAt.current = now;
    try {
      const nextStore = await checkStoreUpdate();
      setStoreInfo(nextStore);

      if (Updates.isEnabled && !__DEV__) {
        try {
          await Updates.checkForUpdateAsync();
        } catch {
          // Ignore OTA check failures (offline, dev client, etc.).
        }
      }
    } finally {
      checkingRef.current = false;
    }
  }, []);

  useEffect(() => {
    void runCheck(true);

    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void runCheck(false);
      }
    });
    return () => sub.remove();
  }, [runCheck]);

  const storeKey = storeInfo ? storeInfo.latestVersion || "play_store" : null;
  const showStore =
    Boolean(storeInfo) &&
    (storeInfo!.forceUpdate || dismissedStoreVersion !== storeKey);

  const otaReady = Updates.isEnabled && !__DEV__ && (isUpdatePending || isUpdateAvailable);
  const showOta = !showStore && otaReady && !otaDismissed;
  const isVisible = showStore || showOta;

  useEffect(() => {
    onVisibilityChange?.(isVisible);
  }, [isVisible, onVisibilityChange]);

  const handleStoreUpdate = async () => {
    if (!storeInfo) return;
    setError("");
    setBusy(true);
    try {
      const opened = await openUpdateUrl(storeInfo.storeUrl);
      if (!opened) {
        setError("Could not open the update link. Please update manually from the store.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleStoreDismiss = () => {
    if (!storeInfo || storeInfo.forceUpdate) return;
    setError("");
    setDismissedStoreVersion(storeInfo.latestVersion || "play_store");
  };

  const handleOtaUpdate = async () => {
    setError("");
    setBusy(true);
    try {
      if (!isUpdatePending) {
        await Updates.fetchUpdateAsync();
      }
      await Updates.reloadAsync();
    } catch {
      setError("Could not download the update right now. Please try again.");
      setBusy(false);
    }
  };

  const handleOtaDismiss = () => {
    if (busy) return;
    setError("");
    setOtaDismissed(true);
  };

  if (showStore && storeInfo) {
    return (
      <UpdateModal
        visible
        kind="store"
        info={storeInfo}
        busy={busy}
        error={error}
        onUpdate={() => void handleStoreUpdate()}
        onDismiss={handleStoreDismiss}
      />
    );
  }

  if (showOta) {
    return (
      <UpdateModal
        visible
        kind="ota"
        readyToRestart={isUpdatePending}
        busy={busy}
        error={error}
        onUpdate={() => void handleOtaUpdate()}
        onDismiss={handleOtaDismiss}
      />
    );
  }

  return null;
}
