import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from "react";
import {
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TextInput,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

type Measurable = {
  measureInWindow?: (cb: (x: number, y: number, width: number, height: number) => void) => void;
};

type KeyboardScrollCtx = {
  scrollFocusedIntoView: (extraBelow?: number) => void;
};

const NOOP_CTX: KeyboardScrollCtx = { scrollFocusedIntoView: () => {} };
const KeyboardScrollContext = createContext<KeyboardScrollCtx>(NOOP_CTX);

/** Call inside any TextInput's onFocus to smoothly scroll it above the open keyboard. */
export function useKeyboardScroll() {
  return useContext(KeyboardScrollContext);
}

type Props = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Extra spacing above the keyboard on Android (rarely needed). */
  offset?: number;
};

/**
 * Cross-platform keyboard avoidance that works reliably on iOS and Android
 * (including Android 15/16 edge-to-edge where window resize no longer shrinks
 * views automatically, without double-padding on older adjustResize devices).
 */
export function KeyboardSafeView({ children, style, offset = 0 }: Props) {
  const [extraPad, setExtraPad] = useState(0);
  const fullHeightRef = useRef(0);
  const currentHeightRef = useRef(0);
  const kbHeightRef = useRef(0);

  useEffect(() => {
    if (Platform.OS !== "android") return;

    const recalc = () => {
      const kb = kbHeightRef.current;
      if (kb <= 0) {
        setExtraPad(0);
        return;
      }
      const shrink =
        fullHeightRef.current > 0 && currentHeightRef.current > 0
          ? Math.max(0, fullHeightRef.current - currentHeightRef.current)
          : 0;
      setExtraPad(Math.max(0, kb - shrink + offset));
    };

    const showSub = Keyboard.addListener("keyboardDidShow", (e) => {
      kbHeightRef.current = e.endCoordinates?.height ?? 0;
      recalc();
      requestAnimationFrame(recalc);
    });

    const hideSub = Keyboard.addListener("keyboardDidHide", () => {
      kbHeightRef.current = 0;
      setExtraPad(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [offset]);

  const handleLayout = (e: LayoutChangeEvent) => {
    if (Platform.OS !== "android") return;
    const h = e.nativeEvent.layout.height;
    if (h <= 0) return;
    currentHeightRef.current = h;
    if (kbHeightRef.current <= 0) {
      if (h > fullHeightRef.current || fullHeightRef.current === 0) {
        fullHeightRef.current = h;
      }
    } else {
      const shrink = fullHeightRef.current > 0 ? Math.max(0, fullHeightRef.current - h) : 0;
      setExtraPad(Math.max(0, kbHeightRef.current - shrink + offset));
    }
  };

  if (Platform.OS === "ios") {
    return (
      <KeyboardAvoidingView style={[{ flex: 1 }, style]} behavior="padding" keyboardVerticalOffset={offset}>
        {children}
      </KeyboardAvoidingView>
    );
  }

  return (
    <View onLayout={handleLayout} style={[{ flex: 1, paddingBottom: extraPad }, style]}>
      {children}
    </View>
  );
}

type ScrollProps = ScrollViewProps & {
  children: ReactNode;
  scrollRef?: RefObject<ComponentRef<typeof ScrollView> | null>;
  containerStyle?: StyleProp<ViewStyle>;
  offset?: number;
};

/**
 * KeyboardSafeView + ScrollView that automatically scrolls whichever TextInput is
 * focused into the visible area above the mobile keyboard (works on Android edge-to-edge
 * and iOS, both when the keyboard opens and when switching between inputs).
 */
export function KeyboardSafeScrollView({
  children,
  scrollRef: externalRef,
  containerStyle,
  offset = 0,
  onScroll,
  scrollEventThrottle = 16,
  keyboardShouldPersistTaps = "handled",
  ...rest
}: ScrollProps) {
  const internalRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const svRef = externalRef ?? internalRef;
  const scrollYRef = useRef(0);
  const kbHeightRef = useRef(0);
  const kbTopYRef = useRef(0);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const performScroll = useCallback(
    (extraBelow = 110) => {
      const sv = svRef.current as (ComponentRef<typeof ScrollView> & Measurable) | null;
      const focused = (TextInput.State as { currentlyFocusedInput?: () => Measurable | null } | undefined)
        ?.currentlyFocusedInput?.();
      if (!sv || !focused?.measureInWindow || !sv.measureInWindow) return;

      const winH = Dimensions.get("window").height;
      focused.measureInWindow((_ix, iy, _iw, ih) => {
        sv.measureInWindow?.((_sx, sy, _sw, sh) => {
          const kbTop = kbTopYRef.current > 0 ? kbTopYRef.current : kbHeightRef.current > 0 ? winH - kbHeightRef.current : winH;
          const visibleBottom = Math.min(sy + sh, kbTop);
          const targetBottom = iy + ih + extraBelow;
          const visibleTop = sy + 16;

          if (targetBottom > visibleBottom) {
            const delta = targetBottom - visibleBottom;
            sv.scrollTo({ y: Math.max(0, scrollYRef.current + delta), animated: true });
          } else if (iy < visibleTop) {
            const delta = visibleTop - iy;
            sv.scrollTo({ y: Math.max(0, scrollYRef.current - delta), animated: true });
          }
        });
      });
    },
    [svRef],
  );

  const scrollFocusedIntoView = useCallback(
    (extraBelow = 110) => {
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
      // Small delay lets layout/padding and any expanding suggestion box settle first.
      scrollTimerRef.current = setTimeout(() => performScroll(extraBelow), 120);
    },
    [performScroll],
  );

  useEffect(() => {
    const showEvent = "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, (e) => {
      kbHeightRef.current = e.endCoordinates?.height ?? 0;
      kbTopYRef.current = e.endCoordinates?.screenY ?? 0;
      scrollFocusedIntoView(120);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      kbHeightRef.current = 0;
      kbTopYRef.current = 0;
    });

    return () => {
      showSub.remove();
      hideSub.remove();
      if (scrollTimerRef.current) clearTimeout(scrollTimerRef.current);
    };
  }, [scrollFocusedIntoView]);

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      scrollYRef.current = e.nativeEvent.contentOffset.y;
      onScroll?.(e);
    },
    [onScroll],
  );

  const ctxValue = useMemo<KeyboardScrollCtx>(
    () => ({ scrollFocusedIntoView }),
    [scrollFocusedIntoView],
  );

  return (
    <KeyboardScrollContext.Provider value={ctxValue}>
      <KeyboardSafeView style={containerStyle} offset={offset}>
        <ScrollView
          ref={svRef}
          onScroll={handleScroll}
          scrollEventThrottle={scrollEventThrottle}
          keyboardShouldPersistTaps={keyboardShouldPersistTaps}
          {...rest}
        >
          {children}
        </ScrollView>
      </KeyboardSafeView>
    </KeyboardScrollContext.Provider>
  );
}
