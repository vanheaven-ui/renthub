# Phase 7: Operations & Observability

**Status:** PROVISIONAL - Not yet implemented

## Summary

Improve production monitoring and reliability with structured logging, error tracking, and health checks.

## Changes

- [ ] Add structured logging (Pino)
- [ ] Configure Sentry for error tracking
- [ ] Add comprehensive health check
- [ ] Add database connectivity check to health endpoint
- [ ] Document Render tier decision
- [ ] Add graceful shutdown for Socket.io
- [ ] Add request ID middleware
- [ ] Document incident response process

## Files Changed

- `backend/src/lib/logger.ts` (new)
- `backend/src/server.ts` (logging, health check, request ID)
- `backend/src/sentry.ts` (new)
- `backend/src/socket.ts` (graceful shutdown)
- `backend/render.yaml` (tier upgrade if chosen)
- `docs/INCIDENT_RESPONSE.md` (new)

## How to Test

1. Check health endpoint:
   ```bash
   curl https://your-api.onrender.com/health
   ```
2. Verify health check includes database status
3. Trigger test error and verify Sentry captures it
4. Verify logs are structured (JSON format)
5. Verify request IDs appear in logs
6. Test graceful shutdown (kill process, verify Socket.io closes)

## Screenshots Needed

- Sentry dashboard with errors
- Health check response
- Structured log output

## Risks

- Sentry free tier may be insufficient
- Logging adds overhead
- Render upgrade adds cost

## Rollback Plan

1. Remove Sentry
2. Revert logging changes
3. Downgrade Render if upgraded

## Checklist

- [ ] Structured logging in place
- [ ] Sentry configured for frontend and backend
- [ ] Health check includes database
- [ ] Socket.io closes gracefully on shutdown
- [ ] Request IDs in all logs
- [ ] Incident response documented
- [ ] Render tier decision documented
- [ ] All tests pass
- [ ] Build succeeds
