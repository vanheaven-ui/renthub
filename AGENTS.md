# RentHub Agent Configuration

This document contains configuration for Devin agents working on the RentHub project.

---

## Project Overview

**Name:** RentHub P2P  
**Type:** Full-stack Next.js/TypeScript rental marketplace with AI integration  
**Stack:**
- Frontend: Next.js 15.5, React 19, TypeScript, TailwindCSS, TanStack Query
- Backend: Express 5, TypeScript, Prisma, PostgreSQL (Supabase), Socket.io
- AI: Google Gemini 2.5 Flash
- Deployment: Vercel (frontend), Render (backend)

---

## Architecture

```
┌─────────────────┐
│   Vercel (Frontend)  │
│   Next.js 15.5  │
└────────┬────────┘
         │ HTTPS + CORS
         ↓
┌─────────────────┐
│   Render (Backend)   │
│   Express + Socket.io │
└────────┬────────┘
         │ Prisma (pooler URL)
         ↓
┌─────────────────┐
│   Supabase (PostgreSQL) │
│   Database + Storage    │
└─────────────────┘
         │
         ↓
┌─────────────────┐
│   Gemini API (AI)     │
└─────────────────┘
```

---

## Conventions

### File Structure

```
renthub/
├── backend/
│   ├── src/
│   │   ├── controllers/  # Route handlers
│   │   ├── routes/      # Express routes
│   │   ├── middleware/  # Auth, rate limiting, etc.
│   │   ├── lib/         # Utilities (prisma, jwt, logger)
│   │   ├── config/      # Configuration (supabase)
│   │   └── types/       # TypeScript types
│   ├── prisma/
│   │   └── schema.prisma
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/         # Next.js App Router pages
│   │   ├── components/  # React components
│   │   ├── lib/         # Utilities (api, socket)
│   │   └── types/       # TypeScript types
│   └── package.json
├── doc/                 # Documentation (AUDIT, PLAN, WORKFLOW, etc.)
└── prDrafts/            # PR drafts for each phase
```

### Code Style

- **TypeScript:** Strict mode enabled
- **ESLint:** Configured for Next.js and TypeScript
- **Prettier:** Default config (to be added)
- **Naming:** camelCase for variables/functions, PascalCase for components/types
- **Imports:** Absolute imports with `@/` alias

### Commit Messages

Use Conventional Commits format:

```
feat: add user authentication
fix: resolve booking overlap race condition
docs: update README with deployment instructions
test: add unit tests for booking controller
```

---

## Commands

### Backend

```bash
cd backend

# Development
npm run dev

# Build
npm run build

# Start production
npm start

# Run Prisma migrations
npx prisma migrate deploy

# Generate Prisma client
npx prisma generate

# TypeScript check
npx tsc --noEmit
```

### Frontend

```bash
cd frontend

# Development
npm run dev

# Build
npm run build

# Start production
npm start

# Lint
npm run lint
```

### Git

```bash
# Create feature branch from develop
git checkout develop
git pull origin develop
git checkout -b phase-NN-slug

# Stage files (explicit paths only)
git add backend/src/file.ts

# Commit
git commit -m "feat: description"

# Push
git push -u origin phase-NN-slug

# Create PR
gh pr create --base develop --title "Title" --body-file prDrafts/file.md
```

---

## Boundaries

### What Agents CAN Do

- Read and analyze code
- Write and edit code files
- Run safe commands (typecheck, lint, test, build)
- Create documentation
- Create PR drafts
- Provide commands for user to run

### What Agents CANNOT Do

- Commit, push, merge, or create PRs (provide commands instead)
- Run commands that write to remote databases
- Read or print secret values
- Run migration commands without user approval
- Make destructive changes without user approval

---

## Definition of Done

A phase is complete when:

1. **All acceptance criteria met** (as specified in PLAN.md)
2. **All tests pass** (npm test)
3. **Build succeeds** (npm run build)
4. **Lint passes** (npm run lint)
5. **Manual verification complete** (user-tested key flows)
6. **Self-review complete** (code reviewed for security and quality)
7. **PR draft created** (in prDrafts/)
8. **User approval received**

---

## Key Dependencies

### Backend

- `@prisma/client` - ORM
- `express` - Web framework
- `jsonwebtoken` - JWT auth
- `bcrypt` - Password hashing
- `socket.io` - Real-time
- `@google/genai` - Gemini AI
- `@supabase/supabase-js` - Storage client

### Frontend

- `next` - Framework
- `react` - UI library
- `@tanstack/react-query` - Data fetching
- `axios` - HTTP client
- `socket.io-client` - Real-time client
- `framer-motion` - Animations

---

## Environment Variables

See `backend/.env.example` for required variables:

- `DATABASE_URL` - PostgreSQL pooler URL
- `DIRECT_URL` - PostgreSQL direct URL (for migrations)
- `JWT_SECRET` - JWT signing secret
- `FRONTEND_URL` - Frontend URL (CORS)
- `SUPABASE_URL` - Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Supabase service role key
- `SUPABASE_BUCKET_NAME` - Storage bucket name
- `GEMINI_API_KEY` - Google Gemini API key
- `FLUTTERWAVE_PUBLIC_KEY` - Flutterwave public key
- `FLUTTERWAVE_SECRET_KEY` - Flutterwave secret key

---

## Testing Strategy

### Backend (Jest)

- Unit tests for controllers
- Integration tests for routes
- Tests for critical paths: auth, bookings, AI

### Frontend (React Testing Library)

- Component tests
- Integration tests for key user flows
- Tests for: login, booking creation, listing creation

### CI (GitHub Actions)

- Run on push and PR
- Steps: lint → test → build
- Fail on any step

---

## Documentation

- `doc/AUDIT.md` - Security and quality audit findings
- `doc/PLAN.md` - Improvement plan with phases
- `doc/WORKFLOW.md` - Workflow for each phase
- `doc/PROGRESS.md` - Current phase status
- `doc/DECISIONS.md` - Architecture decisions (to be created)
- `README.md` - Project overview and setup
- `CONTRIBUTING.md` - Contribution guidelines

---

## References

- [Next.js Docs](https://nextjs.org/docs)
- [Prisma Docs](https://www.prisma.io/docs)
- [Express Docs](https://expressjs.com/)
- [Socket.io Docs](https://socket.io/docs/)
- [Gemini API Docs](https://ai.google.dev/docs)
- [Supabase Docs](https://supabase.com/docs)
