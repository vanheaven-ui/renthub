# Phase 2: Build Passing, Minimal Tests, CI

**Status:** PROVISIONAL - Not yet implemented

## Summary

Establish quality gate with build passing, minimal tests for critical paths, and CI automation. Fix all ESLint errors and set up GitHub Actions.

## Changes

- [ ] Fix all frontend ESLint errors (19 errors, 9 warnings)
- [ ] Add ESLint configuration to backend
- [ ] Set up Jest for backend (minimal tests)
- [ ] Set up React Testing Library for frontend (minimal tests)
- [ ] Write tests for auth login
- [ ] Write tests for booking creation overlap check
- [ ] Create GitHub Actions workflow for CI
- [ ] Add Prettier for code formatting
- [ ] Add pre-commit hooks (husky, lint-staged)

## Files Changed

- `frontend/src/app/*` (fix ESLint errors)
- `backend/jest.config.js` (new)
- `backend/src/controllers/authController.test.ts` (new)
- `backend/src/controllers/bookingController.test.ts` (new)
- `frontend/jest.config.js` (new)
- `frontend/src/components/ListingCard.test.tsx` (new)
- `.github/workflows/ci.yml` (new)
- `backend/.eslintrc.json` (new)
- `backend/.prettierrc` (new)
- `frontend/.prettierrc` (new)
- `.husky/pre-commit` (new)
- `backend/package.json` (add dependencies)
- `frontend/package.json` (add dependencies)

## How to Test

1. Run lint:
   ```bash
   cd backend && npm run lint
   cd ../frontend && npm run lint
   ```
2. Run tests:
   ```bash
   cd backend && npm test
   cd ../frontend && npm test
   ```
3. Run build:
   ```bash
   cd backend && npm run build
   cd ../frontend && npm run build
   ```
4. Trigger GitHub Actions by pushing to a branch
5. Verify CI runs successfully

## Screenshots Needed

- GitHub Actions workflow passing

## Risks

- ESLint fixes may be extensive and time-consuming
- Test setup may have configuration issues
- Pre-commit hooks may slow development
- GitHub Actions may have permission issues

## Rollback Plan

1. Disable GitHub Actions workflow
2. Remove pre-commit hooks
3. Delete test files
4. Revert ESLint fixes
5. Remove Prettier configuration

## Checklist

- [ ] Zero ESLint errors (frontend and backend)
- [ ] Backend tests for auth login pass
- [ ] Backend tests for booking overlap check pass
- [ ] Frontend tests for key components pass
- [ ] GitHub Actions runs on push/PR
- [ ] CI runs tests, lint, and build
- [ ] Pre-commit hooks run lint
- [ ] Code formatted with Prettier
- [ ] All tests pass
- [ ] Build succeeds
