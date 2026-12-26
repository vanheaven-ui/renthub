# Phase 0: Separate Development Environment

## Summary

Create a separate development database and backend service to isolate development changes from production data. Use same environment variable names with different values per environment.

## Changes

- [ ] Create new Supabase project for development (free tier)
- [ ] Configure environment variables (same names, different values per environment)
- [ ] Create separate Render backend service for development (free tier)
- [ ] Configure Render branch-based environment variables
- [ ] Update .env.example with environment separation documentation
- [ ] Update README.md with environment separation documentation
- [ ] Document Vercel preview variables
- [ ] Verify current Supabase and Render plans
- [ ] Verify local development uses development database
- [ ] Verify production uses production database

## Files Changed

- `backend/.env.example` (document environment separation)
- `backend/render.yaml` (add dev service config)
- `README.md` (document environment separation)
- `doc/DECISIONS.md` (record environment decision)

## How to Test

1. Create development Supabase project:
   - Go to https://supabase.com/dashboard
   - Create new project "renthub-dev"
   - Note database connection strings

2. Create development Render service:
   - Go to https://dashboard.render.com
   - Create new web service "renthub-api-dev"
   - Configure with development environment variables
   - Set to free tier

3. Configure Render branch-based environments:
   - Set develop branch to use development variables
   - Set main branch to use production variables

4. Update local .env:
   ```bash
   # Use development database for local dev
   DATABASE_URL=postgresql://postgres.DEV_PROJECT_REF:PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres?pgbouncer=true
   DIRECT_URL=postgresql://postgres.DEV_PROJECT_REF:PASSWORD@db.DEV_PROJECT_REF.supabase.co:5432/postgres
   SUPABASE_URL=https://DEV_PROJECT_REF.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=dev_service_role_key
   JWT_SECRET=dev_jwt_secret
   FRONTEND_URL=http://localhost:3000
   ```

5. Run migrations on development database:
   ```bash
   cd backend
   npx prisma migrate deploy
   ```

6. Verify production database is unaffected:
   - Check production Supabase dashboard
   - Verify no new tables/data in production

## Screenshots Needed

None

## Risks

- **Environment confusion:** Developers may accidentally use production database for testing
- **Cost:** If Supabase Dev exceeds free tier limits (500MB DB, 1GB storage)
- **Data loss:** If development database is deleted by mistake
- **Render configuration:** Branch-based environment variables may be complex

## Rollback Plan

1. Delete development Supabase project
2. Delete development Render service
3. Revert environment variable changes
4. Revert README.md changes
5. Revert render.yaml changes

## Checklist

- [ ] Development Supabase project created (free tier)
- [ ] Development Render service created (free tier)
- [ ] Environment variables documented (DATABASE_URL, SUPABASE_URL, JWT_SECRET, FRONTEND_URL, etc.)
- [ ] Render configured for branch-based environments
- [ ] Vercel preview variables documented
- [ ] Current Supabase plan verified (free or Pro)
- [ ] Current Render plan verified (free tier)
- [ ] Local dev verified to use development database
- [ ] Production verified to use production database
- [ ] Cost impact documented ($0 additional)

