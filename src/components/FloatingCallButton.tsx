import { useEffect, useRef, useState } from "react";
import { Animated, Dimensions, Easing, PanResponder, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { callSupport } from "../lib/contact";
import { colors } from "../theme/colors";

const BUTTON_SIZE = 58;
const EDGE = 12;

export function FloatingCallButton() {
  const insets = useSafeAreaInsets();
  const { width, height } = Dimensions.get("window");
  const bottomInset = insets.bottom > 0 ? insets.bottom : (Platform.OS === "android" ? 10 : 8);
  const tabHeight = 56 + bottomInset;
  const initialY = height - BUTTON_SIZE - tabHeight - 14;
  const [position, setPosition] = useState({ x: width - BUTTON_SIZE - 14, y: initialY });
  const posRef = useRef(position);
  const movedRef = useRef(false);
  const dragStartRef = useRef(position);

  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.45)).current;
  const enterScale = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    Animated.spring(enterScale, {
      toValue: 1,
      friction: 6,
      tension: 90,
      useNativeDriver: true,
    }).start();

    const loop = Animated.loop(
      Animated.parallel([
        Animated.timing(pulseScale, {
          toValue: 1.38,
          duration: 1800,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseOpacity, {
          toValue: 0,
          duration: 1800,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [enterScale, pulseOpacity, pulseScale]);

  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_evt, gesture) => Math.abs(gesture.dx) > 5 || Math.abs(gesture.dy) > 5,
    onPanResponderGrant: () => { dragStartRef.current = posRef.current; movedRef.current = false; },
    onPanResponderMove: (_evt, gesture) => {
      movedRef.current = true;
      const next = {
        x: Math.max(EDGE, Math.min(width - BUTTON_SIZE - EDGE, dragStartRef.current.x + gesture.dx)),
        y: Math.max(EDGE + 28, Math.min(height - BUTTON_SIZE - tabHeight - EDGE, dragStartRef.current.y + gesture.dy)),
      };
      posRef.current = next;
      setPosition(next);
    },
    onPanResponderRelease: () => { },
    onPanResponderTerminate: () => { },
  })).current;

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Animated.View
        {...pan.panHandlers}
        style={[styles.dragWrap, { left: position.x, top: position.y, transform: [{ scale: enterScale }] }]}
      >
        <Animated.View
          pointerEvents="none"
          style={[styles.pulseRing, { opacity: pulseOpacity, transform: [{ scale: pulseScale }] }]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Call BSH Taxi support"
          onPressIn={() => { movedRef.current = false; }}
          onPress={() => { if (!movedRef.current) callSupport(); }}
          style={({ pressed }) => [styles.button, pressed && !movedRef.current ? styles.pressed : null]}
        >
          <Ionicons name="call" size={20} color="#FFFFFF" />
          <Text style={styles.label}>Call</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  dragWrap: { position: "absolute", width: BUTTON_SIZE, height: BUTTON_SIZE, zIndex: 9999, elevation: 20 },
  pulseRing: {
    position: "absolute",
    inset: 0,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: colors.skyBlue,
  },
  button: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    backgroundColor: colors.royalBlue,
    borderWidth: 2,
    borderColor: "rgba(33,165,232,0.65)",
    alignItems: "center",
    justifyContent: "center",
    gap: 1,
    shadowColor: colors.deepNavy,
    shadowOpacity: 0.32,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  pressed: { opacity: 0.86, transform: [{ scale: 0.94 }] },
  label: { color: "#FFFFFF", fontSize: 11, fontWeight: "700", includeFontPadding: false },
});
