# Workflow

How work moves from plan to production in this repo.

## Roles

- **Human**: owns all git operations, opens/merges PRs, approves gates (dependencies, migrations, auth changes, secrets).
- **Agent (Implementer)**: picks one item from `docs/PLAN.md`, implements it on the current branch, verifies, and outputs a Ship kit. Never commits.
- **Agent (Reviewer)**: reviews a diff/PR against `docs/AUDIT.md`, `AGENTS.md` code rules, and the item's "done when" criteria. See `docs/prompts/review.md`.

## Lifecycle of one item

1. **Select** — take the next unchecked item in `docs/PLAN.md` (or an issue referencing it). Confirm it is not gated.
2. **Plan** — agent posts a 5-line plan (files, approach, risks, verification). Human can redirect.
3. **Implement** — one concern per PR, ~<400 lines. Follow `docs/prompts/implement.md`.
4. **Verify** — `pnpm lint && pnpm typecheck && pnpm test && pnpm build` (adjust until Phase 0 lands the scripts). Check the Vercel preview for UI changes.
5. **Ship kit** — agent prints the kit and saves `docs/pr-drafts/<pr-id>.md`.
6. **Human ships** — creates branch `phase-N/<short-name>` off `develop`, commits, pushes, opens PR **into `develop`**.
7. **Review** — reviewer agent (or human) checks against `docs/prompts/review.md`; iterate until approved.
8. **Merge** — squash-merge into `develop`. Vercel preview deploys automatically.
9. **Release** — when a phase (or several) is ready, open a `develop → main` PR. Tag the release.

## Branching

```
main        ← production (releases only)
develop     ← integration (default base for all PRs)
phase-N/x   ← short-lived item branches, cut from develop, PR back into develop
```

- Never commit directly to `develop` or `main`.
- Keep item branches short-lived; delete after merge.
- Hotfixes: branch from `main`, PR to `main`, then merge `main` back into `develop`.

## Gates — stop and ask before

- Adding/removing/upgrading dependencies
- Database migrations or schema changes (`prisma/`)
- Anything in auth (login, signup, session, cookies, `src/lib/auth.ts`)
- New env vars or secrets
- Anything that spends money (Gemini API usage limits, paid services)
- Deleting or rewriting user data

## Definition of done (every PR)

- [ ] Scope matches exactly one PLAN item; nothing extra snuck in
- [ ] `pnpm lint && pnpm typecheck && pnpm test && pnpm build` pass
- [ ] No new `any`, no `console.log`, no `alert()`/`confirm()`
- [ ] Inputs validated; user-data queries scoped by session user id
- [ ] Server Components by default; `"use client"` minimal
- [ ] Docs updated if behavior/setup/env changed (`README.md`, `.env.example`)
- [ ] Ship kit produced; PR description filled from the template
- [ ] Reviewer sign-off (agent review or human)

## Cadence suggestion

- One item per session/day keeps PRs reviewable.
- After each phase: verify `develop` deploys cleanly on Vercel, then plan the next phase.
- Re-run `npm audit` (or `pnpm audit`) at the start of each phase.
