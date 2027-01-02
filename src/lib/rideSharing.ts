// Shared formatting, validation, and status helpers for BSH Taxi Ride Sharing.

import type { ImageSourcePropType } from "react-native";
import { ApiError } from "./api";
import type { JoinRequestStatus, TripStatus, VehicleType } from "./rideSharingApi";

const CAR_DZIRE = require("../../assets/cars/Dzire-taxi-services-in-visakhapatnam-bshtaxiservices.webp");
const CAR_ERTIGA = require("../../assets/cars/ertiga-taxi-services-in-visakhapatnam-bshtaxiservices.webp");
const CAR_INNOVA = require("../../assets/cars/innova-crysta-in-vizag-bshtaxiservices.webp");
const CAR_TEMPO = require("../../assets/cars/17-seater-tempo-traveller-bshtaxiservices.webp");

/** Maps vehicle type or model name to the matching bundled BSH Taxi photo. */
export function carImageFor(vehicleType?: string | null, vehicleModel?: string | null): ImageSourcePropType {
  const hay = `${vehicleType ?? ""} ${vehicleModel ?? ""}`.toLowerCase();
  if (hay.includes("tempo") || hay.includes("traveller") || hay.includes("17")) return CAR_TEMPO;
  if (hay.includes("innova") || hay.includes("crysta") || hay.includes("fortuner") || hay.includes("suv")) return CAR_INNOVA;
  if (hay.includes("ertiga") || hay.includes("muv") || hay.includes("xl6") || hay.includes("marazzo")) return CAR_ERTIGA;
  return CAR_DZIRE;
}

export const VEHICLE_TYPES: { id: VehicleType; label: string; defaultSeats: number }[] = [
  { id: "Hatchback", label: "Hatchback", defaultSeats: 4 },
  { id: "Sedan", label: "Sedan (Dzire / Etios)", defaultSeats: 4 },
  { id: "SUV", label: "SUV", defaultSeats: 6 },
  { id: "MUV", label: "MUV (Ertiga)", defaultSeats: 6 },
  { id: "Innova Crysta", label: "Innova Crysta", defaultSeats: 7 },
  { id: "Tempo Traveller", label: "Tempo Traveller", defaultSeats: 17 },
];

export const TRIP_STATUS_META: Record<TripStatus, { label: string; bg: string; color: string; border: string }> = {
  open: { label: "Open", bg: "#E8F8F0", color: "#0D7A48", border: "#BDEBD4" },
  full: { label: "Full", bg: "#FFF4DB", color: "#9A6200", border: "#FCE5AE" },
  in_progress: { label: "In Progress", bg: "#EBF3FF", color: "#0755D9", border: "#C7DAFF" },
  completed: { label: "Completed", bg: "#EEF2F7", color: "#334155", border: "#D5DFEC" },
  cancelled: { label: "Cancelled", bg: "#FEF3F2", color: "#B42318", border: "#FECDCA" },
};

export const REQUEST_STATUS_META: Record<JoinRequestStatus, { label: string; bg: string; color: string; border: string }> = {
  pending: { label: "Pending", bg: "#FFF4DB", color: "#9A6200", border: "#FCE5AE" },
  accepted: { label: "Accepted", bg: "#E8F8F0", color: "#0D7A48", border: "#BDEBD4" },
  rejected: { label: "Rejected", bg: "#FEF3F2", color: "#B42318", border: "#FECDCA" },
  cancelled: { label: "Cancelled", bg: "#EEF2F7", color: "#475569", border: "#D5DFEC" },
};

export function formatShortDate(isoDate?: string | null): string {
  if (!isoDate) return "—";
  const clean = String(isoDate).slice(0, 10);
  const parts = clean.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return clean;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (d.getTime() === today.getTime()) return "Today";
  if (d.getTime() === tomorrow.getTime()) return "Tomorrow";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: d.getFullYear() !== today.getFullYear() ? "numeric" : undefined });
}

export function formatTime12h(timeStr?: string | null): string {
  if (!timeStr) return "";
  const [hhRaw, mmRaw] = String(timeStr).split(":");
  const hh = Number(hhRaw);
  const mm = Number(mmRaw);
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return String(timeStr).slice(0, 5);
  const period = hh >= 12 ? "PM" : "AM";
  const h12 = hh % 12 === 0 ? 12 : hh % 12;
  return `${h12}:${String(mm).padStart(2, "0")} ${period}`;
}

export function formatTripDateTime(dateStr?: string | null, timeStr?: string | null): string {
  const date = formatShortDate(dateStr);
  const time = formatTime12h(timeStr);
  return time ? `${date}, ${time}` : date;
}

export function formatRelativeTime(iso?: string | null): string {
  if (!iso) return "";
  const ts = new Date(iso).getTime();
  if (!Number.isFinite(ts)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

export function initialsOf(name?: string | null): string {
  const clean = (name || "U").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return clean.slice(0, 2).toUpperCase();
}

export function computeFarePerPerson(totalFare: number, sharedSeats: number): number {
  if (!Number.isFinite(totalFare) || totalFare <= 0 || !Number.isFinite(sharedSeats) || sharedSeats <= 0) {
    return 0;
  }
  return Math.ceil(totalFare / sharedSeats);
}

/** Friendly, honest error text — specifically clarifies when the backend patch isn't deployed yet. */
export function describeRideShareError(err: unknown): { message: string; isEndpointMissing: boolean; isAuthRequired: boolean } {
  if (err instanceof ApiError) {
    if (err.status === 401 || err.code === "AUTH_REQUIRED" || err.code === "SESSION_EXPIRED") {
      return {
        message: "Please sign in to continue with Ride Sharing.",
        isEndpointMissing: false,
        isAuthRequired: true,
      };
    }
    if (err.status === 404 || err.status === 405 || err.status === 501) {
      return {
        message:
          "Ride Sharing backend endpoints are not live yet on the server. Deploy the included backend migration & routes (backend/RIDE_SHARING_BACKEND.md) to enable live trips.",
        isEndpointMissing: true,
        isAuthRequired: false,
      };
    }
    return { message: err.message, isEndpointMissing: false, isAuthRequired: false };
  }
  return {
    message: err instanceof Error ? err.message : "Something went wrong. Please try again.",
    isEndpointMissing: false,
    isAuthRequired: false,
  };
}

/** Normalize Indian vehicle registration number (uppercase, trimmed). */
export function normalizeRegNumber(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9 -]/g, "").replace(/\s+/g, " ").trim();
}
