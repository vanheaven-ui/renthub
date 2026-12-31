# RentHub Improvement Progress

**Last Updated:** 2026-12-31

---

## Current Phase

**Status:** Phase 4: Data Integrity - In Progress

**Branch:** `phase-04-data-integrity`

---

## Next Action

User to commit and push Phase 4 changes.

---

## Phase History

| Phase | Status | Date | Notes |
|-------|--------|------|-------|
| Pre-requisite | Deferred | - | Separate development environment (deferred to after security phases) |
| Phase 1: Urgent Fixes | Completed | 2026-12-26 | JWT secret, public email, listing status (commit 4eaa7ec) |
| Phase 2: Build + Tests + CI | Completed | 2026-12-26 | Jest tests, GitHub Actions CI (commit 4eaa7ec) |
| Phase 3: Security | Completed | 2026-12-30 | CSRF origin allow-list, Zod validation (auth only), rate limits, upload validation, Helmet, CORS allow-list (commit 91ba3a9) |
| Phase 4: Data Integrity | In Progress | 2026-12-31 | Price snapshot, composite index, timezone documentation |
| Phase 5: AI Feature | Not Started | - | Tool calling, evals, safety |
| Phase 6: Public Pages | Not Started | - | SSR, SEO, a11y |
| Phase 7: Operations | Not Started | - | Logging, Sentry, health checks |
| Phase 8: Presentation | Not Started | - | README, diagrams, screenshots |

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

---

## Blockers

None currently.

---

## PRs

- `phase-safety-net-ai-planning` → `develop` (merged, commit 4eaa7ec)
- `phase-03-security` → `develop` (merged via develop, commit 91ba3a9)
- `phase-04-data-integrity` → `develop` (in progress, pending commit)
