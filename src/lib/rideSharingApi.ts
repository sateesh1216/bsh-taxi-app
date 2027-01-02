// =============================================================================
// RIDE SHARING API CLIENT (app -> BSH backend)
// Reuses apiRequest from ./api so X-Company-Key, Bearer JWT, and automatic
// token refresh work identically to the rest of the app.
// No dummy/mock data is ever returned here.
// =============================================================================

import { apiRequest } from "./api";

export type TripStatus = "open" | "full" | "in_progress" | "completed" | "cancelled";
export type JoinRequestStatus = "pending" | "accepted" | "rejected" | "cancelled";
export type VehicleType = "Hatchback" | "Sedan" | "SUV" | "MUV" | "Innova Crysta" | "Tempo Traveller";

export interface SharedTrip {
  id: string;
  trip_code: string;
  creator_id: string;
  creator_name: string;
  creator_phone?: string | null;
  creator_photo?: string | null;
  creator_rating?: number | null;
  creator_reviews?: number | null;
  creator_trips_count?: number | null;
  creator_verified?: boolean;
  pickup_location: string;
  destination_location: string;
  via_locations: string[];
  trip_mode?: "one_way" | "round_trip";
  travel_date: string; // YYYY-MM-DD
  departure_time: string; // HH:MM or HH:MM:SS
  arrival_time?: string | null;
  duration_label?: string | null;
  distance_km?: number | null;
  eta_label?: string | null;
  live_lat?: number | null;
  live_lng?: number | null;
  vehicle_type: VehicleType | string;
  vehicle_model: string;
  vehicle_registration: string;
  amenities?: string[];
  total_seats: number;
  shared_seats: number;
  available_seats: number;
  total_fare: number;
  fare_per_person: number;
  instructions?: string | null;
  status: TripStatus;
  pending_requests_count?: number;
  accepted_passengers_count?: number;
  is_owner?: boolean;
  my_request?: TripJoinRequest | null;
  my_rating?: number | null;
  passengers?: TripPassenger[];
  created_at: string;
  updated_at?: string;
}

export interface TripPassenger {
  request_id: string;
  booking_code?: string | null;
  passenger_id: string;
  passenger_name: string;
  passenger_phone?: string | null;
  passenger_photo?: string | null;
  seats_requested: number;
  pickup_location: string;
  destination_location: string;
  total_fare: number;
  status: JoinRequestStatus;
}

export interface TripJoinRequest {
  id: string;
  trip_id: string;
  trip_code?: string;
  booking_code?: string | null;
  passenger_id: string;
  passenger_name: string;
  passenger_phone?: string | null;
  passenger_photo?: string | null;
  passenger_rating?: number | null;
  passenger_trips_count?: number | null;
  creator_id?: string;
  creator_name?: string;
  creator_phone?: string | null;
  creator_photo?: string | null;
  creator_rating?: number | null;
  creator_reviews?: number | null;
  creator_verified?: boolean;
  vehicle_model?: string;
  vehicle_type?: string;
  vehicle_registration?: string;
  trip_pickup?: string;
  trip_destination?: string;
  trip_status?: TripStatus;
  travel_date?: string;
  departure_time?: string;
  pickup_location: string;
  destination_location: string;
  seats_requested: number;
  fare_per_person: number;
  total_fare: number;
  notes?: string | null;
  response_note?: string | null;
  status: JoinRequestStatus;
  created_at: string;
  updated_at?: string;
}

export interface RideSharingNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  trip_id?: string | null;
  request_id?: string | null;
  is_read: boolean;
  created_at: string;
}

export interface RideCreatorProfile {
  user_id: string;
  full_name: string;
  phone?: string | null;
  email?: string | null;
  photo_url?: string | null;
  driving_license_number: string;
  aadhaar_last4?: string | null;
  vehicle_type: VehicleType | string;
  vehicle_model: string;
  vehicle_registration: string;
  seating_capacity: number;
  rc_number?: string | null;
  insurance_number?: string | null;
  commercial_permit_number?: string | null;
  verification_status: "pending" | "verified" | "rejected";
  rating?: number | null;
  reviews_count?: number;
  is_active: boolean;
  created_at?: string;
}

export interface RideSharingStats {
  total_created_trips: number;
  total_joined_trips: number;
  total_passengers: number;
  pending_incoming_requests: number;
  total_earnings: number;
  net_earnings: number;
}

export interface MyTripsDashboard {
  created: SharedTrip[];
  joined: TripJoinRequest[];
  pendingRequests: TripJoinRequest[];
  acceptedRequests: TripJoinRequest[];
  completed: SharedTrip[];
  cancelled: SharedTrip[];
  completedJoined: TripJoinRequest[];
  cancelledJoined: TripJoinRequest[];
  stats: RideSharingStats;
}

export interface SearchTripsParams {
  pickup?: string;
  destination?: string;
  date?: string; // YYYY-MM-DD
  passengers?: number;
  minBudget?: number;
  maxBudget?: number;
  sort?: "fare_asc" | "time_asc" | "seats_desc" | "rating_desc";
  limit?: number;
}

export interface CreateTripPayload {
  pickup_location: string;
  destination_location: string;
  via_locations: string[];
  trip_mode?: "one_way" | "round_trip";
  travel_date: string; // YYYY-MM-DD
  departure_time: string; // HH:MM
  vehicle_type: VehicleType | string;
  vehicle_model: string;
  vehicle_registration: string;
  amenities?: string[];
  total_seats: number;
  shared_seats: number;
  total_fare: number;
  fare_per_person: number;
  instructions?: string;
}

export interface TripReview {
  id: string;
  trip_id: string;
  trip_code?: string;
  route_label?: string;
  travel_date?: string;
  reviewer_name: string;
  reviewer_photo?: string | null;
  rating: number;
  feedback?: string | null;
  created_at: string;
}

export interface ReviewsSummary {
  average_rating: number;
  total_reviews: number;
  positive_count: number;
  neutral_count: number;
  negative_count: number;
  breakdown: Record<number, number>; // 1..5 -> count
  reviews: TripReview[];
}

export interface EarningsPeriodPoint {
  label: string;
  earnings: number;
  trips: number;
}

export interface EarningsPayout {
  id: string;
  reference: string;
  amount: number;
  status: "paid" | "pending" | "processing";
  paid_at: string;
}

export interface CreatorEarningsAnalytics {
  period: "daily" | "weekly" | "monthly" | "custom";
  total_trips: number;
  total_passengers: number;
  total_earnings: number;
  platform_fee: number;
  net_earnings: number;
  trend: EarningsPeriodPoint[];
  payouts: EarningsPayout[];
}

export interface TripPaymentItem {
  request_id: string;
  passenger_name: string;
  passenger_photo?: string | null;
  seats_booked: number;
  seat_labels?: string[];
  amount: number;
  status: "paid" | "pending";
}

export interface TripEarningsDetail {
  trip: SharedTrip;
  total_fare: number;
  collected_amount: number;
  pending_amount: number;
  platform_fee: number;
  net_earnings: number;
  payments: TripPaymentItem[];
}

export interface CreateJoinRequestPayload {
  seats_requested: number;
  pickup_location: string;
  destination_location: string;
  notes?: string;
}

export interface SaveCreatorProfilePayload {
  driving_license_number: string;
  aadhaar_number: string;
  vehicle_type: VehicleType | string;
  vehicle_model: string;
  vehicle_registration: string;
  seating_capacity: number;
  rc_number?: string;
  insurance_number?: string;
  commercial_permit_number?: string;
}

function toQuery(params: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      sp.append(k, String(v).trim());
    }
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

/** GET /api/ride-sharing/trips */
export async function searchSharedTrips(params: SearchTripsParams = {}): Promise<SharedTrip[]> {
  const q = toQuery({
    pickup: params.pickup,
    destination: params.destination,
    date: params.date,
    passengers: params.passengers,
    minBudget: params.minBudget,
    maxBudget: params.maxBudget,
    sort: params.sort,
    limit: params.limit ?? 30,
  });
  const data = await apiRequest<{ trips?: SharedTrip[] } | SharedTrip[]>(`/ride-sharing/trips${q}`, {
    auth: "optional",
  });
  if (Array.isArray(data)) return data;
  return data?.trips ?? [];
}

/** GET /api/ride-sharing/trips/:id */
export async function getSharedTrip(tripId: string): Promise<SharedTrip> {
  const data = await apiRequest<{ trip?: SharedTrip } | SharedTrip>(
    `/ride-sharing/trips/${encodeURIComponent(tripId)}`,
    { auth: "optional" },
  );
  if (data && typeof data === "object" && "trip" in data && data.trip) return data.trip;
  return data as SharedTrip;
}

/** POST /api/ride-sharing/trips */
export async function createSharedTrip(payload: CreateTripPayload): Promise<SharedTrip> {
  const data = await apiRequest<{ trip?: SharedTrip } | SharedTrip>("/ride-sharing/trips", {
    method: "POST",
    auth: "required",
    body: payload,
  });
  if (data && typeof data === "object" && "trip" in data && data.trip) return data.trip;
  return data as SharedTrip;
}

/** PATCH /api/ride-sharing/trips/:id/status */
export async function updateTripStatus(
  tripId: string,
  status: "completed" | "cancelled" | "in_progress",
  reason?: string,
): Promise<SharedTrip> {
  const data = await apiRequest<{ trip?: SharedTrip } | SharedTrip>(
    `/ride-sharing/trips/${encodeURIComponent(tripId)}/status`,
    {
      method: "PATCH",
      auth: "required",
      body: { status, reason },
    },
  );
  if (data && typeof data === "object" && "trip" in data && data.trip) return data.trip;
  return data as SharedTrip;
}

/** POST /api/ride-sharing/trips/:id/requests */
export async function sendJoinRequest(
  tripId: string,
  payload: CreateJoinRequestPayload,
): Promise<TripJoinRequest> {
  const data = await apiRequest<{ request?: TripJoinRequest } | TripJoinRequest>(
    `/ride-sharing/trips/${encodeURIComponent(tripId)}/requests`,
    {
      method: "POST",
      auth: "required",
      body: payload,
    },
  );
  if (data && typeof data === "object" && "request" in data && data.request) return data.request;
  return data as TripJoinRequest;
}

/** GET /api/ride-sharing/requests/incoming */
export async function listIncomingRequests(params: { tripId?: string; status?: JoinRequestStatus } = {}): Promise<TripJoinRequest[]> {
  const q = toQuery({ tripId: params.tripId, status: params.status });
  const data = await apiRequest<{ requests?: TripJoinRequest[] } | TripJoinRequest[]>(
    `/ride-sharing/requests/incoming${q}`,
    { auth: "required" },
  );
  if (Array.isArray(data)) return data;
  return data?.requests ?? [];
}

/** POST /api/ride-sharing/requests/:requestId/respond */
export async function respondToJoinRequest(
  requestId: string,
  action: "accept" | "reject",
  note?: string,
): Promise<{ request: TripJoinRequest; trip?: SharedTrip }> {
  return apiRequest<{ request: TripJoinRequest; trip?: SharedTrip }>(
    `/ride-sharing/requests/${encodeURIComponent(requestId)}/respond`,
    {
      method: "POST",
      auth: "required",
      body: { action, note },
    },
  );
}

/** POST /api/ride-sharing/requests/:requestId/cancel */
export async function cancelJoinRequest(requestId: string, reason?: string): Promise<TripJoinRequest> {
  const data = await apiRequest<{ request?: TripJoinRequest } | TripJoinRequest>(
    `/ride-sharing/requests/${encodeURIComponent(requestId)}/cancel`,
    {
      method: "POST",
      auth: "required",
      body: { reason },
    },
  );
  if (data && typeof data === "object" && "request" in data && data.request) return data.request;
  return data as TripJoinRequest;
}

/** GET /api/ride-sharing/my-trips */
export async function getMyTripsDashboard(): Promise<MyTripsDashboard> {
  const data = await apiRequest<Partial<MyTripsDashboard>>("/ride-sharing/my-trips", { auth: "required" });
  return {
    created: data?.created ?? [],
    joined: data?.joined ?? [],
    pendingRequests: data?.pendingRequests ?? [],
    acceptedRequests: data?.acceptedRequests ?? [],
    completed: data?.completed ?? [],
    cancelled: data?.cancelled ?? [],
    completedJoined: data?.completedJoined ?? [],
    cancelledJoined: data?.cancelledJoined ?? [],
    stats: {
      total_created_trips: data?.stats?.total_created_trips ?? 0,
      total_joined_trips: data?.stats?.total_joined_trips ?? 0,
      total_passengers: data?.stats?.total_passengers ?? 0,
      pending_incoming_requests: data?.stats?.pending_incoming_requests ?? 0,
      total_earnings: Number(data?.stats?.total_earnings ?? 0),
      net_earnings: Number(data?.stats?.net_earnings ?? 0),
    },
  };
}

/** GET /api/ride-sharing/notifications */
export async function listRideNotifications(): Promise<{
  notifications: RideSharingNotification[];
  unreadCount: number;
}> {
  const data = await apiRequest<{
    notifications?: RideSharingNotification[];
    unreadCount?: number;
  }>("/ride-sharing/notifications", { auth: "required" });
  const list = data?.notifications ?? [];
  return {
    notifications: list,
    unreadCount: typeof data?.unreadCount === "number" ? data.unreadCount : list.filter((n) => !n.is_read).length,
  };
}

/** PATCH /api/ride-sharing/notifications/:id/read */
export function markRideNotificationRead(id: string) {
  return apiRequest<unknown>(`/ride-sharing/notifications/${encodeURIComponent(id)}/read`, {
    method: "PATCH",
    auth: "required",
  });
}

/** PATCH /api/ride-sharing/notifications/read-all */
export function markAllRideNotificationsRead() {
  return apiRequest<unknown>("/ride-sharing/notifications/read-all", {
    method: "PATCH",
    auth: "required",
  });
}

/** GET /api/ride-sharing/creator-profile */
export async function getCreatorProfile(): Promise<RideCreatorProfile | null> {
  const data = await apiRequest<{ profile?: RideCreatorProfile | null } | RideCreatorProfile | null>(
    "/ride-sharing/creator-profile",
    { auth: "required" },
  );
  if (!data) return null;
  if (typeof data === "object" && "profile" in data) return data.profile ?? null;
  return data as RideCreatorProfile;
}

/** PUT /api/ride-sharing/creator-profile */
export async function saveCreatorProfile(payload: SaveCreatorProfilePayload): Promise<RideCreatorProfile> {
  const data = await apiRequest<{ profile?: RideCreatorProfile } | RideCreatorProfile>(
    "/ride-sharing/creator-profile",
    {
      method: "PUT",
      auth: "required",
      body: payload,
    },
  );
  if (data && typeof data === "object" && "profile" in data && data.profile) return data.profile;
  return data as RideCreatorProfile;
}

/** POST /api/ride-sharing/trips/:id/rate */
export function submitTripRating(tripId: string, rating: number, feedback?: string) {
  return apiRequest<{ rating: number; feedback?: string | null }>(
    `/ride-sharing/trips/${encodeURIComponent(tripId)}/rate`,
    {
      method: "POST",
      auth: "required",
      body: { rating, feedback: feedback?.trim() || undefined },
    },
  );
}

/** GET /api/ride-sharing/earnings?period=monthly */
export async function getCreatorEarnings(
  period: "daily" | "weekly" | "monthly" | "custom" = "monthly",
): Promise<CreatorEarningsAnalytics> {
  const data = await apiRequest<Partial<CreatorEarningsAnalytics>>(
    `/ride-sharing/earnings?period=${encodeURIComponent(period)}`,
    { auth: "required" },
  );
  return {
    period: data?.period ?? period,
    total_trips: Number(data?.total_trips ?? 0),
    total_passengers: Number(data?.total_passengers ?? 0),
    total_earnings: Number(data?.total_earnings ?? 0),
    platform_fee: Number(data?.platform_fee ?? 0),
    net_earnings: Number(data?.net_earnings ?? 0),
    trend: Array.isArray(data?.trend) ? data.trend : [],
    payouts: Array.isArray(data?.payouts) ? data.payouts : [],
  };
}

/** GET /api/ride-sharing/trips/:id/earnings */
export async function getTripEarnings(tripId: string): Promise<TripEarningsDetail> {
  return apiRequest<TripEarningsDetail>(
    `/ride-sharing/trips/${encodeURIComponent(tripId)}/earnings`,
    { auth: "required" },
  );
}

/** GET /api/ride-sharing/reviews */
export async function getCreatorReviews(): Promise<ReviewsSummary> {
  const data = await apiRequest<Partial<ReviewsSummary>>("/ride-sharing/reviews", { auth: "required" });
  return {
    average_rating: Number(data?.average_rating ?? 0),
    total_reviews: Number(data?.total_reviews ?? 0),
    positive_count: Number(data?.positive_count ?? 0),
    neutral_count: Number(data?.neutral_count ?? 0),
    negative_count: Number(data?.negative_count ?? 0),
    breakdown: data?.breakdown ?? { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    reviews: Array.isArray(data?.reviews) ? data.reviews : [],
  };
}
