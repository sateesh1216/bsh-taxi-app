import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Pressable, StyleSheet, View, type ImageSourcePropType, type LayoutChangeEvent, type StyleProp, type ViewStyle } from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Path, Stop } from "react-native-svg";
import { colors } from "../theme/colors";

type FadeProps = {
  children: ReactNode;
  delay?: number;
  duration?: number;
  distance?: number;
  style?: StyleProp<ViewStyle>;
};

/** Smooth fade + gentle upward entrance running on the native UI thread. */
export function FadeInView({ children, delay = 0, duration = 380, distance = 14, style }: FadeProps) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(distance)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: duration + 40,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [delay, duration, opacity, translateY]);

  return <Animated.View style={[{ opacity, transform: [{ translateY }] }, style]}>{children}</Animated.View>;
}

type PopProps = {
  children: ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
};

/** Spring pop-in for badges, confirmation checkmarks, and icons. */
export function PopInView({ children, delay = 0, style }: PopProps) {
  const scale = useRef(new Animated.Value(0.45)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        delay,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        delay,
        friction: 5,
        tension: 95,
        useNativeDriver: true,
      }),
    ]).start();
  }, [delay, opacity, scale]);

  return <Animated.View style={[{ opacity, transform: [{ scale }] }, style]}>{children}</Animated.View>;
}

type PressProps = {
  children: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
};

/** Tactile spring-scale pressable card/tile wrapper. */
export function ScalePressable({
  children,
  onPress,
  disabled,
  accessibilityLabel,
  scaleTo = 0.965,
  style,
}: PressProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const animate = (to: number) => {
    Animated.spring(scale, {
      toValue: to,
      friction: 7,
      tension: 180,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => animate(scaleTo)}
      onPressOut={() => animate(1)}
    >
      <Animated.View style={[{ transform: [{ scale }] }, style]}>{children}</Animated.View>
    </Pressable>
  );
}

/** Smooth diagonal light sweep for primary Taxi Gold & Royal Blue CTAs. */
export function ShimmerOverlay({ interval = 3200 }: { interval?: number }) {
  const progress = useRef(new Animated.Value(0)).current;
  const [width, setWidth] = useState(320);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(interval),
        Animated.timing(progress, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [interval, progress]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-110, width + 110],
  });

  return (
    <View
      pointerEvents="none"
      onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width || 320)}
      style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}
    >
      <Animated.View style={[styles.shimmerBand, { transform: [{ translateX }, { skewX: "-20deg" }] }]}>
        <LinearGradient
          colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.38)", "rgba(255,255,255,0)"]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

/** Live concentric pulsing dot for active support, GPS, and live booking badges. */
export function RadarPulse({ color = colors.success, size = 10 }: { color?: string; size?: number }) {
  const ring = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(ring, {
        toValue: 1,
        duration: 1600,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [ring]);

  const scale = ring.interpolate({ inputRange: [0, 1], outputRange: [1, 2.5] });
  const opacity = ring.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.6, 0.15, 0] });

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Animated.View
        pointerEvents="none"
        style={{
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: color,
          opacity,
          transform: [{ scale }],
        }}
      />
      <View style={{ width: size * 0.72, height: size * 0.72, borderRadius: size, backgroundColor: color }} />
    </View>
  );
}

/** Vector motion graphic: curved coastal route with gliding BSH taxi badge and glowing pins. */
export function TaxiRouteMotion({ dark = false }: { dark?: boolean }) {
  const travel = useRef(new Animated.Value(0)).current;
  const [trackW, setTrackW] = useState(260);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(travel, {
          toValue: 1,
          duration: 3200,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.delay(450),
        Animated.timing(travel, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [travel]);

  const endX = Math.max(120, trackW - 44);
  const translateX = travel.interpolate({
    inputRange: [0, 1],
    outputRange: [12, endX],
  });
  const translateY = travel.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, -7, 0],
  });
  const carOpacity = travel.interpolate({
    inputRange: [0, 0.08, 0.9, 1],
    outputRange: [0.35, 1, 1, 0.35],
  });

  return (
    <View
      onLayout={(e: LayoutChangeEvent) => setTrackW(e.nativeEvent.layout.width || 260)}
      style={[styles.routeWrap, dark && styles.routeWrapDark]}
    >
      <Svg width="100%" height={30} viewBox="0 0 300 30" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgGradient id="bshRouteGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <Stop offset="0%" stopColor={colors.royalBlue} stopOpacity={dark ? "0.95" : "0.8"} />
            <Stop offset="50%" stopColor={colors.skyBlue} stopOpacity="1" />
            <Stop offset="100%" stopColor={colors.gold} stopOpacity="1" />
          </SvgGradient>
        </Defs>
        <Path
          d="M 18 18 Q 150 4 282 18"
          stroke={dark ? "rgba(255,255,255,0.22)" : "#DCE6F5"}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
        />
        <Path
          d="M 18 18 Q 150 4 282 18"
          stroke="url(#bshRouteGrad)"
          strokeWidth={2.5}
          strokeDasharray="6 6"
          fill="none"
          strokeLinecap="round"
        />
        <Circle cx="18" cy="18" r="4.5" fill={colors.royalBlue} />
        <Circle cx="282" cy="18" r="4.5" fill={colors.gold} />
      </Svg>

      <Animated.View
        pointerEvents="none"
        style={[
          styles.taxiBadge,
          { opacity: carOpacity, transform: [{ translateX }, { translateY }] },
        ]}
      >
        <Ionicons name="car-sport" size={14} color={colors.deepNavy} />
      </Animated.View>
    </View>
  );
}

const SPARKS = [
  { x: -64, y: -42, color: colors.gold, size: 10 },
  { x: 68, y: -38, color: colors.skyBlue, size: 9 },
  { x: -76, y: 18, color: colors.success, size: 8 },
  { x: 76, y: 22, color: colors.gold, size: 10 },
  { x: -34, y: -68, color: colors.royalBlue, size: 7 },
  { x: 38, y: -66, color: colors.success, size: 8 },
  { x: 0, y: -74, color: colors.gold, size: 9 },
  { x: -42, y: 54, color: colors.skyBlue, size: 8 },
  { x: 44, y: 52, color: colors.royalBlue, size: 7 },
];

/** Vector celebratory particle burst behind confirmation / payment-success icons. */
export function CelebrationBurst({ active = true }: { active?: boolean }) {
  const burst = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!active) return;
    burst.setValue(0);
    Animated.timing(burst, {
      toValue: 1,
      duration: 950,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [active, burst]);

  if (!active) return null;

  return (
    <View pointerEvents="none" style={styles.burstWrap}>
      {SPARKS.map((sp, i) => {
        const tx = burst.interpolate({ inputRange: [0, 1], outputRange: [0, sp.x] });
        const ty = burst.interpolate({ inputRange: [0, 1], outputRange: [0, sp.y] });
        const scale = burst.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0.2, 1.15, 0.6] });
        const opacity = burst.interpolate({ inputRange: [0, 0.25, 0.85, 1], outputRange: [0, 1, 0.9, 0] });
        return (
          <Animated.View
            key={i}
            style={{
              position: "absolute",
              width: sp.size,
              height: sp.size,
              borderRadius: sp.size / 2,
              backgroundColor: sp.color,
              opacity,
              transform: [{ translateX: tx }, { translateY: ty }, { scale }],
            }}
          />
        );
      })}
    </View>
  );
}

/** Smooth diagonal shine + pop-in entrance for the BSH brand logo. */
export function LogoMotion({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const [scale] = useState(() => new Animated.Value(0.86));
  const [opacity] = useState(() => new Animated.Value(0));
  const [translateX] = useState(() => new Animated.Value(-10));
  const [shine] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        tension: 110,
        useNativeDriver: true,
      }),
      Animated.timing(translateX, {
        toValue: 0,
        duration: 460,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(3400),
        Animated.timing(shine, {
          toValue: 1,
          duration: 950,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(shine, { toValue: 0, duration: 0, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity, scale, shine, translateX]);

  const shineX = shine.interpolate({ inputRange: [0, 1], outputRange: [-90, 260] });

  return (
    <Animated.View
      style={[
        { opacity, transform: [{ translateX }, { scale }], overflow: "hidden" },
        style,
      ]}
    >
      {children}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.logoShine,
          { transform: [{ translateX: shineX }, { skewX: "-20deg" }] },
        ]}
      >
        <LinearGradient
          colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.28)", "rgba(255,255,255,0)"]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </Animated.View>
  );
}

/** Gentle cinematic Ken Burns zoom & drift for hero background banners. */
export function KenBurnsImage({
  source,
  opacity = 1,
}: {
  source: ImageSourcePropType;
  opacity?: number;
}) {
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, {
          toValue: 1,
          duration: 9000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(progress, {
          toValue: 0,
          duration: 9000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [progress]);

  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.075] });
  const translateX = progress.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });

  return (
    <Animated.Image
      source={source}
      resizeMode="cover"
      style={[
        StyleSheet.absoluteFill,
        { opacity, transform: [{ scale }, { translateX }] },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  logoShine: { position: "absolute", top: -8, bottom: -8, width: 48 },
  shimmerBand: { position: "absolute", top: -10, bottom: -10, width: 76 },
  routeWrap: { height: 30, justifyContent: "center" },
  routeWrapDark: { opacity: 0.95 },
  taxiBadge: {
    position: "absolute",
    left: 0,
    top: 3,
    width: 26,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.gold,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 4,
    elevation: 4,
  },
  burstWrap: {
    position: "absolute",
    width: 160,
    height: 160,
    alignItems: "center",
    justifyContent: "center",
  },
});
