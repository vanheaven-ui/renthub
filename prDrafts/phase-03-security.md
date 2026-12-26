# Phase 3: Remaining Security

**Status:** PROVISIONAL - Not yet implemented

## Summary

Complete security hardening with testing infrastructure in place: RLS, CSRF protection, input validation, rate limiting, file validation, CORS, and security headers.

## Changes

- [ ] Enable RLS on all Supabase tables (deny-by-default)
- [ ] Add CSRF protection (Origin header + custom header)
- [ ] Test multipart uploads with CSRF
- [ ] Add Zod validation schemas for all inputs
- [ ] Add rate limiting to remaining endpoints
- [ ] Add file extension validation for uploads
- [ ] Configure CORS for multiple origins
- [ ] Add Helmet security headers
- [ ] Write tests for security features

## Files Changed

- `backend/prisma/migrations/*` (RLS migration)
- `backend/src/middleware/csrfMiddleware.ts` (new)
- `backend/src/validation/schemas.ts` (new)
- `backend/src/routes/authRoutes.ts` (apply CSRF)
- `backend/src/routes/bookingRoutes.ts` (apply CSRF)
- `backend/src/routes/listingRoutes.ts` (apply CSRF, file validation, exempt multipart)
- `backend/src/routes/aiRoutes.ts` (apply CSRF)
- `backend/src/routes/reviewRoutes.ts` (apply CSRF)
- `backend/src/routes/messageRoutes.ts` (apply CSRF)
- `backend/src/server.ts` (CORS, Helmet)
- `backend/src/middleware/csrfMiddleware.test.ts` (new)
- `backend/src/validation/schemas.test.ts` (new)
- `backend/package.json` (add dependencies: zod, helmet)

## How to Test

1. Enable RLS and verify app still works
2. Test CSRF with curl (should fail without custom header)
3. Test multipart upload (should work with exemption or custom header)
4. Test rate limiting (exceed limit, should get 429)
5. Test file validation (upload .exe, should fail)
6. Test CORS from different origin (should fail)
7. Run security tests:
   ```bash
   cd backend && npm test
   npm run build
   ```

## Screenshots Needed

- CSRF protection working (error without header)
- Rate limiting error (429 response)

## Risks

- CSRF may break cross-origin requests if not configured correctly
- Multipart uploads may require special CSRF handling
- Rate limiting may affect legitimate users
- CORS changes could break preview deployments
- RLS may break Prisma operations

## Rollback Plan

1. Revert migration to disable RLS
2. Remove CSRF middleware
3. Remove rate limiting
4. Revert CORS and Helmet changes
5. Remove validation schemas

## Checklist

- [ ] RLS enabled on all tables
- [ ] CSRF protection on all state-changing routes
- [ ] Multipart uploads work with CSRF
- [ ] All API endpoints use Zod validation
- [ ] Rate limiting on auth, listings, and bookings endpoints
- [ ] File uploads validate extensions
- [ ] CORS supports multiple origins
- [ ] Security headers present (CSP, HSTS, X-Frame-Options)
- [ ] Security tests pass
- [ ] All tests pass
- [ ] Build succeeds
