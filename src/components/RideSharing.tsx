import type { ReactNode } from "react";
import { Image, ImageBackground, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Path } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "./Button";
import { ScalePressable } from "./Motion";
import { formatCurrency } from "../lib/booking";
import { useAuth } from "../lib/auth";
import {
  carImageFor,
  formatShortDate,
  formatTime12h,
  initialsOf,
  REQUEST_STATUS_META,
  TRIP_STATUS_META,
} from "../lib/rideSharing";
import type { JoinRequestStatus, SharedTrip, TripPassenger, TripStatus } from "../lib/rideSharingApi";
import { colors } from "../theme/colors";
import { fonts } from "../theme/fonts";

const HERO_IMAGE = require("../../assets/site/Destinations-Vizag-local-taxi-services-bshtaxiservices.webp");

export function RideShareHeroHeader({
  title,
  goldWord,
  subtitle,
  icon = "people",
  unreadCount = 0,
  showBack = true,
  onBack,
  bottomExtra = 38,
  centerHero = false,
  children,
}: {
  title: string;
  goldWord?: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  unreadCount?: number;
  showBack?: boolean;
  onBack?: () => void;
  bottomExtra?: number;
  centerHero?: boolean;
  children?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const back = () => {
    if (onBack) onBack();
    else if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  return (
    <ImageBackground source={HERO_IMAGE} style={s.heroBg} resizeMode="cover">
      <LinearGradient
        colors={["rgba(8,43,89,0.95)", "rgba(8,43,89,0.80)", "rgba(8,43,89,0.52)"]}
        start={{ x: 0, y: 0.1 }}
        end={{ x: 1, y: 0.9 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={[s.heroInner, { paddingTop: insets.top + 10, paddingBottom: bottomExtra }]}>
        <View style={s.heroTopBar}>
          <View style={s.heroTopLeft}>
            {showBack ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Back"
                onPress={back}
                style={s.heroCircleBtn}
              >
                <Ionicons name="arrow-back" size={19} color="#FFFFFF" />
              </Pressable>
            ) : null}
            <Image
              source={require("../../assets/images/logo-on-dark.webp")}
              style={s.heroLogo}
              resizeMode="contain"
              accessibilityLabel="BSH Taxi Services"
            />
          </View>
          <View style={s.heroTopActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Ride sharing notifications"
              onPress={() => router.push("/ride-sharing/notifications")}
              style={s.heroCircleBtn}
            >
              <Ionicons name="notifications-outline" size={19} color="#FFFFFF" />
              {unreadCount > 0 ? <View style={s.heroDot} /> : null}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={user ? "Profile" : "Sign in"}
              onPress={() => router.push(user ? "/profile" : "/login")}
              style={s.heroAvatarBtn}
            >
              <Text style={s.heroAvatarText}>
                {user ? initialsOf(user.name || user.email).slice(0, 1) : "?"}
              </Text>
            </Pressable>
          </View>
        </View>

        {centerHero ? (
          <View style={s.heroCentered}>
            <View style={s.heroCenteredIcon}>
              <Ionicons name={icon} size={32} color="#FFFFFF" />
            </View>
            <Text style={[s.heroTitle, { textAlign: "center", flex: 0 }]}>
              {title}
              {goldWord ? <Text style={{ color: colors.gold }}> {goldWord}</Text> : null}
            </Text>
            {subtitle ? <Text style={[s.heroSubtitle, { textAlign: "center", paddingHorizontal: 10 }]}>{subtitle}</Text> : null}
          </View>
        ) : (
          <>
            <View style={s.heroTitleRow}>
              <View style={s.heroIconWrap}>
                <Ionicons name={icon} size={21} color={colors.gold} />
              </View>
              <Text style={s.heroTitle} numberOfLines={2}>
                {title}
                {goldWord ? <Text style={{ color: colors.gold }}> {goldWord}</Text> : null}
              </Text>
            </View>
            {subtitle ? <Text style={s.heroSubtitle}>{subtitle}</Text> : null}
          </>
        )}
        {children}
      </View>
    </ImageBackground>
  );
}

export function StatusBadge({
  status,
  kind = "trip",
}: {
  status: TripStatus | JoinRequestStatus;
  kind?: "trip" | "request";
}) {
  const meta =
    kind === "trip"
      ? TRIP_STATUS_META[status as TripStatus] ?? TRIP_STATUS_META.open
      : REQUEST_STATUS_META[status as JoinRequestStatus] ?? REQUEST_STATUS_META.pending;
  return (
    <View style={[s.badge, { backgroundColor: meta.bg, borderColor: meta.border }]}>
      <Text style={[s.badgeText, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
}

export function DriverAvatar({
  name,
  photo,
  size = 46,
  verified = false,
}: {
  name?: string | null;
  photo?: string | null;
  size?: number;
  verified?: boolean;
}) {
  return (
    <View style={{ width: size, height: size }}>
      {photo ? (
        <Image
          source={{ uri: photo }}
          style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: "#EBF3FF" }}
        />
      ) : (
        <LinearGradient
          colors={[colors.royalBlue, colors.deepNavy]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            alignItems: "center",
            justifyContent: "center",
            borderWidth: 1.5,
            borderColor: "#DCE7F7",
          }}
        >
          <Text style={{ fontFamily: fonts.bold, fontSize: size * 0.36, color: "#FFFFFF" }}>
            {initialsOf(name)}
          </Text>
        </LinearGradient>
      )}
      {verified ? (
        <View style={s.verifiedDot}>
          <Ionicons name="checkmark" size={10} color="#FFFFFF" />
        </View>
      ) : null}
    </View>
  );
}

export function AmenityChips({ items }: { items?: string[] }) {
  if (!items || items.length === 0) return null;
  const iconFor = (name: string): keyof typeof Ionicons.glyphMap => {
    const l = name.toLowerCase();
    if (l.includes("ac")) return "snow-outline";
    if (l.includes("music")) return "musical-notes-outline";
    if (l.includes("wi")) return "wifi-outline";
    if (l.includes("luggage") || l.includes("bag")) return "briefcase-outline";
    return "checkmark-circle-outline";
  };
  return (
    <View style={s.amenityRow}>
      {items.slice(0, 4).map((a) => (
        <View key={a} style={s.amenityChip}>
          <Ionicons name={iconFor(a)} size={12} color={colors.royalBlue} />
          <Text style={s.amenityText}>{a}</Text>
        </View>
      ))}
    </View>
  );
}

/** Upgraded SharedTripCard matching stage-2 screenshots (clean aligned 3-row card with real car photo). */
export function SharedTripCard({
  trip,
  onPress,
  onAction,
  compact = false,
}: {
  trip: SharedTrip;
  onPress: () => void;
  onAction?: () => void;
  compact?: boolean;
}) {
  const isFull = trip.available_seats <= 0 || trip.status === "full";
  const myStatus = trip.my_request?.status;
  const ratingText =
    typeof trip.creator_rating === "number" && trip.creator_rating > 0
      ? trip.creator_rating.toFixed(1)
      : null;
  const tripsCount = trip.creator_trips_count ?? trip.creator_reviews ?? null;
  const joinedCount = trip.accepted_passengers_count ?? Math.max(0, trip.shared_seats - trip.available_seats);

  let buttonLabel = compact ? "Join Request" : "View & Join";
  let buttonBg: string = compact ? colors.deepNavy : colors.gold;
  let buttonBorder: string = compact ? colors.deepNavy : "#F2B100";
  let buttonTextColor: string = compact ? "#FFFFFF" : colors.deepNavy;
  let disabled = false;

  if (trip.is_owner) {
    buttonLabel = "Manage Trip";
    buttonBg = "#EBF3FF";
    buttonBorder = "#C7DAFF";
    buttonTextColor = colors.royalBlue;
  } else if (myStatus === "pending") {
    buttonLabel = "Pending";
    buttonBg = "#FFF4DB";
    buttonBorder = "#FCE5AE";
    buttonTextColor = "#9A6200";
    disabled = true;
  } else if (myStatus === "accepted") {
    buttonLabel = "Joined";
    buttonBg = "#E8F8F0";
    buttonBorder = "#BDEBD4";
    buttonTextColor = "#0D7A48";
    disabled = true;
  } else if (myStatus === "rejected") {
    buttonLabel = "Rejected";
    buttonBg = "#FEF3F2";
    buttonBorder = "#FECDCA";
    buttonTextColor = "#B42318";
    disabled = true;
  } else if (trip.status === "cancelled") {
    buttonLabel = "Cancelled";
    buttonBg = "#FEF3F2";
    buttonBorder = "#FECDCA";
    buttonTextColor = "#B42318";
    disabled = true;
  } else if (isFull) {
    buttonLabel = "Full";
    buttonBg = "#EEF2F7";
    buttonBorder = "#D5DFEC";
    buttonTextColor = "#64748B";
    disabled = true;
  }

  return (
    <ScalePressable onPress={onPress} scaleTo={0.985} style={[s.tripCard, compact && s.tripCardCompact]}>
      {/* Row 1: Driver | Vehicle Photo */}
      <View style={s.tripRowTop}>
        <View style={s.driverCol}>
          <DriverAvatar
            name={trip.creator_name}
            photo={trip.creator_photo}
            size={compact ? 40 : 44}
            verified={trip.creator_verified}
          />
          <View style={s.driverText}>
            <Text style={s.driverName} numberOfLines={1}>{trip.creator_name}</Text>
            {ratingText ? (
              <View style={s.ratingRow}>
                <Ionicons name="star" size={11} color="#F59E0B" />
                <Text style={s.ratingText}>
                  {ratingText}
                  {tripsCount ? <Text style={s.tripsMuted}> ({tripsCount})</Text> : null}
                </Text>
              </View>
            ) : (
              <Text style={s.tripCodeSmall} numberOfLines={1}>{trip.trip_code}</Text>
            )}
          </View>
        </View>

        <View style={s.vDivider} />

        <View style={s.vehicleCol}>
          <Image
            source={carImageFor(trip.vehicle_type, trip.vehicle_model)}
            style={compact ? s.carThumbSm : s.carThumb}
            resizeMode="contain"
          />
          <View style={{ flexShrink: 1 }}>
            <Text style={s.vehicleModel} numberOfLines={1}>{trip.vehicle_model || trip.vehicle_type}</Text>
            <Text style={s.vehicleReg} numberOfLines={1}>{trip.vehicle_registration}</Text>
          </View>
        </View>
      </View>

      <View style={s.tripDivider} />

      {/* Row 2: Route + Price */}
      <View style={s.tripRowMid}>
        <View style={s.routeWrap}>
          <View style={[s.routeDot, { backgroundColor: colors.royalBlue }]} />
          <Text style={s.routeCity} numberOfLines={1}>{trip.pickup_location}</Text>
          <Ionicons name="arrow-forward" size={13} color="#64748B" />
          <View style={[s.routeDot, { backgroundColor: colors.gold }]} />
          <Text style={s.routeCity} numberOfLines={1}>{trip.destination_location}</Text>
        </View>

        <View style={s.priceBox}>
          <Text style={s.priceValue}>{formatCurrency(trip.fare_per_person)}</Text>
          <Text style={s.priceUnit}>per person</Text>
        </View>
      </View>

      {/* Row 3: Meta chips + Action CTA */}
      <View style={s.tripRowBot}>
        <View style={s.metaWrap}>
          <View style={s.metaItem}>
            <Ionicons name="calendar-outline" size={12} color={colors.textMuted} />
            <Text style={s.metaText}>{formatShortDate(trip.travel_date)}</Text>
          </View>
          <View style={s.metaItem}>
            <Ionicons name="time-outline" size={12} color={colors.textMuted} />
            <Text style={s.metaText}>{formatTime12h(trip.departure_time)}</Text>
          </View>
          <View style={[s.seatsPill, isFull && s.seatsPillFull]}>
            <Text style={[s.seatsText, isFull && s.seatsTextFull]}>
              {isFull ? "Full" : `${trip.available_seats} Left`}
            </Text>
          </View>
          {joinedCount > 0 && !compact ? (
            <View style={s.metaItem}>
              <Ionicons name="people-outline" size={12} color={colors.textMuted} />
              <Text style={s.metaText}>{joinedCount} joined</Text>
            </View>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={buttonLabel}
          disabled={disabled}
          onPress={(e) => {
            e.stopPropagation?.();
            if (onAction) onAction();
            else onPress();
          }}
          style={({ pressed }) => [
            s.joinBtn,
            { backgroundColor: buttonBg, borderColor: buttonBorder },
            pressed && !disabled && { opacity: 0.88 },
          ]}
        >
          <Text style={[s.joinBtnText, { color: buttonTextColor }]}>{buttonLabel}</Text>
          {!disabled && compact ? <Ionicons name="arrow-forward" size={12} color={buttonTextColor} /> : null}
        </Pressable>
      </View>
    </ScalePressable>
  );
}

/** Mini SVG route curve graphic matching Screenshot 6 ("Trip Route" card). */
export function TripRouteVisual({ pickup, destination }: { pickup: string; destination: string }) {
  return (
    <View style={s.routeVisualWrap}>
      <Svg height={46} width="100%" viewBox="0 0 320 46" preserveAspectRatio="none">
        <Path
          d="M 18 32 Q 95 6, 160 23 T 302 18"
          stroke="#CBD5E1"
          strokeWidth={10}
          strokeLinecap="round"
          fill="none"
          opacity={0.3}
        />
        <Path
          d="M 18 32 Q 95 6, 160 23 T 302 18"
          stroke={colors.royalBlue}
          strokeWidth={2.5}
          strokeDasharray="6 5"
          fill="none"
        />
      </Svg>
      <View style={s.routeVisualLabels}>
        <View style={s.routePinItem}>
          <Ionicons name="location" size={16} color={colors.royalBlue} />
          <Text style={s.routePinText} numberOfLines={1}>{pickup}</Text>
        </View>
        <View style={s.carMidBadge}>
          <Ionicons name="car-sport" size={14} color={colors.deepNavy} />
        </View>
        <View style={[s.routePinItem, { justifyContent: "flex-end" }]}>
          <Text style={s.routePinText} numberOfLines={1}>{destination}</Text>
          <Ionicons name="location" size={16} color={colors.gold} />
        </View>
      </View>
    </View>
  );
}

/** Trip Members avatar strip matching Screenshots 5, 6, 7. */
export function TripMembersRow({
  creatorName,
  creatorPhoto,
  passengers = [],
  currentUserId,
  onViewAll,
}: {
  creatorName: string;
  creatorPhoto?: string | null;
  passengers?: TripPassenger[];
  currentUserId?: string;
  onViewAll?: () => void;
}) {
  const totalCount = 1 + passengers.length;
  return (
    <View style={{ gap: 8 }}>
      <View style={s.membersHead}>
        <View style={s.metaItem}>
          <Ionicons name="people" size={16} color={colors.royalBlue} />
          <Text style={s.membersTitle}>Trip Members ({totalCount})</Text>
        </View>
        {onViewAll ? (
          <Pressable onPress={onViewAll} hitSlop={8}>
            <Text style={s.membersLink}>View All ›</Text>
          </Pressable>
        ) : null}
      </View>
      <View style={s.membersList}>
        <View style={s.memberItem}>
          <DriverAvatar name={creatorName} photo={creatorPhoto} size={42} verified />
          <View style={s.creatorTag}><Text style={s.creatorTagText}>Creator</Text></View>
          <Text style={s.memberName} numberOfLines={1}>{creatorName.split(" ")[0]}</Text>
        </View>
        {passengers.slice(0, 4).map((p) => {
          const isMe = Boolean(currentUserId && p.passenger_id === currentUserId);
          return (
            <View key={p.request_id} style={s.memberItem}>
              <DriverAvatar name={p.passenger_name} photo={p.passenger_photo} size={42} />
              <Text style={s.memberName} numberOfLines={1}>
                {isMe ? "You" : p.passenger_name.split(" ")[0]}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Matches screenshot 1 bottom summary strip for a user's created trip. */
export function CreatorSummaryStrip({
  tripCode,
  pendingCount,
  remainingSeats,
  onPress,
}: {
  tripCode: string;
  pendingCount: number;
  remainingSeats: number;
  onPress: () => void;
}) {
  return (
    <ScalePressable onPress={onPress} scaleTo={0.985} style={s.summaryStrip}>
      <View style={s.summaryLeft}>
        <View style={s.summaryIcon}>
          <Ionicons name="car-sport" size={18} color="#0D7A48" />
        </View>
        <View style={{ flexShrink: 1 }}>
          <Text style={s.summaryTitle} numberOfLines={1}>Trip ID: {tripCode}</Text>
          <Text style={s.summarySub} numberOfLines={1}>Your created trip</Text>
        </View>
      </View>

      <View style={s.summaryStats}>
        <View style={s.summaryStatAmber}>
          <Ionicons name="notifications-outline" size={13} color="#D97706" />
          <View>
            <Text style={s.summaryStatNumAmber}>{pendingCount} Pending</Text>
            <Text style={s.summaryStatLbl}>requests</Text>
          </View>
        </View>
        <View style={s.summaryStatGreen}>
          <Ionicons name="people-outline" size={13} color="#0D7A48" />
          <View>
            <Text style={s.summaryStatNumGreen}>{remainingSeats} Seats</Text>
            <Text style={s.summaryStatLbl}>remaining</Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={17} color="#0D7A48" />
      </View>
    </ScalePressable>
  );
}

export function RideShareAuthGate({
  title = "Sign in to use Ride Sharing",
  message = "Create shared trips, send join requests, manage passengers and receive live updates with your BSH Taxi account.",
}: {
  title?: string;
  message?: string;
}) {
  return (
    <View style={s.gateCard}>
      <View style={s.gateIcon}>
        <Ionicons name="lock-closed" size={26} color={colors.royalBlue} />
      </View>
      <Text style={s.gateTitle}>{title}</Text>
      <Text style={s.gateText}>{message}</Text>
      <Button
        label="Sign in / Create Account"
        variant="gold"
        onPress={() => router.push("/login")}
        style={{ width: "100%" }}
      />
    </View>
  );
}

export function RideShareEmptyState({
  icon = "car-outline",
  title,
  message,
  actionLabel,
  onAction,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={s.emptyCard}>
      <View style={s.emptyIcon}>
        <Ionicons name={icon} size={26} color="#0D7A48" />
      </View>
      <Text style={s.emptyTitle}>{title}</Text>
      <Text style={s.emptyText}>{message}</Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} variant="primary" onPress={onAction} style={{ width: "100%", marginTop: 4 }} />
      ) : null}
    </View>
  );
}

export function RideShareErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <View style={s.errorBanner}>
      <Ionicons name="alert-circle" size={19} color={colors.danger} style={{ marginTop: 1 }} />
      <View style={{ flex: 1, gap: 6 }}>
        <Text style={s.errorText}>{message}</Text>
        {onRetry ? (
          <Pressable onPress={onRetry} hitSlop={8}>
            <Text style={s.retryText}>Tap to retry</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  heroBg: { backgroundColor: colors.deepNavy },
  heroInner: { paddingHorizontal: 14 },
  heroTopBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  heroTopLeft: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
  heroCircleBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.24)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroLogo: { width: 142, height: 36, flexShrink: 1 },
  heroTopActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  heroDot: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.gold,
    borderWidth: 1.5,
    borderColor: colors.deepNavy,
  },
  heroAvatarBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.royalBlue,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroAvatarText: { fontFamily: fonts.bold, fontSize: 15, color: "#FFFFFF" },
  heroTitleRow: { marginTop: 14, flexDirection: "row", alignItems: "center", gap: 10 },
  heroIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255,184,0,0.16)",
    borderWidth: 1,
    borderColor: "rgba(255,184,0,0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroTitle: { flex: 1, fontFamily: fonts.heading, fontSize: 25, lineHeight: 30, color: "#FFFFFF" },
  heroSubtitle: { marginTop: 5, fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: "#DCE8FF" },
  heroCentered: { marginTop: 14, alignItems: "center", gap: 6 },
  heroCenteredIcon: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: colors.success,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.35)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },

  badge: { borderRadius: 999, borderWidth: 1, paddingHorizontal: 9, paddingVertical: 3, alignSelf: "flex-start" },
  badgeText: { fontFamily: fonts.bold, fontSize: 10.5 },

  verifiedDot: {
    position: "absolute",
    right: -1,
    bottom: -1,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.success,
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },

  amenityRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  amenityChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#F4F8FF",
    borderWidth: 1,
    borderColor: "#E2EAF5",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  amenityText: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.deepNavy },

  tripCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#DCE7F5",
    padding: 12,
    gap: 9,
    shadowColor: colors.deepNavy,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  tripCardCompact: { padding: 10, gap: 7, borderRadius: 16 },
  tripRowTop: { flexDirection: "row", alignItems: "center", gap: 9 },
  driverCol: { flex: 1.05, flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
  driverText: { flex: 1, gap: 1, minWidth: 0 },
  driverName: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  ratingText: { fontFamily: fonts.bold, fontSize: 11, color: colors.deepNavy },
  tripsMuted: { fontFamily: fonts.body, color: colors.textMuted },
  tripCodeSmall: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.royalBlue },
  vDivider: { width: 1, height: 34, backgroundColor: "#E6EEF8" },
  vehicleCol: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6, minWidth: 0 },
  carThumb: { width: 56, height: 34 },
  carThumbSm: { width: 46, height: 28 },
  vehicleModel: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.deepNavy },
  vehicleReg: { fontFamily: fonts.semibold, fontSize: 9.8, color: colors.textMuted },

  tripDivider: { height: 1, backgroundColor: "#EEF3FA" },
  tripRowMid: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  routeWrap: { flex: 1, flexDirection: "row", alignItems: "center", gap: 5, minWidth: 0 },
  routeDot: { width: 8, height: 8, borderRadius: 4 },
  routeCity: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.deepNavy, flexShrink: 1 },
  priceBox: {
    backgroundColor: "#FFF8E6",
    borderWidth: 1,
    borderColor: "#FCE5AE",
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: "center",
    minWidth: 74,
  },
  priceValue: { fontFamily: fonts.bold, fontSize: 15, color: colors.deepNavy },
  priceUnit: { fontFamily: fonts.semibold, fontSize: 9, color: "#78350F", marginTop: -1 },

  tripRowBot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  metaWrap: { flex: 1, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 7 },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 3 },
  metaText: { fontFamily: fonts.semibold, fontSize: 11, color: colors.textMuted },
  seatsPill: { backgroundColor: "#E8F8F0", borderRadius: 999, paddingHorizontal: 7, paddingVertical: 2 },
  seatsPillFull: { backgroundColor: "#FFF4DB" },
  seatsText: { fontFamily: fonts.bold, fontSize: 10, color: "#0D7A48" },
  seatsTextFull: { color: "#9A6200" },

  joinBtn: {
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    paddingHorizontal: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
  joinBtnText: { fontFamily: fonts.bold, fontSize: 11.5 },

  routeVisualWrap: {
    backgroundColor: "#F6FAFF",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#E2EAF5",
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 4,
  },
  routeVisualLabels: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  routePinItem: { flex: 1, flexDirection: "row", alignItems: "center", gap: 4, minWidth: 0 },
  routePinText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.deepNavy, flexShrink: 1 },
  carMidBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },

  membersHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  membersTitle: { fontFamily: fonts.bold, fontSize: 13.5, color: colors.deepNavy },
  membersLink: { fontFamily: fonts.bold, fontSize: 12, color: colors.royalBlue },
  membersList: { flexDirection: "row", gap: 14, alignItems: "flex-start" },
  memberItem: { alignItems: "center", gap: 3, width: 54 },
  creatorTag: { backgroundColor: colors.royalBlue, borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1, marginTop: -8 },
  creatorTagText: { fontFamily: fonts.bold, fontSize: 8.5, color: "#FFFFFF" },
  memberName: { fontFamily: fonts.semibold, fontSize: 10.5, color: colors.deepNavy, textAlign: "center" },

  summaryStrip: {
    backgroundColor: "#E8F8F0",
    borderWidth: 1,
    borderColor: "#BDEBD4",
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 9,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  summaryLeft: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  summaryIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  summaryTitle: { fontFamily: fonts.bold, fontSize: 12, color: colors.deepNavy },
  summarySub: { fontFamily: fonts.body, fontSize: 10, color: "#475569" },
  summaryStats: { flexDirection: "row", alignItems: "center", gap: 6 },
  summaryStatAmber: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#FFF4DB", borderRadius: 10, paddingHorizontal: 7, paddingVertical: 4 },
  summaryStatGreen: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: "#FFFFFF", borderRadius: 10, paddingHorizontal: 7, paddingVertical: 4 },
  summaryStatNumAmber: { fontFamily: fonts.bold, fontSize: 10.5, color: "#9A6200" },
  summaryStatNumGreen: { fontFamily: fonts.bold, fontSize: 10.5, color: "#0D7A48" },
  summaryStatLbl: { fontFamily: fonts.body, fontSize: 9, color: "#64748B", marginTop: -1 },

  gateCard: { backgroundColor: "#FFFFFF", borderRadius: 20, borderWidth: 1, borderColor: "#DCE7F5", padding: 22, alignItems: "center", gap: 10 },
  gateIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#EBF3FF", alignItems: "center", justifyContent: "center" },
  gateTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.deepNavy, textAlign: "center" },
  gateText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textMuted, textAlign: "center" },

  emptyCard: { backgroundColor: "#FFFFFF", borderRadius: 18, borderWidth: 1, borderColor: "#DCE7F5", padding: 20, alignItems: "center", gap: 8 },
  emptyIcon: { width: 50, height: 50, borderRadius: 25, backgroundColor: "#E8F8F0", alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 15.5, color: colors.deepNavy, textAlign: "center" },
  emptyText: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: colors.textMuted, textAlign: "center" },

  errorBanner: { flexDirection: "row", alignItems: "flex-start", gap: 9, backgroundColor: "#FEF3F2", borderWidth: 1, borderColor: "#FECDCA", borderRadius: 14, padding: 12 },
  errorText: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 18, color: "#B42318" },
  retryText: { fontFamily: fonts.bold, fontSize: 12, color: colors.royalBlue },
});
