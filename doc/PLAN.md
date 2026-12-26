# RentHub Improvement Plan

**Target Role:** Full-stack Next.js/TypeScript developer with AI integration  
**Weekly Hours:** 21 (18 for work, 3 buffer/job applications)  
**Goal:** Demonstrate ability to build and run a secure, tested, production-grade full-stack app with a useful AI feature

---

## PRE-REQUISITE: Separate Development Environment

**Goal:** Isolate development changes from production data  
**Skill Proves:** Infrastructure planning, environment separation, cost awareness  
**Effort:** 3 hours (0.5 days)

### Tasks

1. Create new Supabase project for development
2. Configure environment variables (same names, different values per environment)
3. Create separate Render backend service for development
4. Configure Render branch-based environment variables
5. Update documentation

### Files Likely Touched

- `backend/.env.example` (document environment separation)
- `backend/render.yaml` (add dev service config)
- `README.md` (document environment separation)
- `doc/DECISIONS.md` (record environment decision)

### Acceptance Criteria

- [ ] Development Supabase project created (free tier)
- [ ] Development Render service created (free tier)
- [ ] Local development uses development database
- [ ] Production uses production database
- [ ] Environment variables documented (DATABASE_URL, SUPABASE_URL, JWT_SECRET, FRONTEND_URL, etc.)
- [ ] Render configured for branch-based environments
- [ ] Vercel preview variables documented

### Cost

- Supabase Dev (free): $0/month (500MB DB, 1GB storage, 2GB bandwidth)
- Supabase Prod (UNVERIFIED - likely free tier or Pro $25/month)
- Render Dev (free): $0/month (with 15-min spin-down)
- Render Prod (free with spin-down): $0/month (confirmed)
- **Total additional cost: $0/month**

### Tests

- Connect to development database locally
- Run Prisma migrations on development database
- Verify production database is unaffected

### Risks

- Data migration complexity if switching existing production
- Environment variable confusion
- Render branch configuration complexity

### Rollback

- Delete development Supabase project
- Delete development Render service
- Revert environment variable changes

### Out of Scope

- Migrating existing production data to new structure
- Changing production database configuration

---

## PHASE 1: Urgent Small Fixes

**Goal:** Fix critical security issues that require no test infrastructure  
**Skill Proves:** Security awareness, attention to critical vulnerabilities  
**Effort:** 3 hours (1 day)

### Tasks

1. Remove JWT secret fallback
2. Remove email from public user profile endpoint
3. Add listing status check in booking creation

### Files Likely Touched

- `backend/src/lib/jwt.ts`
- `backend/src/controllers/userController.ts`
- `backend/src/controllers/bookingController.ts`

### Acceptance Criteria

- [ ] JWT_SECRET required in all environments (no fallback)
- [ ] User profile endpoint does not return email
- [ ] Cannot book unapproved listings
- [ ] Build succeeds

### Tests

```bash
cd backend
npm run build
cd ../frontend
npm run build
```

### Risks

- JWT secret change may break existing sessions
- Email removal may break frontend that expects it

### Rollback

- Restore original JWT logic
- Restore email in user profile
- Remove listing status check

### Out of Scope

- Other security fixes (requiring tests or more complex changes)

---

## PHASE 2: Build Passing, Minimal Tests, CI

**Goal:** Establish quality gate with build, minimal tests, and CI  
**Skill Proves:** Testing fundamentals, CI/CD setup, quality engineering  
**Effort:** 12 hours (4 days)

### Tasks

1. Fix all frontend ESLint errors
2. Add ESLint to backend
3. Set up Jest for backend (minimal tests)
4. Set up React Testing Library for frontend (minimal tests)
5. Write tests for critical paths only (auth login, booking creation overlap check)
6. Create GitHub Actions workflow for CI
7. Add Prettier for code formatting
8. Add pre-commit hooks (husky, lint-staged)

### Files Likely Touched

- `frontend/src/app/*` (fix ESLint errors)
- `backend/jest.config.js` (new)
- `backend/src/**/*.test.ts` (new - minimal tests)
- `frontend/jest.config.js` (new)
- `frontend/src/**/*.test.tsx` (new - minimal tests)
- `.github/workflows/ci.yml` (new)
- `backend/.eslintrc.json` (new)
- `backend/.prettierrc` (new)
- `frontend/.prettierrc` (new)
- `.husky/pre-commit` (new)
- `package.json` (add scripts, dependencies)

### Acceptance Criteria

- [ ] Zero ESLint errors (frontend and backend)
- [ ] Backend tests for auth login and booking overlap
- [ ] Frontend tests for key components
- [ ] GitHub Actions runs on push/PR
- [ ] CI runs tests, lint, and build
- [ ] Pre-commit hooks run lint
- [ ] Code formatted with Prettier
- [ ] All tests pass
- [ ] Build succeeds

### Tests

```bash
# CI should run:
npm run lint
npm test
npm run build
```

### Risks

- Test setup may be time-consuming
- ESLint fixes may be extensive
- Pre-commit hooks may slow development

### Rollback

- Disable GitHub Actions
- Remove pre-commit hooks
- Delete test files
- Revert ESLint fixes

### Out of Scope

- Comprehensive test coverage
- Integration tests with real database
- E2E tests

---

## PHASE 3: Remaining Security

**Goal:** Complete security hardening with testing infrastructure in place  
**Skill Proves:** Security engineering, defense-in-depth, CSRF protection  
**Effort:** 9 hours (3 days)

### Tasks

1. Enable RLS on all Supabase tables (deny-by-default)
2. Add CSRF protection (Origin header + custom header, test multipart uploads)
3. Add Zod validation schemas for all inputs
4. Add rate limiting to remaining endpoints
5. Add file extension validation for uploads
6. Configure CORS for multiple origins
7. Add Helmet security headers
8. Write tests for security features

### Files Likely Touched

- `backend/prisma/migrations/*` (RLS migration)
- `backend/src/middleware/csrfMiddleware.ts` (new)
- `backend/src/validation/schemas.ts` (new)
- `backend/src/routes/*` (apply CSRF and rate limiting)
- `backend/src/routes/listingRoutes.ts` (file validation, CSRF exemption for multipart)
- `backend/src/server.ts` (CORS, Helmet)
- `backend/src/**/*.test.ts` (security tests)
- `backend/package.json` (add dependencies: zod, helmet)

### Acceptance Criteria

- [ ] RLS enabled on all tables
- [ ] CSRF protection on all state-changing routes
- [ ] Multipart uploads work with CSRF (exempted or custom header tested)
- [ ] All API endpoints use Zod validation
- [ ] Rate limiting on auth, listings, and bookings endpoints
- [ ] File uploads validate extensions
- [ ] CORS supports multiple origins
- [ ] Security headers present (CSP, HSTS, X-Frame-Options)
- [ ] Security tests pass
- [ ] All tests pass
- [ ] Build succeeds

### Tests

```bash
# Test CSRF with multipart upload
# Test rate limiting
# Test validation schemas
cd backend
npm test
npm run build
```

### Risks

- CSRF may break cross-origin requests if not configured correctly
- CSRF for multipart uploads may require special handling
- Rate limiting may affect legitimate users
- CORS changes could break preview deployments

### Rollback

- Revert migration to disable RLS
- Remove CSRF middleware
- Remove rate limiting
- Revert CORS and Helmet changes

### Out of Scope

- Implementing Supabase Auth (keeping custom JWT)
- Adding 2FA
- OAuth integration

---

## PHASE 4: Data Integrity

**Goal:** Prevent data corruption and race conditions  
**Skill Proves:** Database design, constraint enforcement, transaction handling  
**Effort:** 6 hours (2 days)

### Tasks

1. Check for existing overlapping booking rows
2. Add PostgreSQL exclusion constraint for booking overlaps (with double-quoted column names)
3. Add pricePerDayAtBooking field to Booking model
4. Update booking creation to store price snapshot
5. Add composite indexes for common queries
6. Document timezone handling strategy
7. Write tests for data integrity features

### Files Likely Touched

- `backend/prisma/schema.prisma` (add pricePerDayAtBooking, indexes)
- `backend/prisma/migrations/*` (exclusion constraint, indexes)
- `backend/src/controllers/bookingController.ts` (status check, price snapshot)
- `backend/src/controllers/bookingController.ts` (use stored price for calculations)
- `README.md` (timezone documentation)
- `backend/src/**/*.test.ts` (data integrity tests)

### Acceptance Criteria

- [ ] Existing overlapping rows checked and handled
- [ ] Exclusion constraint prevents overlapping bookings
- [ ] Cannot book unapproved listings
- [ ] Booking stores price at time of creation
- [ ] Composite indexes on (listingId, status, startDate)
- [ ] Timezone handling documented
- [ ] Data integrity tests pass
- [ ] All tests pass
- [ ] Build succeeds

### Tests

```bash
# Try to create overlapping bookings (should fail)
# Try to book suspended listing (should fail)
# Verify price stored at booking creation
cd backend
npm test
npm run build
```

### Risks

- Exclusion constraint may block valid edge cases
- Existing overlapping rows may need cleanup
- Price snapshot changes may break existing bookings
- Timezone changes may affect existing data

### Rollback

- Drop exclusion constraint
- Remove pricePerDayAtBooking field
- Revert booking creation logic

### Out of Scope

- Full timezone implementation (just strategy documentation)
- Changing existing booking prices
- Migrating existing booking data

---

## PHASE 5: AI Feature (Grounded Tool Calling)

**Goal:** Make AI feature production-ready with grounded tool calling  
**Skill Proves:** AI integration, tool calling, evals, safety engineering  
**Effort:** 9 hours (3 days)

### Tasks

1. Implement grounded tool calling: AI can search real listings via Prisma
2. Add query length limits
3. Add response length limits
4. Add system instruction to refuse revealing instructions
5. Add Gemini safety filters
6. Implement structured output for description generation
7. Create eval suite with test cases (10+ test cases)
8. Add timeout to AI calls
9. Write tests for AI features

### Files Likely Touched

- `backend/src/controllers/aiController.ts` (tool calling, limits, safety, timeout)
- `backend/src/lib/aiTools.ts` (new - Prisma listing search tool)
- `backend/src/routes/aiRoutes.ts` (per-user rate limiting)
- `backend/src/ai/evals.ts` (new)
- `backend/src/**/*.test.ts` (AI tests)
- `backend/package.json` (add dependencies if needed)

### Acceptance Criteria

- [ ] AI can search real listings via tool calling
- [ ] Query limited to 500 characters
- [ ] Response limited to 500 words
- [ ] System instruction refuses to reveal itself
- [ ] Safety filters configured
- [ ] Description generation uses structured output
- [ ] Eval suite with 10+ test cases
- [ ] AI calls timeout after 30 seconds
- [ ] AI tests pass
- [ ] All tests pass
- [ ] Build succeeds

### Tests

```bash
# Run eval suite
cd backend
npm run test:ai-evals
npm test
npm run build
```

### Risks

- Tool calling may add complexity
- Rate limiting may frustrate users
- Structured output may not work for all Gemini responses
- Evals may be flaky

### Rollback

- Remove tool calling
- Remove rate limiting
- Revert safety filters

### Out of Scope

- Cost tracking (Redis/database) - not justified without actual usage
- Usage dashboard - not justified without actual usage
- Fine-tuning custom models
- RAG (retrieval-augmented generation)

---

## PHASE 6: Public Pages (SSR, SEO, Accessibility)

**Goal:** Improve performance, SEO, and accessibility  
**Skill Proves:** Next.js optimization, SEO best practices, a11y awareness  
**Effort:** 9 hours (3 days)

### Tasks

1. Convert home page to server component
2. Add dynamic sitemap generation
3. Add robots.txt
4. Enhance metadata (Open Graph, Twitter Cards)
5. Add structured data (JSON-LD) for listings
6. Run Lighthouse a11y audit and fix critical issues
7. Replace <img> with Next.js <Image>
8. Replace <a> with Next.js <Link>
9. Add loading states for all async actions
10. Test mobile responsiveness

### Files Likely Touched

- `frontend/src/app/page.tsx` (convert to server component)
- `frontend/src/app/sitemap.ts` (new)
- `frontend/public/robots.txt` (new)
- `frontend/src/app/layout.tsx` (metadata)
- `frontend/src/app/listing/[id]/page.tsx` (structured data)
- `frontend/src/components/*` (a11y fixes, loading states)
- `frontend/next.config.ts` (images config)

### Acceptance Criteria

- [ ] Home page server-rendered
- [ ] Dynamic sitemap at /sitemap.xml
- [ ] robots.txt configured
- [ ] Open Graph tags present
- [ ] Structured data for listings
- [ ] Lighthouse a11y score > 90
- [ ] All images use Next.js Image
- [ ] All links use Next.js Link
- [ ] Loading states on all async actions
- [ ] Mobile responsive verified
- [ ] Build succeeds

### Tests

```bash
# Lighthouse CI or manual check
lighthouse https://localhost:3000 --view
```

### Risks

- Server component conversion may break client-side features
- Image optimization may break external images
- Metadata changes may affect social sharing

### Rollback

- Revert to client component
- Remove sitemap and robots.txt
- Revert metadata changes

### Out of Scope

- Full Core Web Vitals optimization
- Internationalization (i18n)
- Advanced SEO (canonicals, hreflang)

---

## PHASE 7: Operations & Observability

**Goal:** Improve production monitoring and reliability  
**Skill Proves:** DevOps practices, observability, operational excellence  
**Effort:** 6 hours (2 days)

### Tasks

1. Add structured logging (Pino)
2. Configure Sentry for error tracking
3. Add comprehensive health check
4. Add database connectivity check to health endpoint
5. Document whether to upgrade Render tier
6. Add graceful shutdown for Socket.io
7. Add request ID middleware
8. Document incident response process

### Files Likely Touched

- `backend/src/lib/logger.ts` (new)
- `backend/src/server.ts` (logging, health check, request ID)
- `backend/src/sentry.ts` (new)
- `backend/src/socket.ts` (graceful shutdown)
- `backend/render.yaml` (tier upgrade if chosen)
- `docs/INCIDENT_RESPONSE.md` (new)

### Acceptance Criteria

- [ ] Structured logging in place
- [ ] Sentry configured for frontend and backend
- [ ] Health check includes database
- [ ] Socket.io closes gracefully on shutdown
- [ ] Request IDs in all logs
- [ ] Incident response documented
- [ ] Render tier decision documented

### Cost

- Sentry (free tier): $0 (5,000 errors/month)
- Render Starter: $7/month (no spin-down, 512MB RAM) - optional
- **Total additional cost: $0-$7/month**

### Tests

```bash
# Check health endpoint
curl https://your-api.onrender.com/health

# Verify Sentry errors appear in dashboard
# Trigger test error
```

### Risks

- Sentry free tier may be insufficient
- Logging adds overhead
- Render upgrade adds cost

### Rollback

- Remove Sentry
- Revert logging changes
- Downgrade Render if upgraded

### Out of Scope

- Full observability stack (Prometheus, Grafana)
- Log aggregation (ELK, Datadog)
- APM (Application Performance Monitoring)

---

## PHASE 8: Presentation & Documentation

**Goal:** Create professional portfolio presentation  
**Skill Proves:** Communication, documentation, portfolio building  
**Effort:** 6 hours (2 days)

### Tasks

1. Update README with accurate information
2. Create architecture diagram
3. Add screenshots folder with key screens
4. Write case study (problem, solution, results)
5. Update CONTRIBUTING.md
6. Add badges for build status, coverage
7. Create demo script for reviewers
8. Add project overview video (optional)

### Files Likely Touched

- `README.md` (update)
- `docs/ARCHITECTURE.md` (new with diagram)
- `screenshots/` (new folder with images)
- `docs/CASE_STUDY.md` (new)
- `CONTRIBUTING.md` (update)
- `scripts/demo.sh` (new)
- `.github/workflows/badges.yml` (new, optional)

### Acceptance Criteria

- [ ] README accurate and up-to-date
- [ ] Architecture diagram created
- [ ] Screenshots: home, listing detail, booking, dashboard, AI widget
- [ ] Case study written (500-1000 words)
- [ ] Contributing guidelines clear
- [ ] Build status badge present
- [ ] Demo script works
- [ ] Optional: 2-3 minute demo video

### Tests

```bash
# Run demo script
./scripts/demo.sh
```

### Risks

- Screenshots may become outdated
- Diagram may not reflect changes
- Case study may overshoot

### Rollback

- Revert README changes
- Remove screenshots
- Delete case study

### Out of Scope

- Full marketing website
- Video production
- Press kit

---

## MINIMUM VIABLE PHASES FOR JOB APPLICATIONS

After completing **Phases 1-2**, you can start applying:

1. **Phase 1 (Urgent Fixes):** Shows you address critical security issues
2. **Phase 2 (Build + Tests + CI):** Shows you can establish quality gates

**Total Time:** 15 hours (5 days at 3 hours/day)

These two phases demonstrate that you can identify and fix critical issues, and establish basic testing and CI. The remaining phases (3-8) add polish and differentiate you as a senior candidate.

**Stronger Application Set:** Phases 1-5 (including AI tool calling) - 39 hours (13 days at 3 hours/day)

---

## PHASE SCHEDULE (18 hours/week, 3 hours buffer)

| Week | Phases | Planned Hours | Notes |
|------|--------|---------------|-------|
| 1 | Pre-req + Phase 1 | 6 | Pre-req (3h) + Urgent Fixes (3h) |
| 2 | Phase 2 | 12 | Build + Tests + CI |
| 3 | Phase 2 + Phase 3 | 15 | Complete Phase 2 (3h) + Security (12h) |
| 4 | Phase 3 + Phase 4 | 15 | Complete Phase 3 (6h) + Public Pages (9h) |
| 5 | Phase 4 + Phase 5 | 15 | Complete Phase 4 (6h) + AI Feature (9h) |
| 6 | Phase 5 + Phase 6 | 15 | Complete Phase 5 (6h) + Operations (6h) + 3h buffer |
| 7 | Phase 6 + Phase 7 | 12 | Complete Phase 6 (3h) + Presentation (9h) |
| 8 | Buffer | 0 | Apply for jobs, handle edge cases |

**Total:** 8 weeks to complete all phases (60 hours planned + 18 hours buffer/review/debugging = 78 hours total)

**Minimum for applications:** 2 weeks (Phases 1-2: 15 hours planned + 6 hours buffer = 21 hours total)

**Stronger application set:** 5 weeks (Phases 1-5: 39 hours planned + 15 hours buffer = 54 hours total)

---

## WORKFLOW

See `doc/WORKFLOW.md` for the detailed process for each phase.

---

## DECISIONS

See `doc/DECISIONS.md` for architecture decisions made during implementation.

---

## PROGRESS

See `doc/PROGRESS.md` for current phase status and next actions.
