import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Keyboard,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { callSupport } from "../lib/contact";
import { colors } from "../theme/colors";

const BUTTON_SIZE = 58;
const EDGE = 12;

export function FloatingCallButton() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const bottomInset = insets.bottom > 0 ? insets.bottom : Platform.OS === "android" ? 10 : 8;
  const tabHeight = 56 + bottomInset;
  const minY = Math.max(EDGE + 28, insets.top + 8);
  const maxY = Math.max(minY, height - BUTTON_SIZE - tabHeight - EDGE);
  const rightX = Math.max(EDGE, width - BUTTON_SIZE - 14);
  const initialY = Math.max(minY, Math.min(maxY, height - BUTTON_SIZE - tabHeight - 14));

  const [kbOpen, setKbOpen] = useState(false);

  // Use state lazy initializers for Animated values (stable for component lifetime, clean under React Compiler lint).
  const [translate] = useState(() => new Animated.ValueXY({ x: rightX, y: initialY }));
  const [enterScale] = useState(() => new Animated.Value(0.4));
  const [interactScale] = useState(() => new Animated.Value(1));
  const [bobY] = useState(() => new Animated.Value(0));
  const [ring1] = useState(() => new Animated.Value(0));
  const [ring2] = useState(() => new Animated.Value(0));
  const [iconWiggle] = useState(() => new Animated.Value(0));

  const posRef = useRef({ x: rightX, y: initialY });
  const dragStartRef = useRef({ x: rightX, y: initialY });
  const movedRef = useRef(false);
  const boundsRef = useRef({ width, minY, maxY, rightX });

  useEffect(() => {
    boundsRef.current = { width, minY, maxY, rightX };
    const clampedX = posRef.current.x + BUTTON_SIZE / 2 < width / 2 ? EDGE : rightX;
    const clampedY = Math.max(minY, Math.min(maxY, posRef.current.y));
    posRef.current = { x: clampedX, y: clampedY };
    translate.setValue({ x: clampedX, y: clampedY });
  }, [width, minY, maxY, rightX, translate]);

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const s1 = Keyboard.addListener(showEvent, () => setKbOpen(true));
    const s2 = Keyboard.addListener(hideEvent, () => setKbOpen(false));
    return () => {
      s1.remove();
      s2.remove();
    };
  }, []);

  useEffect(() => {
    // 1. Pop-in entrance
    Animated.spring(enterScale, {
      toValue: 1,
      friction: 5,
      tension: 110,
      useNativeDriver: true,
    }).start();

    // 2. Dual staggered sonar pulse rings
    const makePulse = (val: Animated.Value) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(val, {
            toValue: 1,
            duration: 2000,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(val, { toValue: 0, duration: 0, useNativeDriver: true }),
        ]),
      );

    const pulse1 = makePulse(ring1);
    const pulse2 = makePulse(ring2);
    pulse1.start();
    const pulse2Timer = setTimeout(() => pulse2.start(), 950);

    // 3. Gentle floating hover bob
    const bob = Animated.loop(
      Animated.sequence([
        Animated.timing(bobY, {
          toValue: -5,
          duration: 1350,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(bobY, {
          toValue: 0,
          duration: 1350,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    bob.start();

    // 4. Periodic incoming-call wiggle on the phone icon
    const wiggle = Animated.loop(
      Animated.sequence([
        Animated.delay(2400),
        Animated.timing(iconWiggle, { toValue: -1, duration: 65, useNativeDriver: true }),
        Animated.timing(iconWiggle, { toValue: 1, duration: 85, useNativeDriver: true }),
        Animated.timing(iconWiggle, { toValue: -0.85, duration: 80, useNativeDriver: true }),
        Animated.timing(iconWiggle, { toValue: 0.85, duration: 80, useNativeDriver: true }),
        Animated.timing(iconWiggle, { toValue: -0.45, duration: 70, useNativeDriver: true }),
        Animated.timing(iconWiggle, { toValue: 0.45, duration: 70, useNativeDriver: true }),
        Animated.timing(iconWiggle, { toValue: 0, duration: 65, useNativeDriver: true }),
      ]),
    );
    wiggle.start();

    return () => {
      clearTimeout(pulse2Timer);
      pulse1.stop();
      pulse2.stop();
      bob.stop();
      wiggle.stop();
    };
  }, [enterScale, ring1, ring2, bobY, iconWiggle]);

  const [panHandlers] = useState(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_evt, gesture) =>
          Math.abs(gesture.dx) > 5 || Math.abs(gesture.dy) > 5,
        onPanResponderGrant: () => {
          dragStartRef.current = posRef.current;
          movedRef.current = false;
          Animated.spring(interactScale, {
            toValue: 1.08,
            friction: 6,
            tension: 180,
            useNativeDriver: true,
          }).start();
        },
        onPanResponderMove: (_evt, gesture) => {
          movedRef.current = true;
          const b = boundsRef.current;
          const nextX = Math.max(EDGE, Math.min(b.rightX, dragStartRef.current.x + gesture.dx));
          const nextY = Math.max(b.minY, Math.min(b.maxY, dragStartRef.current.y + gesture.dy));
          posRef.current = { x: nextX, y: nextY };
          translate.setValue({ x: nextX, y: nextY });
        },
        onPanResponderRelease: () => {
          const b = boundsRef.current;
          const snapX = posRef.current.x + BUTTON_SIZE / 2 < b.width / 2 ? EDGE : b.rightX;
          const snapY = Math.max(b.minY, Math.min(b.maxY, posRef.current.y));
          posRef.current = { x: snapX, y: snapY };
          Animated.parallel([
            Animated.spring(translate, {
              toValue: { x: snapX, y: snapY },
              friction: 6,
              tension: 95,
              useNativeDriver: true,
            }),
            Animated.spring(interactScale, {
              toValue: 1,
              friction: 6,
              tension: 160,
              useNativeDriver: true,
            }),
          ]).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(interactScale, {
            toValue: 1,
            friction: 6,
            tension: 160,
            useNativeDriver: true,
          }).start();
        },
      }).panHandlers,
  );

  const ring1Scale = ring1.interpolate({ inputRange: [0, 1], outputRange: [1, 1.56] });
  const ring1Opacity = ring1.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.48, 0] });
  const ring2Scale = ring2.interpolate({ inputRange: [0, 1], outputRange: [1, 1.56] });
  const ring2Opacity = ring2.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.42, 0] });
  const iconRotate = iconWiggle.interpolate({ inputRange: [-1, 1], outputRange: ["-18deg", "18deg"] });

  const handlePressIn = () => {
    movedRef.current = false;
    Animated.spring(interactScale, {
      toValue: 0.9,
      friction: 6,
      tension: 220,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(interactScale, {
      toValue: 1,
      friction: 5,
      tension: 180,
      useNativeDriver: true,
    }).start();
  };

  if (kbOpen) return null;

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Animated.View
        {...panHandlers}
        style={[
          styles.dragWrap,
          {
            transform: [
              { translateX: translate.x },
              { translateY: translate.y },
              { translateY: bobY },
              { scale: enterScale },
              { scale: interactScale },
            ],
          },
        ]}
      >
        <Animated.View
          pointerEvents="none"
          style={[styles.pulseRing, { opacity: ring1Opacity, transform: [{ scale: ring1Scale }] }]}
        />
        <Animated.View
          pointerEvents="none"
          style={[styles.pulseRing, styles.pulseRingSecondary, { opacity: ring2Opacity, transform: [{ scale: ring2Scale }] }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Call BSH Taxi support"
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={() => {
            if (!movedRef.current) callSupport();
          }}
          style={styles.button}
        >
          <Animated.View style={{ transform: [{ rotate: iconRotate }] }}>
            <Ionicons name="call" size={20} color="#FFFFFF" />
          </Animated.View>
          <Text style={styles.label}>Call</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  dragWrap: {
    position: "absolute",
    left: 0,
    top: 0,
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    zIndex: 9999,
    elevation: 20,
  },
  pulseRing: {
    position: "absolute",
    inset: 0,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: colors.skyBlue,
  },
  pulseRingSecondary: {
    backgroundColor: colors.royalBlue,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: colors.royalBlue,
    borderWidth: 2,
    borderColor: "rgba(33,165,232,0.75)",
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
    shadowColor: colors.deepNavy,
    shadowOpacity: 0.34,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  label: { color: "#FFFFFF", fontSize: 11, fontWeight: "700", includeFontPadding: false },
});
