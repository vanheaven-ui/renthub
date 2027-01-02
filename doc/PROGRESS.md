# RentHub Improvement Progress

**Last Updated:** 2027-01-02

---

## Current Phase

**Status:** Phase 7: Operations - Complete

**Branch:** `phase-07-operations`

---

## Next Action

User to commit and push Phase 7 changes.

---

## Phase History

|| Phase | Status | Date | Notes |
||-------|--------|------|-------|
|| Pre-requisite | Deferred | - | Separate development environment (deferred to after security phases) |
|| Phase 1: Urgent Fixes | Completed | 2026-12-26 | JWT secret, public email, listing status (commit 4eaa7ec) |
|| Phase 2: Build + Tests + CI | Completed | 2026-12-26 | Jest tests, GitHub Actions CI (commit 4eaa7ec) |
|| Phase 3: Security | Completed | 2026-12-30 | CSRF origin allow-list, Zod validation (auth only), rate limits, upload validation, Helmet, CORS allow-list (commit 91ba3a9) |
|| Phase 4: Data Integrity | Completed | 2026-12-31 | Price snapshot, composite index, timezone documentation (commit c944c1c) |
|| Phase 5: AI Search | Completed | 2026-12-31 | GEMINI_MODEL env, tool calling, streaming, Zod on AI routes, Socket.io fix |
|| fix/search-and-chat | Completed | 2027-01-02 | Message authorization, rate limits, room dedup, pagination |
|| Phase 6: Public Pages | Completed | 2027-01-02 | SSR home page, sitemap with approved listings, robots.txt, metadata, server-side JSON-LD, a11y labels |
|| Phase 7: Operations | Completed | 2027-01-02 | Structured logging, Sentry error tracking, health endpoint, graceful shutdown, incident response |
|| Phase 8: Presentation | Not Started | - | README, diagrams, screenshots |

---

## Completed Phases

### Phase 1: Urgent Fixes
- Removed JWT secret fallback
- Removed public user email from profile responses
- Added booking status check (APPROVED only)
- Next.js upgraded to 15.5.31

### Phase 2: Build + Tests + CI
- Added Jest testing framework
- Moved tests to backend/tests/ directory
- Added GitHub Actions CI (backend: typecheck, tests, build; frontend: lint, build)
- Created doc/AI.md with AI integration plan

### Phase 3: Security
- **Fully completed:** CSRF origin allow-list, rate limits, upload validation, Helmet, CORS allow-list
- **Partially completed:** Zod validation (only wired to auth routes - register, login)
- **Outstanding Phase 3 work:**
  - Apply Zod validation to listing, booking, payment, message, AI, review routes
  - This work is deferred to future phases
- **Fix commit:** 91ba3a9 - Applied Zod to auth routes, fixed IPv6 rate limiting, fixed Socket.io/CORS fallback behavior

### Phase 4: Data Integrity
- Added pricePerDayAtBooking field to Booking model
- Added composite index on (listingId, status, startDate)
- Booking creation stores price snapshot
- Date changes use stored price (listing price changes don't affect existing bookings)
- Socket.io CORS fallback fixed (throws if both CORS_ORIGINS and FRONTEND_URL empty)
- Created TIMEZONES.md documentation
- **Commit:** c944c1c

### Phase 5: AI Search
- Added GEMINI_MODEL environment variable (gemini-3.5-flash-lite)
- Implemented search_listings tool with proper @google/genai types (FunctionDeclaration, Type, Tool, FunctionResponse)
- Implemented tool calling with function responses sent back to Gemini
- Implemented streaming responses for ask-expert endpoint
- Added 500 character query limit and 500 word answer limit
- Added per-IP and per-user rate limits (30 req/hour)
- Applied Zod validation to AI routes
- Restored listingId support for optional listing context
- Removed Socket.io allow-all fallback (throws if both CORS_ORIGINS and FRONTEND_URL empty)
- Frontend: streaming with fetch, X-Requested-With, credentials: include
- Added 10 eval tests (dev only, excluded from CI via jest.config.evals.js)
- Updated test setup to use gemini-3.5-flash-lite

### fix/search-and-chat
- Message authorization: booking participant checks on HTTP and Socket.io
- Rate limits: per-endpoint per-minute (read 120, mark-read 60, send 30)
- Socket.io rate limiting: 30 sends/minute per user
- Room deduplication: check if already joined before emitting
- Disconnect cleanup: clear room tracking on disconnect
- Pagination: added page state and UI
- Category selection: no longer clears other filters
- Price validation: min/max validation with alert
- Search/location: added maxLength (200/100)
- Unread counts: fixed cache key to prevent stale updates
- 429 handling: console warning instead of blocking toast
- Client message ID: added for duplicate prevention

### Phase 6: Public Pages
- **Server-rendered home page:** Split into server component (page.tsx) and client component (HomeClient.tsx)
- **Fallback/retry:** Initial data fetch with try/catch, fails gracefully without breaking build or page
- **Sitemap:** Dynamic sitemap.ts with static pages and approved listings; returns static pages only if backend fails
- **robots.txt:** Configured to allow public pages, disallow private/authenticated pages
- **Metadata:** Enhanced layout.tsx with comprehensive metadata
- **Structured data:** Added JSON-LD structured data for listings in listing/[id]/page.tsx (server component, rendered in initial HTML)
- **Next.js Image:** Already configured for Supabase image host in next.config.ts; added Image import for lightbox
- **Next.js Link:** Already using Link component for internal navigation
- **Loading states:** Already present in components (LoadingScreen, skeletons)
- **Accessibility:** Added aria-labels to buttons in FilterPanel and BookingCard
- **Mobile:** Existing responsive design maintained (FilterPanel already has isCompact prop)

### Phase 7: Operations
- **Structured logging:** Added pino and pino-http for structured logging with request IDs
- **Sensitive data redaction:** Configured logger to redact passwords, tokens, cookies, OTPs, emails, message content
- **Sentry backend:** Added @sentry/node for error tracking (DSN-based, personal data off, scrubs request bodies/cookies/auth headers/user emails)
- **Sentry frontend:** Added @sentry/nextjs for error tracking (DSN-based, personal data off, scrubs request bodies/cookies/auth headers/user emails)
  - Followed official Next.js manual setup for src/ projects: instrumentation-client.ts (client), sentry.server.config.ts (server), instrumentation.ts (in src/)
  - Added data scrubbing to server config in beforeSend
- **Health endpoint:** Created /health endpoint with database check (5s timeout), returns 200 or 503, no internal details
- **Graceful shutdown:** Implemented shutdown with forced-exit timeout (10s), closes Socket.io, HTTP server, Prisma, runs only once
- **Request ID middleware:** Added request ID generation for log correlation
- **Socket.io logging:** Converted console.log/warn/error to structured logger
- **Incident response:** Created doc/INCIDENT_RESPONSE.md with severity levels, response steps, rollback procedure
- **Render tier:** Documented consideration - free tier with spin-down acceptable for current scale; Starter tier ($7/month) recommended for production when 24/7 uptime needed
- **Tests:** Added operations.test.ts for health endpoint, logging redaction, Sentry configuration, and graceful shutdown (59 tests total)

---

## Lessons Learned

- CSRF and booking overlap work was already merged via PR #11 (commit d7d7acb)
- RLS was manually enabled by user in Supabase, so migration not needed
- Trust proxy must be enabled for accurate rate limiting behind Render
- CORS_ORIGINS must use exact URLs, no wildcards
- Same origin list must be used by Express CORS, Socket.io, and CSRF
- Socket.io and CORS must fall back to FRONTEND_URL when CORS_ORIGINS is unset
- Price snapshot backfill used totalPrice / dayCount (not current listing price)
- Date changes return 409 for overlaps (consistent with creation)
- GEMINI_MODEL and GEMINI_API_KEY must be set; friendly error if missing
- @google/genai tool calling requires specific imports: FunctionDeclaration, Type, Tool, FunctionResponse
- FunctionResponse is a class, not a utility function in v1.22.0
- Eval tests converted to JS to avoid TypeScript strict typing issues with Prisma mocks
- Eval tests use a separate Jest config (jest.config.evals.js) to exclude from CI
- Sitemap conflicting with page directory - removed conflicting sitemap/page.tsx
- Server component with client-side interactivity requires splitting into separate files
- Initial data fetch in server component must handle backend failures gracefully
- Dynamic sitemap with force-dynamic to allow runtime fetching
- JSON-LD must be in server component to appear in initial HTML (not via useEffect)
- Listing page split: server component for metadata/JSON-LD, client component for interactivity
- Pino logger requires redact paths for sensitive data; must list all sensitive fields
- Sentry must scrub sensitive data in beforeSend; request bodies, cookies, auth headers, user emails
- Sentry works without DSN (no error reporting) - app must build and run with no DSN
- Socket.io must return io instance to allow graceful shutdown in server.ts
- TypeScript may complain about undefined res.statusCode in pino-http callback - add default

---

## Blockers

None currently.

---

## PRs

- `phase-safety-net-ai-planning` → `develop` (merged, commit 4eaa7ec)
- `phase-03-security` → `develop` (merged via develop, commit 91ba3a9)
- `phase-04-data-integrity` → `develop` (merged via develop, commit c944c1c)
- `phase-05-ai-search` → `develop` (merged via develop)
- `fix/search-and-chat` → `develop` (merged via develop)
- `phase-06-public-pages` → `develop` (merged via develop)
- `phase-07-operations` → `develop` (pending commit)
