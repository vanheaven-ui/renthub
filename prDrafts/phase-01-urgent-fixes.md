# Phase 1: Urgent Small Fixes

**Status:** PROVISIONAL - Not yet implemented

## Summary

Fix critical security issues that require no test infrastructure: JWT secret fallback, public email exposure in user profile, and missing listing status check in booking creation.

## Changes

- [ ] Remove JWT secret fallback in backend/src/lib/jwt.ts
- [ ] Remove email from public user profile endpoint in backend/src/controllers/userController.ts
- [ ] Add listing status check in booking creation in backend/src/controllers/bookingController.ts

## Files Changed

- `backend/src/lib/jwt.ts`
- `backend/src/controllers/userController.ts`
- `backend/src/controllers/bookingController.ts`

## How to Test

1. Set JWT_SECRET to a secure value in .env
2. Try to start backend without JWT_SECRET - should fail
3. Call GET /api/users/:userId - should not return email
4. Try to book a PENDING or SUSPENDED listing - should fail with "Listing is not available for booking"
5. Run build:
   ```bash
   cd backend && npm run build
   cd ../frontend && npm run build
   ```

## Screenshots Needed

None

## Risks

- JWT secret change may break existing sessions (users need to re-login)
- Email removal may break frontend that expects it in user profile
- Listing status check may block valid bookings if status is incorrectly set

## Rollback Plan

1. Restore original JWT fallback logic
2. Restore email in user profile response
3. Remove listing status check

## Checklist

- [ ] JWT_SECRET required in all environments (no fallback)
- [ ] User profile endpoint does not return email
- [ ] Cannot book unapproved listings
- [ ] Backend build succeeds
- [ ] Frontend build succeeds
- [ ] Manual verification complete
