# Timezone Handling

## Current Implementation (Verified)

### Backend (Express + Prisma + PostgreSQL)

**Storage:**
- PostgreSQL `TIMESTAMP WITH TIME ZONE` columns store dates as UTC
- Prisma `DateTime` type maps to PostgreSQL timestamps
- Example fields: `Booking.startDate`, `Booking.endDate`, `Booking.createdAt`

**Controller Logic:**
- `bookingController.ts` uses `new Date(dateString)` to parse incoming dates
- Date calculations use UTC timestamps:
  ```typescript
  const dayCount = Math.ceil(
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
  );
  ```
- Comparisons (`start >= end`, `start <= now`) work correctly with UTC timestamps
- No explicit timezone conversion in backend code

**API Responses:**
- Dates are returned as ISO 8601 strings (e.g., `"2026-02-01T00:00:00.000Z"`)
- The `Z` suffix indicates UTC timezone

### Frontend (Next.js + React)

**Display:**
- All date displays use `new Date(dateString).toLocaleDateString()` or `toLocaleString()`
- This converts UTC timestamps to the user's browser's local timezone automatically
- Examples:
  ```typescript
  new Date(booking.startDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })
  new Date(booking.endDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
  ```

**Date Input:**
- HTML `<input type="date">` values are sent as strings (e.g., `"2026-02-01"`)
- Backend parses these as UTC midnight on that date
- Frontend date picker shows dates in user's local timezone

**Date Calculations:**
- Frontend calculates total cost using same formula as backend:
  ```typescript
  const nights = Math.ceil(
    (new Date(endDate).getTime() - new Date(startDate).getTime()) /
      (1000 * 60 * 60 * 24)
  );
  ```

## Behavior Summary

1. **Storage:** All dates stored as UTC in PostgreSQL
2. **Input:** User selects dates in local timezone via browser date picker
3. **Transmission:** Dates sent as ISO strings or YYYY-MM-DD format
4. **Backend:** Treats input dates as UTC midnight on that date
5. **Display:** Frontend converts UTC timestamps back to user's local timezone

## Edge Cases

- A booking for "Feb 1, 2026" in New York (UTC-5) is stored as UTC 2026-02-01T00:00:00Z
- When displayed to a user in London (UTC+0), it shows "Feb 1, 2026"
- When displayed to a user in Tokyo (UTC+9), it still shows "Feb 1, 2026" (same day)
- Cross-day bookings may show different dates in different timezones (e.g., UTC 23:59 = local 00:59 next day)

## No Changes Required

The current implementation is consistent:
- Backend uses UTC for all storage and calculations
- Frontend uses browser's local timezone for display
- This is standard practice for web applications
