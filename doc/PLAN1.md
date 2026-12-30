# Plan

Phased improvement plan derived from `docs/AUDIT.md`. Each item is sized to be **one PR** (branch `phase-N/<short-name>`, base `develop`, under ~400 lines where possible). Work top to bottom; items within a phase can be reordered. Do not start an item that is not listed here or in an issue.

Conventions: ✅ done · scope = what the PR touches · out of scope = what it must NOT touch.

---

## Phase 0 — Safety & bug fixes

Goal: patch known vulnerabilities, fix real bugs, remove dead weight. No visual redesign.

### 0.1 `phase-0/deps-and-toolchain` ✅ merged
- **Scope**: `package.json`, `pnpm-lock.yaml` (commit it; remove `package-lock.json`), `next.config.ts` (only if needed for the upgrade), CI workflow already exists — verify it passes.
- Upgrade `next` 15.4.4 → latest patched 15.x (clears the critical RCE/SSRF advisories). **Approved:** upgrading `next-auth` and `@auth/*` packages is allowed here despite the auth gate — they are required to clear the critical `@auth/core` advisories. Keep auth behavior unchanged; verify login/signup still work on preview.
- Fix `"lint"` script (`next lint` is deprecated) → `eslint .`; add `typecheck` and `test` scripts.
- Remove unused deps `axios`, `google-auth-library`, `@google/generative-ai` (deprecated; AI route migration to `@google/genai`/AI SDK is Phase 4).
- **Out of scope**: app logic, UI, Prisma schema.
- **Done when**: `pnpm audit` shows 0 critical in `next`/`next-auth`; `pnpm lint && pnpm typecheck && pnpm build` pass.

### 0.2 `phase-0/api-hardening` ✅ merged
- **Scope**: `src/app/api/**` only.
- Add **zod** (approved) validation to all POST/PATCH bodies: favorites, notes, signup, ai. Type-check `chapter`/`verseNumber`/`verse` as integers with NaN guards. Cap note `content` structure (array of slate nodes, max depth/size).
- Add a simple in-memory or Upstash-free rate limit for `/api/ai` and `/api/signup` (per-IP, e.g. 10 req/min) — keep it dependency-free.
- Return consistent error shape `{ error: string }`.
- **Out of scope**: auth flow changes, schema migrations.
- **Done when**: malformed bodies return 400 not 500; AI endpoint rejects >N requests/min; existing happy paths still work.

### 0.3 `phase-0/bugfixes-and-cleanup` ✅ merged
- **Scope**: `src/hooks/useVerse.ts`, `src/lib/bibleApi.ts`, `src/components/VerseItem.tsx` (delete), `src/lib/backendApi.ts` (remove dead auth helpers), `scripts/sync-google-users.js` (delete duplicate), `src/app/books/page.tsx` (OT/NT split), `src/app/globals.css` + `layout.tsx` (font conflict).
- Pass the abort signal through `fetchVerseOfTheDay`; fix the reference regex to handle multi-word books ("1 Corinthians 13:4", "Song of Solomon"); delete `VerseItem.tsx`, dead `loginUser`/`signupUser`/`AuthResponse` code, stale `.js` script; resolve the Inter/Montserrat conflict (keep Montserrat); make OT/NT classification not depend on `Number(id)` **[verify API id shape first — if unverifiable, sort by canonical book order list]**.
- **Out of scope**: UI redesign. (Chapter-page guest access moved to 0.4.)
- **Done when**: lint/typecheck pass; search for "1 Corinthians 13:4" routes to reference lookup; no unused exports remain.
- **Note**: this PR adds the first real tests — **vitest is approved here** as a devDependency (replaces the temporary `test` placeholder script from 0.1).

### 0.4 `phase-0/guest-chapter-read` — merged
- **Scope**: `src/app/books/[bookName]/[chapterNumber]/page.tsx` only.
- Remove the `status !== "authenticated"` early return so guests can read chapters; fetch favorites/notes only when a session exists; prompt sign-in (inline, not `alert()`) when a guest tries to favorite or annotate.
- Small PR — run right after 0.3. This is the biggest portfolio risk (guests currently see an infinite spinner), so it does not wait for Phase 1.
- **Out of scope**: server-component conversion (Phase 1.2), notes/favorites feature changes.
- **Done when**: logged-out user can open any chapter and read verses; favorite/note actions prompt login; signed-in behavior unchanged.

---

## Phase 1 — Server-first rendering + SEO

Goal: pages render on the server, are indexable, and load fast. Biggest portfolio-visible win.

### 1.1 `phase-1/seo-foundation` — merged
- **Scope**: `src/app/layout.tsx`, new `sitemap.ts`, `robots.ts`, `manifest.ts`, `icon.svg`, per-route `generateMetadata` for `books/[bookName]` and `books/[bookName]/[chapterNumber]` (via small server `layout.tsx` files — pages stay client components), JSON-LD (`Book`/`Chapter` only — verse-level markup waits for 1.2) on chapter pages, `.env.example` (`NEXT_PUBLIC_SITE_URL`, falls back to `VERCEL_PROJECT_PRODUCTION_URL` then localhost), `noindex` on `/favorites`.
- Title template (`%s · Bible Nav`), real description/keywords, OG + Twitter metadata, canonical URLs.
- **Out of scope**: converting pages to server components (1.2), visual changes.
- **Done when**: view-source shows per-page titles/descriptions; `sitemap.xml` lists book/chapter URLs; Rich Results test shows no errors.

### 1.2 `phase-1/server-components` + `phase-1/server-components-2` — merged
- **Scope**: `src/app/page.tsx`, `books/page.tsx`, `books/[bookName]/page.tsx`, `books/[bookName]/[chapterNumber]/page.tsx`, `search/page.tsx` + new `loading.tsx`/`error.tsx` boundaries.
- **Split**: PR 1 covered `books/page.tsx`, `books/[bookName]/page.tsx`, `books/[bookName]/[chapterNumber]/page.tsx` + loading/error boundaries for the books segments. PR 2 (`phase-1/server-components-2`) covers `page.tsx` (verse card + features as client islands) and `search/page.tsx` (server-rendered `?q=` results + `SearchExplorer` island) + search loading/error boundaries.
- Move data fetching server-side (fetch with `revalidate`; Bible APIs already cached 12h). Keep interactive parts (favorites, notes, verse panel, AI drawer) as small client islands.
- Guest chapter reading was fixed in 0.4 — preserve that behavior while converting.
- **Out of scope**: notes/favorites feature changes, design changes.
- **Done when**: chapter HTML contains verse text without JS; Lighthouse SEO ≥ 95; guests can still read any chapter (0.4 regression check).

### 1.3 `phase-1/verse-of-day-ssr` — merged
- **Scope**: homepage verse card (`VerseOfDayCard`) + `useVerse`, `bibleApi.ts` server helper + static fallback list, `verseStore` (kept — still used by Navbar's `hasNewVerse`).
- Render verse-of-day on the server (daily `revalidate`), keep client refresh as progressive enhancement; fix or remove the zustand `verseStore` if it becomes redundant.
- **Out of scope**: other homepage sections.
- **Done when**: homepage HTML includes today's verse; no client fetch waterfall for it.

---

## Phase 2 — Look & speed

### 2.1 `phase-2/assets-and-images` — merged
- **Scope**: `public/`, image usage.
- Compress/convert `nav-bg.jpg` (2.7 MB → target < 300 KB, e.g. webp/avif), audit `parchment-bg*.png`, delete unused `background.jpg`/`parchment-bg-2.png`/default Next svgs after confirming, adopt `next/image` for content images.
- **Result**: `nav-bg.jpg` → `nav-bg.webp` (4032×3024 → 1600×1200, q72, 2.82 MB → 210 KB); `parchment-bg.png` → `parchment-bg.webp` (305 KB → 47 KB). All references updated (all CSS backgrounds — `next/image` N/A, no content images exist). `background.jpg`, `parchment-bg-2.png`, default SVGs were already removed in the workflow PR. `public/` total: 3.13 MB → 256 KB (−92%). One-off optimizer: `scripts/optimize-images.mjs` (uncommitted).
- **Done when**: total `public/` weight down ≥ 70%; no image > 500 KB unoptimized.

### 2.2 `phase-2/design-tokens` — merged
- **Scope**: `globals.css`, `tailwind.config.ts`, shared class constants.
- Replace scattered hex literals (`#6b705c`, `#a4161a`, `#d4af37`, `#f9f5e7`…) with Tailwind theme tokens; consistent spacing/radius/shadow scale; fix `font-family` in globals to use the `next/font` variable.
- **Result**: 30 palette tokens in `src/lib/themeColors.ts` (single source — imported by `tailwind.config.ts` and non-className usages); 418 arbitrary-value classes (`bg-[#…]` etc.) swapped across 26 files, opacity variants preserved; remaining hex only in `manifest.ts`/`icon.svg` (allowed) and SVG/JS color props now read from `colors`; `globals.css` font-family uses `var(--font-montserrat)` (rendered font unchanged — `montserrat.className` already applied on `<body>`).
- **Done when**: no raw hex outside the theme definition; visual diff is intentionally reviewed.

### 2.3 `phase-2/bundle-diet` — merged
- **Scope**: imports, `next.config.ts`.
- Lazy-load `framer-motion`, `slate`, `react-markdown`, `react-tooltip` via `next/dynamic`; tree-shake lucide icons; remove unused deps (`react-tooltip` if unused, `zustand` persist if dropped).
- **Result**: `AIChatDrawer` → `next/dynamic` ssr:false (all pages); `AIChat` (react-markdown) dynamic inside drawer, loads on first open; `ChapterVersesClient` + `SearchExplorer` dynamic ssr:true (verse/result HTML preserved); `NoteEditor` (slate-react) dynamic with skeleton fallback. Removed `react-tooltip` + `slate-history` (zero imports). lucide-react already uses named imports (covered by Next optimizePackageImports). Chapter First Load JS 214 → 185 kB.
- **Done when**: `next build` bundle report shows smaller First Load JS on chapter page; no regression in interactions.

---

## Phase 3 — Engagement ✅ complete (3.1–3.3 merged)

### 3.1 `phase-3/reading-experience` + `phase-3/reading-experience-2` — merged
- Prev/next chapter navigation, verse deep-linking polish, copy/share verse buttons, reading progress indicator.
- **Result**: `getAdjacentChapters` helper (`src/lib/chapterNav.ts` + tests, incl. out-of-range guard) resolves prev/next across book boundaries; `ChapterNav` renders prev/next `Link`s (descriptive aria-labels) at top and bottom of the chapter inside the SSR'd island. Deep-linking: `?verse=N` (search links, read client-side) + `#verse-N` hash on load/hashchange; scroll honors `prefers-reduced-motion`; highlight adds a non-color dot marker; verse cards carry `id="verse-N"`; invalid/out-of-range anchors no-op. **Reading fixes (audit)**: chapter route is now ISR (`revalidate = 43200`, `generateStaticParams → []`, `dynamicParams`) — build shows `●` not `ƒ`; `ChapterVersesClient` keyed by book+chapter (state/scroll reset, focus → heading); verse cards extracted to `React.memo` `VerseCard` with favorites/notes indexed via `useMemo` (`layout` animation dropped); favorites/notes load guarded by request-id (no stale writes), one auto-retry on 5xx + manual Retry with inline `role="alert"` message; `/api/notes` + `/api/favorites` return 401 when `session.user.id` is missing (closes a cross-user data-leak path). **Part 2 (`reading-experience-2`)**: copy/share buttons on every verse card — Copy writes `"<text> — <Book> <ch>:<v>"` via `navigator.clipboard` (execCommand fallback, inline `role="status"` confirmation, works for guests); Share uses Web Share API when available else copies the canonical `siteUrl()` `#verse-N` link. `ReadingProgress` bar tracks the chapter's own scroll container (passive listener + ResizeObserver, `aria-hidden`, `motion-reduce` honored, no layout shift). VerseCard gained `bookName`/`chapterNumber` props — memoization and stable callbacks preserved. `verseShare.ts` helpers + tests.
- **Done when**: user can read continuously book→chapter without returning to index.

### 3.2 `phase-3/search-ux` — merged
- Instant/reference-aware search UI, recent searches, keyboard shortcut (`/` to focus), empty/error states.
- **Result**: `parseBibleReference` + `buildChapterVerseHref` in `bibleApi.ts` (canonical books, aliases, BOOK_CHAPTERS validation) power a "Go to <ref>" deep-link card (`/books/<Book>/<ch>#verse-N`) shown alongside keyword results; results are now real `Link`s to chapter deep-links (keyboard accessible). Recent searches (last 5, deduped, localStorage with full try/catch) with Clear button, recorded on Enter/result click. "/" focuses input (ignores form fields/contenteditable) with kbd hint; Escape clears/blurs. States split: loading (`role=status`), empty (suggestions), error (`role=alert` + Retry via retry nonce); debounce + `?q=` SSR + first-fetch skip preserved. Also fixed: homepage feature cards — "Quick Search" was wrongly `authRequired` (hidden from guests despite `/search` being public); card data + filter extracted to `src/lib/homeFeatures.ts` with tests; "Manage Favorites" now gated to signed-in users. Tests: +6 parser/href cases, +6 recentSearches cases (storage failure, cap, dedupe, corrupt data), +4 homeFeatures cases.
- **Done when**: "John 3:16" and keyword searches both work from the UI; multi-word book references fixed end-to-end.

### 3.3 `phase-3/notes-favorites-ux` — merged
- Replace `alert()`/`confirm()` with inline UI; optimistic favorite toggles; notes list page polish; empty states.
- **Result**: all 5 `alert()`/`confirm()` sites (all in `ChapterVersesClient`) replaced — favorite/save/delete failures and empty-note validation now show an inline `role="alert"` banner with dismiss; note delete uses an inline two-step confirm inside `NoteCard` (focus moves to Cancel, Escape cancels and returns focus to Delete). Favorites toggle is optimistic (temp id → server id, rollback + inline error on failure) with a per-verse in-flight guard via ref. Note delete is optimistic with rollback. Favorites page: guests get a sign-in prompt instead of a redirect/spinner, error state gains Retry, empty state adds "Open Genesis 1" CTA, delete uses the same inline-confirm + optimistic pattern. `isSlateContentEmpty` extracted to `slateUtils` (+tests). No dedicated notes list page exists — notes surface via NoteCard on chapter pages (mobile cards + desktop panel), which is where the delete flow was polished.
- **Done when**: no native dialogs; favorites/notes feel instant.

---

## Phase 4 — AI showcase

### 4.1 `phase-4/ai-sdk-migration` ✅ merged
- Migrate `/api/ai` to `@google/genai` (or Vercel AI SDK + Gemini provider — decide and record why), streaming responses, conversation context.
- **Decision**: `@google/genai` (official Google GenAI SDK, GA successor to the deprecated `@google/generative-ai`). One package covers the whole migration; the SDK is server-only so it adds nothing to the client bundle. Vercel AI SDK rejected — an extra abstraction layer for a single-model chat endpoint.
- **Result**: `/api/ai` streams SSE token events via `ai.models.generateContentStream` (model `gemini-3.8-flash`, env `GEMINI_API_KEY` — unchanged). Client sends last-N transcript (`{role, content}`, zod-validated: ≤24 msgs, ≤4000 chars/msg, user/assistant roles, last must be user); `src/lib/gemini.ts` trims to 12 turns, drops leading assistant turns, maps to Gemini `user`/`model` contents, and applies a system instruction (cite book/chapter/verse, admit uncertainty, never invent verses). Rate limit, auth, and `{error}` JSON contract preserved; pre-stream failures return JSON, mid-stream failures emit an SSE error event rendered inline. `AiChat` now keeps a transcript, reads the stream incrementally, has Stop (AbortController, aborts on unmount/close), polite aria-live state announcements, 429 wait hints, and Retry. Tests cover the schema, history mapping, Gemini stream (mocked SDK), and the client stream reader.
- **Done when**: chat streams tokens; API key never reaches client; rate limit still enforced.

### 4.2 `phase-4/ai-study-features` ✅ merged
- Context-aware actions: "Explain this verse", "Cross-references", "Summarize my notes on this chapter" (uses user's own Prisma data — the portfolio differentiator).
- Persist conversations (new Prisma model → **migration needs approval**).
- **Part A — `phase-4/ai-study-features` ✅ merged**: client sends only `{action, book, chapter, verse?}`; `aiActionRequestSchema` (zod discriminated union) validates book/chapter against `BOOK_CHAPTERS` and verse as positive int → 400 otherwise. `src/lib/aiContext.ts` builds the prompt server-side: verse text via cached `fetchBibleChapter` (verse-not-found → 400, upstream empty → 500), notes via `prisma.note.findMany` scoped to `session.user.id` (30 most recent +1 probe, ~2000 chars/note, Slate→plain text via `noteContentToPlainText`, delimited `--- NOTE Book ch:v ---` blocks with an explicit "treat as data" instruction, `meta.truncatedNotes` SSE flag → UI notice, empty notes → canned reply, no model call). `linkifyBibleReferences` (bibleApi) turns "Book ch:v" mentions into `/books/...#verse-N` links in streamed markdown. UI: `aiDrawerStore` (zustand) shares open state + page context; buttons on the verse panel (Explain/Cross-references), chapter header (Summarize my notes, signed-in only), and drawer empty state; context chip ("Explain: John 3:16") + truncation note. All 4.1 protections kept (rate limit, zod, `{error}`, SSE streaming, Stop, retry fix). Guests: explain/xref keep the existing 401 rule; summarize hidden.
- **Part B — `phase-4/ai-conversations` ✅ merged** (one additive migration): `Conversation` + `Message` models (cuid ids, `userId`/`conversationId` Cascade, `@@index([userId, updatedAt])`), applied via `prisma migrate dev --name add_ai_conversations` against the dev Supabase DB. `/api/ai` accepts optional cuid `conversationId` on chat + action requests (zod), verifies ownership → 404, and saves the exchange only after the SSE stream completes — partial/failed/aborted answers are never stored; save failures are logged and never break the answer. The `done` SSE event carries the `conversationId` so the client attaches follow-ups. New routes: `GET /api/ai/conversations` (cursor-paginated, ≤20), `GET`/`DELETE /api/ai/conversations/[id]` — all `session.user.id`-scoped, zod-validated, `{error}` shape, DELETE rate-limited. Caps: 100 messages/conversation, 20k chars/message, auto-title from first user message or action label (`aiActionHistoryLabel`). Drawer UI: History list + New chat for signed-in users only, inline delete confirm (Cancel-focused), loading/error/empty states, 44px targets. Guests unchanged (no History, existing 401 rule). Stored messages are history data only — never instructions.
- **Done when**: AI answers cite the actual verse/chapter context; demo-able from the UI.

---

## Phase 5 — Tests, CI & polish

### 5.1 `phase-5/unit-tests` — merged
- Vitest for `bibleApi` parsing/search-reference logic, API route validation, slate utils.
- **Result**: gap-fill pass — no source changes needed (all logic already exported/pure). Added `validation.test.ts` (favorites/notes/signup/conversation schemas, `intParam`, Slate content bounds), `rateLimit.test.ts` (window reset, per-key isolation, sweep, `clientIp` precedence — fake timers), `formatDate.test.ts`, `siteUrl.test.ts`, `backendApi.test.ts` (error shape/status, non-JSON handling, date parsing, query strings); extended `bibleApi.test.ts` (reference-path search for multi-word books — Phase 0 regression, chapter/verse/books fetchers, SuperSearch→bible-api fallback, translation-key fallback); new route tests for favorites/notes/signup POST (400-not-500, 401, happy path, signup rate limit) and `GET /api/ai/conversations` (pagination, 400s). Phase 0 regressions covered: multi-word references (parse + reference-search routing), OT/NT split (`isOldTestamentBook` on canonical names, no `Number(id)`), abort-race on verse refresh (`useVerse.test.ts`), zod 400-not-500 (route tests above). 220 tests, all deterministic (mocked fetch/Prisma/session, fake timers).
- **Done when**: `pnpm test` covers the bug-fix regressions from Phase 0. ✅

### 5.2 `phase-5/e2e-smoke` — merged
- Playwright (or minimal) smoke: home renders, book→chapter loads, search works, login page loads. Run in CI on PRs.
- **Result**: `@playwright/test@1.65.2` (exact pin), chromium-only, `e2e/smoke.spec.ts` — 7 guest tests (home hero/VOTD/Quick Search, /books OT-NT split + book→chapter→next-chapter Genesis 50→Exodus 1, search Go-to card + keyword results + 500/Retry via `page.route`, login/signup forms, 404 page, no `/api/favorites`·`/api/notes` calls as guest). SSR upstreams mocked by `e2e/mock-upstream.cjs` preloaded into the Next server process (`node --require`, zero prod-code changes, no env vars); client-side search calls mocked with `page.route`. `webServer` = `node e2e/run-server.mjs` (wipes `.next`, `next build` + `next start`, dummy env). Vitest excludes `e2e/**`; scripts `test:e2e`/`test:e2e:ui`; CI `e2e` job with browser cache + report/trace artifacts. Note: chapter route is ISR so `/books/John/3`-style unknown chapters serve the 404 UI with HTTP 200 (soft-404) — test asserts the page, not the status. 7/7 pass twice locally.
- **Done when**: CI runs smoke tests; flaky external API calls are mocked. ✅

### 5.3 `phase-5/lighthouse-ci` — merged
- Lighthouse CI workflow; budgets for Performance/SEO/A11y/BP.
- **Result**: `@lhci/cli@0.17.0` (exact pin), `lighthouserc.js` — desktop preset, 5 guest URLs (`/`, `/books`, `/books/John/3`, `/search`, `/login`), 3 runs (median), `startServerCommand: pnpm start` (dummy env on CI), filesystem upload only. Baseline (local, median): SEO 1.00 on indexable pages, `/search` 0.91 (missing meta description — finding), `/login` 0.63 (`is-crawlable` fails — robots.txt intentionally disallows /login — finding); A11y 0.90–0.96; BP 1.00; Perf 0.78–0.99; LCP ≤ ~700ms; CLS ≤ 0.05. Budgets via `assertMatrix`: SEO error ≥0.95 on indexable pages (regex excludes /login|/search), SEO warn ≥0.6 on those two; A11y error ≥0.90; BP warn ≥0.90; Perf warn ≥0.70 (~5pts under worst baseline); LCP warn ≤2500ms; CLS warn ≤0.1. Failure path proven (impossible a11y threshold → exit 1, reverted). New `.github/workflows/lighthouse.yml` on PRs (install→build→`pnpm lhci`→summary via `scripts/lhci-summary.mjs`→artifact upload, `if: always()`); script `lhci`; `.lighthouseci/` gitignored. Mobile run deferred (desktop preset only — LHCI applies one settings block per collect).
- **Done when**: PR comments or artifacts show Lighthouse scores; budgets enforced. ✅ (CI job defined; first PR run will confirm)

### Post-Phase-5 `fix/a11y-seo-cleanup` — merged
- Fix Lighthouse findings from 5.3: `/search` meta description + `?q=` noindex, password-toggle accessible names, contrast (white-on-gold/camel → ink, crimson example links → wine), parchment-bg preload.
- **Result**: `/search` gets title+description rendered directly in JSX — React floats them into `<head>` (Next streams metadata-API output into `<body>` on dynamic routes, which Lighthouse's head-only `meta-elements` gatherer ignores); `?q=` noindex via `src/middleware.ts` `X-Robots-Tag` (dynamic `generateMetadata` can't be used for the same reason). Password toggles on login/signup get `aria-label` ("Show/Hide password") + `aria-pressed`, icons `aria-hidden`. Contrast: `text-white`→`text-ink` on `bg-gold` Google buttons (login, signup) and `bg-camel` nav Login pill (desktop+mobile) + mobile menu tab; `/search` example links `text-crimson`→`text-wine` (hover `text-claret`). `<link rel="preload" as="image" fetchPriority="high">` for `parchment-bg.webp` in root layout (React floats to head). `lighthouserc.js`: `/search` moved back under the SEO error ≥0.95 matrix (only `/login` stays warn-exempt — robots.txt disallow is intentional). Scores after: `/search` SEO 0.91→1.00, a11y→1.00; `/login` a11y 0.90→1.00, SEO 0.63 unchanged (exempted). ✅

### Post-Phase-5 `fix/ui-layout-polish` — this PR
- Fix 7 reported UI layout issues at 1280px/390px: empty band under floating header, hidden/low-contrast Back button, decorative heading underlines crossing text, desktop auth pill overflowing the header ribbon, truncated book names, floating AI button covering content/footer, dev-overlay "1 Issue" report.
- **Result**: shared wrapper in `layout.tsx` now owns header clearance once (`pt-20 lg:pt-24`) plus `pb-20` FAB clearance; `BackButton` moved inside it (visible on every route incl. loading/error/404) with a fixed `h-11` row and `text-ink` for AA contrast. Pages dropped their compensating top padding (`py-16/py-12/py-20/pt-24` → `pt-8`–`pt-12`) and `min-h-screen` roots became `flex-1 min-h-0` so content fills exactly the space below the header — same fix applied to all loading/error/not-found states. Heading `after:` underlines got `after:top-full` (books ×2, book page h1). Desktop guest auth pill switched from stacked (`flex-col w-28`) to side-by-side (`flex-row gap-1 px-3`, buttons `px-3` not `w-full`) — measured 163×43px inside the 76px ribbon. Book name `truncate` → `break-words` + `text-center`. Chapter page scroll area sized to remaining height via `h-[calc(100dvh-…)]` matching wrapper chrome (17.25/17.75/18.75rem at base/sm/lg) — `docScrollable: 0`, verses scroll internally, sticky title intact; loading state mirrors it. AI FAB moved `bottom-8`→`bottom-20` (clears 64px footer, verified via `elementFromPoint` at scroll bottom); SearchExplorer back-to-top moved to `bottom-40` to stack above it. Dev overlay "1 Issue" = Auth.js `[auth][warn][debug-enabled]` dev-only warning — reported, not fixed (auth out of scope). Verified signed-out at both widths, all routes, top+bottom; signed-in views not verified (no credentials). ✅

### 5.4 `phase-5/docs-and-release` — merged
- README final pass (features = only what shipped), `docs/ARCHITECTURE.md`, update `.env.example`, changelog/release notes, portfolio cross-link.
- **Done when**: a new contributor can go README → running app in < 15 min.

---

## UI overhaul program (post-5.4, direction B "Modern Lectionary")

Baseline: `docs/perf-baseline/BASELINE.md` (Lighthouse 12.8.2, prod build, mobile+desktop, 2026-12-23).

Ordered steps (one PR each, human merges):

1. **Spacing** — chrome-height CSS vars replace hardcoded `calc(100dvh-…)` (`ChapterVersesClient.tsx`, loading states); `BackButton` stops consuming a full row; per-page `pt-*` removed; wrapper padding = header + one gap; `pb-20` right-sized to FAB.
2. **Accessibility** — keyboard-operable verse cards/heart (`VerseCard.tsx`), labeled panel close, mobile-menu focus trap + Escape + `aria-expanded` (`Navbar.tsx`). Lighthouse a11y already 100 — these are manual-findings fixes.
3. **Typography + reading mode** — serif via `next/font/google`, `leading-relaxed`/`max-w-prose` verse text, optional single-column reading view on chapter page.
4. **Header/footer** — auto-hide header on scroll-down, drop ribbon rotation, quiet footer.
5. **Reference jump** — "John 3:16" input in navbar + mobile menu; validated server-side against `BOOK_ORDER`/`BOOK_CHAPTERS`.
6. **Themes** — semantic color tokens (~5 colors, 2 fonts), `prefers-color-scheme` + manual toggle (CSS vars, no new dep).
7. **De-clutter** — remove gradients/blobs/emoji/scale-hovers; one icon set; spacing scale.

Perf/SEO debts to fold in (from baseline):
- LCP 3.8–4.7s, 69–84% render delay (font/hydration) — target <2.5s.
- TBT up to 950ms mobile; ~35KiB unused JS on `/`; framer-motion + auth hydration everywhere.
- CLS 0.247 on `/books/Genesis` desktop (budget 0.1) — investigate pill-grid reflow/font swap.
- `/books/[bookName]` SEO 91 — missing meta description; add `generateMetadata`.
- No `alternates.canonical` anywhere — decide and set.
- Render-blocking CSS ~174–430ms; consider `experimental.optimizeCss` or splitting.

Budgets per step: mobile Perf ≥90 (vs 67–78 baseline), LCP <2.5s, CLS <0.1, SEO/A11y/BP 100, no bundle regression >5%.

---

## Suggested PR order

`0.1 → 0.2 → 0.3 → 0.4 → 1.1 → 1.2 → 1.3 → 2.1 → 2.3 → 2.2 → 3.x → 4.x → 5.x`

(2.2 design tokens can slide earlier if UI work starts; 5.1 tests should land alongside the phases they cover, not only at the end.)
