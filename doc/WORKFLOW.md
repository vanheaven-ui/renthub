# RentHub Improvement Workflow

This document describes the loop for every phase of the improvement programme.

---

## PHASE WORKFLOW

For each phase in `doc/PLAN.md`:

### 1. Read PROGRESS.md

Check the current phase status and next action before starting work.

```bash
cat doc/PROGRESS.md
```

### 2. Plan the Phase

Review the phase details in `doc/PLAN.md`:
- Goal and skill it proves
- Tasks breakdown
- Files likely touched
- Acceptance criteria
- Tests
- Risks and rollback plan

### 3. Get Approval

Before starting implementation, confirm with the user:
- You understand the phase scope
- You have the necessary tools/dependencies
- The timeline fits within weekly hours

**Wait for user approval before proceeding.**

### 4. Implement with Tests

Follow this order for each task:

1. **Read** the relevant files to understand current implementation
2. **Write** the implementation
3. **Write** tests for the implementation (if tests exist)
4. **Run** tests to verify they pass
5. **Run** lint and typecheck

```bash
# Backend
cd backend
npm test
npm run lint
npm run build

# Frontend
cd frontend
npm run lint
npm run build
```

### 5. Verify

Run the acceptance criteria for the phase:

```bash
# Run all tests
npm test

# Run build
npm run build

# Manual verification steps (as specified in PLAN.md)
```

### 6. Self-Review (Fresh Subagent)

If a fresh subagent is available, run a self-review:

```bash
# Ask a subagent to review the changes
# Focus on:
# - Code quality
# - Security implications
# - Edge cases
# - Test coverage
```

If no subagent is available, do a manual self-review:
- Read through all changed files
- Check for security issues
- Verify edge cases are handled
- Ensure tests cover critical paths

### 7. Finalize PR Draft

Create a PR draft in `prDrafts/phase-NN-<slug>.md`:

```markdown
# Phase NN: <Phase Name>

## Summary
Brief description of what was changed.

## Changes
- [ ] Task 1
- [ ] Task 2
- ...

## Files Changed
- file1.ts
- file2.ts
- ...

## How to Test
1. Step 1
2. Step 2
- Verify X
- Verify Y

## Screenshots Needed
- (if applicable)

## Risks
- Risk 1
- Risk 2

## Rollback Plan
- Step 1
- Step 2

## Checklist
- [ ] All acceptance criteria met
- [ ] Tests pass
- [ ] Build succeeds
- [ ] Manual verification complete
- [ ] Self-review complete
```

### 8. Hand Off to User

Provide the user with:
1. Summary of changes
2. PR draft location
3. Commands to create and push the PR (see HANDOFF section below)
4. Any blockers or issues encountered

**Wait for user approval before creating the PR.**

### 9. Update PROGRESS.md

After the PR is merged:
- Mark current phase as completed
- Update next action to next phase
- Note any lessons learned

---

## BRANCH STRATEGY

- `develop`: Development branch (base for all PRs)
- `main`: Production branch (only after develop phase is complete)
- `phase-NN-<slug>`: Feature branch for each phase

---

## RELEASE PROCESS

### Phase Release (develop → develop)

Each phase is a PR to `develop`:
1. Create feature branch from `develop`
2. Implement phase
3. Create PR to `develop`
4. Review and merge
5. Delete feature branch

### Production Release (develop → main)

After all phases (or minimum viable phases) are complete:
1. Ensure all tests pass on `develop`
2. Deploy preview from `develop` and test thoroughly
3. Create PR from `develop` to `main`
4. Review and merge
5. Deploy production from `main`

---

## HANDOFF COMMANDS

After completing a phase and getting user approval, provide these commands (PowerShell for Windows):

### Git Commands (PowerShell)

```powershell
# Check current branch and status
git branch
git status

# Create feature branch from develop
git checkout develop
git pull origin develop
git checkout -b phase-NN-slug

# Stage files (explicit paths, never git add .)
git add backend/src/lib/jwt.ts
git add backend/src/controllers/userController.ts
git add backend/src/validation/schemas.ts
# ... add all changed files

# Commit with Conventional Commit message
git commit -m "feat: description"

# Push to origin
git push -u origin phase-NN-slug

# Create PR
gh pr create --base develop --title "Title" --body-file prDrafts/file.md
```

### Release Commands (develop → main) (PowerShell)

```powershell
# Ensure develop is up to date
git checkout develop
git pull origin develop

# Create release branch
git checkout -b release/v1.0.0

# Run final verification
cd backend; npm test; npm run build
cd ../frontend; npm test; npm run build

# Push release branch
git push -u origin release/v1.0.0

# Create PR to main
gh pr create --base main --title "Release v1.0.0" --body "Release v1.0.0 to production after completing phases 1-3"
```

---

## CONTINGENCY PLANS

### If Tests Fail

1. Identify the failing test
2. Debug the issue
3. Fix the implementation or the test
4. Re-run tests
5. If blocked, document in PROGRESS.md and notify user

### If Build Fails

1. Check lint errors
2. Check TypeScript errors
3. Fix errors
4. Re-run build
5. If blocked, document in PROGRESS.md and notify user

### If User Rejects Phase

1. Document user feedback in PROGRESS.md
2. Adjust plan if needed
3. Re-plan with user approval
4. Resume implementation

### If Time Overruns

1. Assess remaining tasks
2. Prioritize critical acceptance criteria
3. Negotiate scope reduction with user
4. Update PLAN.md if phase split is needed

---

## NOTES

- Never commit, push, merge, or create PRs without user approval
- Never run commands that write to remote databases
- Never read or print secret values
- Always use .env.example or variable names in code
- Always stage files with explicit paths, never `git add .`
- Always use Conventional Commit messages
- Always verify commands before providing them to the user
