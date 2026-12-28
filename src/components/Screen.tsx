import { useEffect, useRef, type ComponentRef, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, space } from "../theme/colors";

type Props = { children: ReactNode; scroll?: boolean; bottomPad?: number; style?: ViewStyle; scrollKey?: number; padded?: boolean };

/** Soft cool-cloud page (#F4F7FC) with subtle sky-blue ambient highlights. */
export function Screen({ children, scroll = true, bottomPad = 28, style, scrollKey, padded = true }: Props) {
  const insets = useSafeAreaInsets();
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => { ref.current?.scrollTo({ y: 0, animated: false }); }, [scrollKey]);
  const pad = padded
    ? { paddingTop: insets.top + space.md, paddingBottom: bottomPad, paddingHorizontal: space.xl }
    : { paddingBottom: bottomPad };
  return (
    <View style={styles.root}>
      <View pointerEvents="none" style={styles.glowTop} />
      <View pointerEvents="none" style={styles.glowBottom} />
      {scroll ? (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView ref={ref} contentContainerStyle={[pad, style]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <View style={[{ flex: 1 }, pad, style]}>{children}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.homeBg },
  glowTop: { position: "absolute", width: 320, height: 320, borderRadius: 160, backgroundColor: "rgba(33,165,232,0.07)", right: -160, top: -150 },
  glowBottom: { position: "absolute", width: 280, height: 280, borderRadius: 140, backgroundColor: "rgba(7,85,217,0.045)", left: -170, top: "52%" },
});
