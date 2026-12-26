# Phase 4: Data Integrity

**Status:** PROVISIONAL - Not yet implemented

## Summary

Prevent data corruption and race conditions with database constraints and business logic improvements.

## Changes

- [ ] Check for existing overlapping booking rows
- [ ] Add PostgreSQL exclusion constraint for booking overlaps (with double-quoted column names)
- [ ] Add pricePerDayAtBooking field to Booking model
- [ ] Update booking creation to store price snapshot
- [ ] Add composite indexes for common queries
- [ ] Document timezone handling strategy
- [ ] Write tests for data integrity features

## Files Changed

- `backend/prisma/schema.prisma` (add pricePerDayAtBooking, indexes)
- `backend/prisma/migrations/*` (exclusion constraint, indexes)
- `backend/src/controllers/bookingController.ts` (price snapshot)
- `backend/src/controllers/bookingController.ts` (use stored price)
- `README.md` (timezone documentation)
- `backend/src/controllers/bookingController.test.ts` (add data integrity tests)

## How to Test

1. Check for existing overlapping rows:
   ```sql
   SELECT COUNT(*) FROM "Booking"
   WHERE status IN ('PENDING', 'CONFIRMED')
   AND tsrange("startDate", "endDate") && tsrange('2024-01-01', '2024-12-31');
   ```
2. Try to create overlapping bookings (should fail with constraint error)
3. Verify price is stored at booking creation
4. Verify price calculation uses stored price
5. Run tests:
   ```bash
   cd backend && npm test
   npm run build
   ```

## Screenshots Needed

- Database constraint error for overlapping bookings

## Risks

- Exclusion constraint may block valid edge cases
- Existing overlapping rows may need cleanup
- Price snapshot changes may break existing bookings
- Timezone changes may affect existing data

## Rollback Plan

1. Drop exclusion constraint
2. Remove pricePerDayAtBooking field
3. Revert booking creation logic
4. Remove indexes

## Checklist

- [ ] Existing overlapping rows checked and handled
- [ ] Exclusion constraint prevents overlapping bookings
- [ ] Booking stores price at time of creation
- [ ] Composite indexes on (listingId, status, startDate)
- [ ] Timezone handling documented
- [ ] Data integrity tests pass
- [ ] All tests pass
- [ ] Build succeeds
