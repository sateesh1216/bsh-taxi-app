import { useState } from "react";
import Ionicons from "@expo/vector-icons/Ionicons";
import { Image, Platform, Pressable, StyleSheet, Text, TextInput, View, type KeyboardTypeOptions } from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { GlassCard } from "./GlassCard";
import { useKeyboardScroll } from "./KeyboardSafeView";
import { colors } from "../theme/colors";
import { fonts } from "../theme/fonts";

export function Label({ children }: { children: string }) {
  return <Text style={s.label}>{children}</Text>;
}

type FieldProps = { label: string; value: string; onChangeText: (t: string) => void; placeholder?: string; keyboardType?: KeyboardTypeOptions; autoCapitalize?: "none" | "words" | "sentences"; secure?: boolean };

export function Field({ label, value, onChangeText, placeholder, keyboardType, autoCapitalize = "words", secure }: FieldProps) {
  const [hidden, setHidden] = useState(true);
  const { scrollFocusedIntoView } = useKeyboardScroll();
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <GlassCard r={14}>
        <View style={secure ? { flexDirection: "row", alignItems: "center" } : undefined}>
          <TextInput
            accessibilityLabel={label}
            value={value}
            onChangeText={onChangeText}
            onFocus={() => scrollFocusedIntoView(100)}
            placeholder={placeholder}
            placeholderTextColor="#94A3B8"
            keyboardType={keyboardType}
            autoCapitalize={autoCapitalize}
            secureTextEntry={secure && hidden}
            autoCorrect={!secure}
            style={[s.input, secure ? { flex: 1 } : null]}
          />
          {secure ? (
            <Pressable accessibilityRole="button" accessibilityLabel={hidden ? "Show password" : "Hide password"} onPress={() => setHidden((h) => !h)} hitSlop={8} style={{ paddingHorizontal: 14 }}>
              <Ionicons name={hidden ? "eye-outline" : "eye-off-outline"} size={20} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </GlassCard>
    </View>
  );
}

type SegProps<T extends string> = { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void };

export function Segmented<T extends string>({ options, value, onChange }: SegProps<T>) {
  return (
    <View style={s.segWrap}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} style={[s.seg, on && s.segActive]}>
            <Text style={[s.segText, on && s.segTextActive]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type DTProps = { label: string; mode: "date" | "time"; value: Date; onChange: (d: Date) => void; minimumDate?: Date };

export function DateTimeField({ label, mode, value, onChange, minimumDate }: DTProps) {
  const [show, setShow] = useState(false);
  const text = mode === "date"
    ? value.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : value.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <Label>{label}</Label>
      {Platform.OS === "ios" ? (
        <GlassCard r={14} style={{ minHeight: 52, justifyContent: "center", alignItems: "flex-start", paddingHorizontal: 8 }}>
          <DateTimePicker value={value} mode={mode} display="compact" themeVariant="light" minimumDate={minimumDate} onChange={(_, d) => d && onChange(d)} />
        </GlassCard>
      ) : (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => setShow(true)}>
            <GlassCard r={14}><Text style={s.input}>{text}</Text></GlassCard>
          </Pressable>
          {show && <DateTimePicker value={value} mode={mode} minimumDate={minimumDate} onChange={(e, d) => { setShow(false); if (e.type === "set" && d) onChange(d); }} />}
        </>
      )}
    </View>
  );
}

type CarProps = { name: string; subtitle: string; seats: number; image: number; fare: string; selected: boolean; onPress: () => void };

export function CarCard({ name, subtitle, seats, image, fare, selected, onPress }: CarProps) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} accessibilityLabel={`${name}, ${seats} seats, ${fare}`} onPress={onPress}>
      <GlassCard r={18} style={selected ? { borderColor: colors.royalBlue, borderWidth: 1.5, backgroundColor: "#F2F7FF" } : undefined}>
        <View style={s.car}>
          <Image source={image} style={s.carImg} resizeMode="contain" />
          <View style={{ flex: 1 }}>
            <Text style={s.carName}>{name}</Text>
            <Text style={s.carSub}>{subtitle} · {seats} seats</Text>
          </View>
          <View style={[s.fareBadge, selected && { backgroundColor: colors.royalBlue }]}>
            <Text style={[s.carFare, selected && { color: "#FFFFFF" }]}>{fare}</Text>
          </View>
        </View>
      </GlassCard>
    </Pressable>
  );
}

const s = StyleSheet.create({
  label: { fontFamily: fonts.bold, fontSize: 12, color: colors.deepNavy },
  input: { minHeight: 52, paddingHorizontal: 14, fontFamily: fonts.body, fontSize: 15, color: colors.deepNavy, textAlignVertical: "center", paddingVertical: 14 },
  segWrap: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 16,
    backgroundColor: "#EBF3FF",
    borderWidth: 1,
    borderColor: "#D6E5FC",
  },
  seg: { flex: 1, minHeight: 42, borderRadius: 12, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  segActive: { backgroundColor: colors.deepNavy },
  segText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.deepNavy },
  segTextActive: { color: "#FFFFFF", fontFamily: fonts.bold },
  car: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12 },
  carImg: { width: 84, height: 58 },
  carName: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  carSub: { fontFamily: fonts.body, fontSize: 12, color: colors.textMuted, marginTop: 2 },
  fareBadge: { backgroundColor: "#EBF3FF", borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5, maxWidth: 84 },
  carFare: { fontFamily: fonts.bold, fontSize: 13, color: colors.royalBlue, textAlign: "right" },
});
