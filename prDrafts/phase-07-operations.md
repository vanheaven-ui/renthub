# Phase 7: Operations (Logging, Sentry, Health Check, Graceful Shutdown)

## Summary

Implemented structured logging, error tracking with Sentry, health endpoint with database check, and graceful shutdown with forced-exit timeout.

## Changes

### Structured Logging
- **Pino logger:** Added pino and pino-http for structured logging across backend
- **Request IDs:** Added request ID middleware for log correlation
- **Sensitive data redaction:** Configured logger to redact passwords, tokens, cookies, OTPs, emails, message content
- **Socket.io logging:** Converted all console.log/warn/error to structured logger calls
- **Log level:** Configurable via LOG_LEVEL env var (default: info)

### Sentry Error Tracking
- **Backend Sentry:** Added @sentry/node (v8.44.0) for backend error tracking
  - DSN-based configuration (SENTRY_DSN env var)
  - Personal data off by default
  - Scrubs request bodies, cookies, auth headers, user emails in beforeSend
  - Works without DSN (no error reporting) - app builds and runs
- **Frontend Sentry:** Added @sentry/nextjs (v9.6.0) for frontend error tracking
  - DSN-based configuration (NEXT_PUBLIC_SENTRY_DSN env var)
  - Personal data off by default
  - Scrubs request bodies, cookies, auth headers, user emails in beforeSend
  - Works without DSN (no error reporting) - app builds and runs
- **Sentry configuration:** Traces sampled at 10% for performance monitoring

### Health Endpoint
- **New /health endpoint:** GET /health with database connectivity check
  - 5-second timeout for database query
  - Returns 200 with { status: "ok" } when database is healthy
  - Returns 503 with { status: "error" } when database is unhealthy or times out
  - No internal details exposed (security)
- **Root endpoint preserved:** Existing GET / endpoint unchanged

### Graceful Shutdown
- **Forced-exit timeout:** 10-second timeout to force exit if shutdown hangs
- **Run once:** Prevents multiple shutdown attempts with isShuttingDown flag
- **Shutdown order:** Socket.io → HTTP server → Prisma disconnect
- **Signal handlers:** SIGINT, SIGTERM, beforeExit
- **Error handlers:** uncaughtException and unhandledRejection with Sentry capture

### Documentation
- **Incident response:** Created doc/INCIDENT_RESPONSE.md with severity levels, response steps, rollback procedure
- **Render tier consideration:** Documented in PROGRESS.md - free tier acceptable for current scale; Starter tier ($7/month) recommended for production when 24/7 uptime needed

### Environment Variables
- **Backend:**
  - SENTRY_DSN (optional, leave empty to disable)
  - LOG_LEVEL (optional, default: info)
- **Frontend:**
  - NEXT_PUBLIC_SENTRY_DSN (optional, leave empty to disable)
  - SENTRY_ORG (optional, for Sentry project configuration)
  - SENTRY_PROJECT (optional, for Sentry project configuration)

## Files Changed

**Backend:**
- `backend/package.json` - Added pino, pino-http, @sentry/node
- `backend/src/lib/logger.ts` - New structured logger with redact paths
- `backend/src/sentry.ts` - New Sentry configuration with data scrubbing
- `backend/src/server.ts` - Added request ID middleware, pino-http logging, /health endpoint, graceful shutdown with timeout
- `backend/src/socket.ts` - Converted console logging to structured logger, return io instance for shutdown
- `backend/src/types/express.d.ts` - TypeScript declaration for request ID
- `backend/.env.example` - Added SENTRY_DSN and LOG_LEVEL

**Frontend:**
- `frontend/package.json` - Added @sentry/nextjs
- `frontend/src/instrumentation-client.ts` - Renamed from sentry.ts; client-side Sentry configuration with data scrubbing (per official Next.js manual setup)
- `frontend/src/sentry.server.config.ts` - New server-side Sentry configuration with data scrubbing
- `frontend/src/instrumentation.ts` - New instrumentation file in src/ registering server Sentry (per official Next.js manual setup for src/ projects)
- `frontend/next.config.ts` - Added Sentry Next.js wrapper configuration
- `frontend/.env.example` - Added NEXT_PUBLIC_SENTRY_DSN, SENTRY_ORG, SENTRY_PROJECT

**Documentation:**
- `doc/INCIDENT_RESPONSE.md` - New incident response process document
- `doc/PROGRESS.md` - Updated with Phase 7 completion and Render tier consideration

## How to Test

### Manual Testing
1. **Health endpoint:**
   - Visit http://localhost:5000/health
   - Should return 200 with { status: "ok" } when database is healthy
   - Stop database, should return 503 with { status: "error" }

2. **Request IDs:**
   - Make a request with X-Request-ID header
   - Verify response includes same X-Request-ID header
   - Check logs for request ID correlation

3. **Sentry without DSN:**
   - Build and run app without SENTRY_DSN
   - App should start and function normally
   - No errors should be sent to Sentry

4. **Sentry with DSN:**
   - Set SENTRY_DSN and test an error
   - Verify error appears in Sentry dashboard
   - Verify sensitive data is scrubbed (passwords, tokens, emails)

5. **Graceful shutdown:**
   - Start server, then send SIGINT (Ctrl+C)
   - Verify graceful shutdown sequence in logs
   - Verify all connections closed before exit

6. **Logging:**
   - Check logs for structured JSON format
   - Verify sensitive data is redacted
   - Verify request IDs appear in logs

### Environment or Dashboard Steps
**Backend:**
1. Set SENTRY_DSN in Render environment variables (optional)
2. Set LOG_LEVEL to control logging verbosity (optional)

**Frontend:**
1. Set NEXT_PUBLIC_SENTRY_DSN in Vercel environment variables (optional)
2. Set SENTRY_ORG and SENTRY_PROJECT in Vercel environment variables (optional, for Sentry project configuration)

**Sentry Dashboard:**
1. Create Sentry project if not exists
2. Copy DSN and set in environment variables
3. Verify error events appear in dashboard
4. Configure alerts for P0/P1 incidents

## Risks

- **Sentry cost:** Free tier limits 5,000 errors/month; may need upgrade for high-traffic production
- **Logging overhead:** Structured logging adds minimal overhead; acceptable for current scale
- **Health endpoint timeout:** 5-second timeout may be too short for slow database connections; can adjust if needed
- **Shutdown timeout:** 10-second forced exit may cut off long-running cleanup; acceptable for reliability

## Verification Results

**Backend:**
- ✅ npm ci: succeeded (770 packages, audited 771)
- ⚠️ npm audit: 48 vulnerabilities (43 moderate, 5 high)
- ✅ Tests: 59 passed (9 test suites) - added operations.test.ts
- ⚠️ Lint: no lint script available
- ✅ Typecheck: passed
- ✅ Build: succeeded (Prisma Client generated with v6.19.3)

**Frontend:**
- ✅ npm ci: succeeded (660 packages, audited 661)
- ⚠️ npm audit: 49 vulnerabilities (32 moderate, 16 high, 1 critical)
- ⚠️ Tests: no test script available
- ✅ Lint: passed
- ✅ Typecheck: passed
- ✅ Build: succeeded
- ⚠️ Build warning: Multiple lockfiles detected (workspace root inference, cosmetic)
- ⚠️ Build warning: `url.parse()` deprecation warning (from Next.js internals, not project code)

## What Couldn't Be Verified

- **Sentry error reporting to dashboard:** Requires DSN and actual errors to verify
- **Health endpoint 503 response:** Requires stopping database to test failure case
- **Graceful shutdown signal handling:** Requires sending SIGTERM/SIGINT in production
- **Log aggregation:** Requires deployment to centralized logging service
- **Sentry instrumentation-client.ts runtime loading:** File renamed per official docs, but runtime load verification requires production deployment
