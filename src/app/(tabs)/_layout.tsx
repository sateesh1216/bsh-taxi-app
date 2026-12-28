import { Platform, StyleSheet } from "react-native";
import { Tabs } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Ionicons from "@expo/vector-icons/Ionicons";
import { colors } from "../../theme/colors";
import { useT } from "../../lib/i18n";
import { fonts } from "../../theme/fonts";

type IconName = keyof typeof Ionicons.glyphMap;
const icon =
  (focusedName: IconName, unfocusedName: IconName) =>
  ({ focused, color, size }: { focused: boolean; color: any; size: number }) => (
    <Ionicons name={focused ? focusedName : unfocusedName} size={size ?? 22} color={color} />
  );

export default function TabsLayout() {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  // Auto-adjust bottom padding for all phone sizes and navigation modes (gesture pill, 3-button keys, home indicator)
  const bottomInset = insets.bottom > 0 ? insets.bottom : (Platform.OS === "android" ? 10 : 6);
  const barHeight = 56 + bottomInset;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.royalBlue,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontFamily: fonts.semibold,
          fontSize: 11,
          marginTop: 2,
        },
        tabBarItemStyle: {
          paddingTop: 6,
          paddingBottom: 2,
        },
        tabBarStyle: {
          backgroundColor: "#FFFFFF",
          borderTopColor: colors.glassBorder,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: barHeight,
          paddingBottom: bottomInset,
          elevation: 10,
          shadowColor: "#000000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 4,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t("tab_home"), tabBarIcon: icon("home", "home-outline") }} />
      <Tabs.Screen name="bookings" options={{ title: t("tab_bookings"), tabBarIcon: icon("receipt", "receipt-outline") }} />
      <Tabs.Screen name="explore" options={{ title: t("tab_explore"), tabBarIcon: icon("compass", "compass-outline") }} />
      <Tabs.Screen name="offers" options={{ title: t("tab_offers"), tabBarIcon: icon("pricetag", "pricetag-outline") }} />
      <Tabs.Screen name="profile" options={{ title: t("tab_profile"), tabBarIcon: icon("person", "person-outline") }} />
    </Tabs>
  );
}
