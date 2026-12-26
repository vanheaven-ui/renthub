# RentHub Architecture Decisions

This document records key architectural decisions made during the improvement programme.

---

## Decision 1: Custom JWT Auth vs Supabase Auth

**Date:** 2026-12-26  
**Status:** Keep Custom JWT Auth

**Context:**
The application uses custom JWT authentication with httpOnly cookies. Supabase Auth is available but not used.

**Decision:**
Keep custom JWT authentication. Do not migrate to Supabase Auth.

**Rationale:**
- Custom JWT is already implemented and working
- No compelling reason to migrate (Supabase Auth would require significant refactoring)
- Custom JWT provides more control over token structure and expiration
- Socket.io authentication already uses custom JWT

**Consequences:**
- RLS policies using `auth.uid()` won't work (use deny-by-default RLS instead)
- Frontend never needs Supabase client library
- Continue using JWT middleware for authentication

---

## Decision 2: RLS Strategy

**Date:** 2026-12-26  
**Status:** Enable RLS with No Policies

**Context:**
The app uses custom JWT auth and Prisma with the `postgres` database role. RLS using `auth.uid()` won't work.

**Decision:**
Enable RLS on all tables with no policies (deny-by-default).

**Rationale:**
- Prisma with database role bypasses RLS, so app continues to work
- Provides defense-in-depth: if someone gains direct DB access, they're blocked
- If Supabase client is ever added to frontend, RLS is already enabled
- Policies can be added later if Supabase Auth is adopted

**Consequences:**
- No immediate impact on app functionality
- Need to verify RLS doesn't break Prisma operations
- Storage bucket should be public for image access

---

## Decision 3: CSRF Protection

**Date:** 2026-12-26  
**Status:** Implement CSRF Protection (Origin Header + Custom Header)

**Context:**
Production uses `sameSite: 'none'` cookies for cross-origin Vercel + Render setup. This disables browser CSRF protection. `csurf` middleware is deprecated.

**Decision:**
Implement CSRF protection using Origin header validation plus a custom header (e.g., `X-Requested-With: XMLHttpRequest`). Note: A CSRF cookie with `sameSite: 'strict'` would fail cross-origin, so use header-based approach. Multipart uploads need special handling.

**Rationale:**
- `sameSite: 'none'` is required for cross-origin setup
- `csurf` is deprecated
- CSRF cookie with `sameSite: 'strict'` fails cross-origin
- Origin header + custom header is simpler and works cross-origin
- Multipart uploads (FormData) don't set custom headers in browsers, so need exemption or special handling

**Consequences:**
- Additional middleware complexity
- Need to handle multipart uploads specially
- Frontend must include custom header for state-changing requests
- May break existing API calls during implementation

**Alternative Considered:**
Switch to Authorization header for JWT instead of cookies. This would avoid CSRF entirely but requires frontend changes to include token in every request.

---

## Decision 4: Booking Overlap Prevention

**Date:** 2026-12-26  
**Status:** Use PostgreSQL Exclusion Constraint

**Context:**
Current implementation uses check-then-insert pattern, which has a race condition.

**Decision:**
Add PostgreSQL exclusion constraint using `btree_gist` extension.

**Rationale:**
- Application-level check has race condition
- Partial index doesn't prevent overlaps, only optimizes queries
- Exclusion constraint enforces uniqueness at database level
- Handles concurrency correctly

**Consequences:**
- Requires `btree_gist` extension (may not be available on all PostgreSQL versions)
- Migration complexity
- Error handling for constraint violations

**Alternative Considered:**
Use pessimistic locking (SELECT FOR UPDATE) during booking creation. This would work but adds complexity and potential deadlocks.

---

## Decision 5: Timezone Handling

**Date:** 2026-12-26  
**Status:** Document Strategy, Full Implementation Later

**Context:**
All dates use JavaScript `Date` objects without timezone specification. This can cause issues for users in different timezones.

**Decision:**
Document timezone handling strategy now, defer full implementation to later phase.

**Rationale:**
- Full timezone implementation is complex and risky
- Current deployment is Uganda-focused (single timezone)
- Need to establish strategy before making changes
- Can be addressed in a dedicated phase if needed

**Strategy:**
- Store all dates in UTC in database
- Convert to user's timezone on display
- Use timezone-aware date library (date-fns-tz or luxon)
- Include timezone in user preferences

**Consequences:**
- Current implementation may have timezone bugs
- Need to verify existing data is consistent
- UI changes needed for timezone selection

---

## Decision 6: Database Separation

**Date:** 2026-12-26  
**Status:** Separate Development and Production Databases

**Context:**
Current setup uses a single Supabase project for both development and production.

**Decision:**
Create separate Supabase project for development.

**Rationale:**
- Preview deployments should not pollute production data
- Safe testing environment
- Prevents accidental data deletion in production
- Standard practice for production-grade applications

**Consequences:**
- Additional cost (though free tier available)
- Need to manage two database migrations
- Environment variable complexity

**Cost:**
- Development: Supabase free tier ($0)
- Production: Supabase Pro tier ($25/month, already exists)
- Total additional: $0/month

---

## Decision 7: AI Cost Tracking

**Date:** 2026-12-26  
**Status:** Implement Cost Tracking

**Context:**
No tracking of Gemini API usage or costs. Unlimited usage could cause unexpected bills.

**Decision:**
Implement cost tracking using database or Redis.

**Rationale:**
- Visibility into AI spend
- Can set per-user limits
- Prevents abuse
- Standard practice for AI features

**Strategy:**
- Track requests per user/IP
- Store in database or Redis
- Add admin dashboard for viewing usage
- Implement rate limiting based on usage

**Consequences:**
- Additional database table or Redis dependency
- Middleware complexity
- Performance impact (minimal with proper indexing)

---

## Decision 8: Render Tier

**Date:** 2026-12-26  
**Status:** Keep Free Tier for Now, Upgrade Later if Needed

**Context:**
Current Render backend uses free tier with 15-minute spin-down.

**Decision:**
Keep free tier for development, consider upgrade for production if spin-down causes issues.

**Rationale:**
- Free tier saves cost ($0 vs $7/month)
- Spin-down acceptable for demo
- Can upgrade if reliability issues arise
- Startup-friendly approach

**Consequences:**
- Cold starts may add latency
- Not suitable for high-traffic production
- Need to monitor uptime

**Upgrade Criteria:**
- Spin-down causes significant UX issues
- Need 24/7 availability for demo
- Business justifies cost

---

## Decision 9: Testing Strategy

**Date:** 2026-12-26  
**Status:** Unit + Integration Tests, No E2E Initially

**Context:**
No tests currently exist. Need to establish testing strategy.

**Decision:**
Start with unit and integration tests. Defer E2E tests.

**Rationale:**
- Unit/integration tests provide good coverage with less complexity
- E2E tests (Playwright/Cypress) are time-consuming to maintain
- Focus on critical paths first
- Can add E2E later if needed

**Scope:**
- Backend: Jest for unit/integration tests
- Frontend: React Testing Library for component tests
- CI: Run tests on push/PR
- Target: >50% coverage for critical paths

**Consequences:**
- Some edge cases may not be caught
- No cross-browser testing
- Manual testing still required

---

## Decision 10: Server-Side Rendering Priority

**Date:** 2026-12-26  
**Status:** Convert Home Page to Server Component

**Context:**
Home page is client-rendered, which hurts SEO and performance.

**Decision:**
Convert home page to server component for initial load. Keep interactive features client-side.

**Rationale:**
- SEO benefits (search engines see content)
- Faster initial paint
- Better Core Web Vitals
- Next.js App Router makes this straightforward

**Strategy:**
- Remove `"use client"` from page component
- Move interactive logic to separate client components
- Fetch listings server-side
- Use React Server Components where possible

**Consequences:**
- May need to refactor some components
- Need to handle hydration carefully
- Some features may need to remain client-side

---

## Open Decisions

These decisions need to be made during implementation:

- **Payment Integration:** Keep Flutterwave demo or implement real payments?
- **Email/SMS:** Keep OTP in response or implement real delivery?
- **Deployment:** Use GitHub Actions for deployment or manual?
- **Monitoring:** Sentry free tier sufficient or upgrade needed?
