# BSH Taxi Ride Sharing — Backend Integration Guide

All mobile screens call `${EXPO_PUBLIC_API_URL}/api/ride-sharing/*` with:
- `X-Company-Key: BSH`
- `Authorization: Bearer <access_token>` (handled automatically by `src/lib/api.ts`)
- Response envelope: `{ success: true, data: ... }` or `{ success: false, message: "...", code: "..." }`

## 1. Run the SQL Migration

Apply [ride_sharing_migration.sql](./ride_sharing_migration.sql) against your PostgreSQL database (`https://accountsdatabase.in` backend DB).

## 2. Required Endpoints

| Method | Path | Auth | Purpose |
|---|---|---|---|
| `GET` | `/api/ride-sharing/trips` | Optional | Search open shared trips (`pickup`, `destination`, `date`, `passengers`, `minBudget`, `maxBudget`, `sort`, `limit`) |
| `GET` | `/api/ride-sharing/trips/:id` | Optional | Full trip details + caller's `my_request` + `passengers` (if owner) |
| `POST` | `/api/ride-sharing/trips` | Required | Publish a new trip (generates unique `trip_code` like `BSH7842`) |
| `PATCH` | `/api/ride-sharing/trips/:id/status` | Required (owner) | Mark `in_progress`, `completed`, or `cancelled` and notify accepted passengers |
| `POST` | `/api/ride-sharing/trips/:id/requests` | Required | Create join request (blocks own trip, duplicates, full/past/cancelled trips, overbooking) |
| `GET` | `/api/ride-sharing/requests/incoming` | Required | Creator's incoming requests (`tripId?`, `status?`) |
| `POST` | `/api/ride-sharing/requests/:requestId/respond` | Required (owner) | Atomic `accept` or `reject` with row locking (`FOR UPDATE`) |
| `POST` | `/api/ride-sharing/requests/:requestId/cancel` | Required (passenger) | Cancel pending/accepted request; restores seats if previously accepted |
| `GET` | `/api/ride-sharing/my-trips` | Required | Returns `{ created, joined, pendingRequests, acceptedRequests, completed, cancelled, completedJoined, cancelledJoined, stats }` |
| `GET` | `/api/ride-sharing/notifications` | Required | Returns `{ notifications, unreadCount }` |
| `PATCH` | `/api/ride-sharing/notifications/:id/read` | Required | Mark one notification read |
| `PATCH` | `/api/ride-sharing/notifications/read-all` | Required | Mark all notifications read |
| `GET` | `/api/ride-sharing/creator-profile` | Required | Returns `{ profile }` for signed-in user |
| `PUT` | `/api/ride-sharing/creator-profile` | Required | Upsert Ride Creator & vehicle profile (store Aadhaar hashed + last 4 only) |
| `POST` | `/api/ride-sharing/trips/:id/rate` | Required | Submit 1–5 star rating & feedback after trip completion (`UNIQUE (trip_id, rater_id)`) |
| `GET` | `/api/ride-sharing/earnings` | Required | Creator earnings & trend analytics (`period=daily|weekly|monthly|custom`) + payout history |
| `GET` | `/api/ride-sharing/trips/:id/earnings` | Required (owner) | Per-trip passenger payment breakdown, collected vs pending, platform fee & net earnings |
| `GET` | `/api/ride-sharing/reviews` | Required | Creator ratings summary (5★–1★ breakdown, positive/neutral/negative counts, reviews list) |

## 3. Atomic Accept Transaction (Prevents Overbooking)

```sql
BEGIN;

SELECT id, creator_id, available_seats, status
FROM shared_trips
WHERE id = $1 AND company_key = $2
FOR UPDATE;

-- Verify: caller === creator_id
-- Verify: request.status === 'pending'
-- Verify: trip.status === 'open'
-- Verify: trip.available_seats >= request.seats_requested

UPDATE shared_trips
SET available_seats = available_seats - $seats,
    status = CASE WHEN available_seats - $seats = 0 THEN 'full' ELSE 'open' END
WHERE id = $1;

UPDATE ride_join_requests
SET status = 'accepted',
    booking_code = $booking_code
WHERE id = $request_id;

INSERT INTO ride_bookings (company_key, booking_code, trip_id, request_id, passenger_id, creator_id, seats_booked, fare_per_person, total_fare)
VALUES ($company_key, $booking_code, $1, $request_id, $passenger_id, $creator_id, $seats, $fare_per_person, $total_fare);

INSERT INTO ride_sharing_notifications (company_key, user_id, type, title, message, trip_id, request_id)
VALUES ($company_key, $passenger_id, 'request_accepted', 'Join Request Accepted', 'Your seat(s) are confirmed!', $1, $request_id);

COMMIT;
```

## 4. Security & Validation Rules (Server-Side)

1. Always scope every query by `company_key` (`X-Company-Key` header).
2. Derive `creator_id` and `passenger_id` exclusively from the verified JWT — never trust client-sent user IDs.
3. Recompute `total_fare = fare_per_person * seats_requested` on the server.
4. Reject joining your own trip with `400 CANNOT_JOIN_OWN_TRIP`.
5. Unique partial index `uq_active_join_request` prevents duplicate active join requests (`409 DUPLICATE_REQUEST`).
6. Mask driver/passenger phone numbers until a join request is `accepted` (or viewer is the trip creator).
7. Never store raw Aadhaar numbers — store salted hash + `aadhaar_last4`.

## 5. Environment Variables (Mobile App)

No new environment variables are required! Ride Sharing reuses the existing variables in `.env`:

```env
EXPO_PUBLIC_API_URL=https://accountsdatabase.in
EXPO_PUBLIC_COMPANY_KEY=BSH
```
