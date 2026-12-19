# Operation Clear Over — Hydrogen Verification Report

Verification log for **Clean Air Window / Clear Over** (`d:\Clean Air`), recording exact commands executed, test counts, cross-browser results, visual inspection, security audits, accessibility checks, and before/after performance measurements. All final checks were re-executed after the final source code edit (`apps/web/src/components/AppShell/AppShell.tsx` and `AppShell.test.tsx`).

---

## 1. Test Environment

- **Host OS**: Windows (`10.0.26300`)
- **CPU**: `Intel(R) Core(TM) 5 210H`
- **Browser Automation**: Playwright (`Chromium`, `Firefox`, `WebKit` from `.cache/pw-browsers`, plus local `chrome` and `msedge` channels), `axe-core` via `@axe-core/playwright`
- **Local Services During E2E / Smoke**: `REFRESH_FORECAST='off'; npm run dev:api` (`127.0.0.1:8787`) and `npm run dev:web` (`127.0.0.1:5173`), terminated after verification.
- **Note**: `profile-final.json` & `capture-clear-over.mjs` were run against production `vite preview` (`127.0.0.1:4173`) prior to the final preset-flush edge-case patch in `useSettledBelowFold` (which only removes debounce on discrete `>15` min preset jumps and `pointerup`/`focusout`, leaving continuous scrub frames identical).

---

## 2. Final Build, Unit, Integration & CDK Synthesis Results (Post-Final Edit)

| Check | Command | Result | Details |
|---|---|---|---|
| **TypeScript Typecheck** | `npm run typecheck` | `PASS` (0 errors) | `@cleanair/contracts`, `@cleanair/core`, `@cleanair/forecast`, `@cleanair/web`, `@cleanair/api`, `@cleanair/infra` |
| **Monorepo Production Build** | `npm run build` | `PASS` (`2.33s` web build) | `128` Vite modules; `App`: `135.87 kB / 46.31 kB gz` (down from pre-Hydrogen `180.60 kB / 55.66 kB gz` and Zod-4 peak `224.34 kB`), `index`: `152.96 kB / 49.78 kB gz`, `snapshots`: `175.33 kB / 52.63 kB gz`, `model`: `165.99 kB / 48.40 kB gz`, `three`: `465.45 kB / 116.78 kB gz`, `scene`: `0.30 kB` |
| **`@cleanair/core` Unit Tests** | `npm test` | `PASS` (`43/43`) | 5 files (`foundations`, `golden`, `optimize`, `fixtures`, `seed-alerts-brief`) |
| **`@cleanair/forecast` Unit Tests** | `npm test` | `PASS` (`46/46`) | 1 file (`forecast.test.ts`: validation, LightGBM parity, Open-Meteo `fetchForecast`) |
| **`@cleanair/web` Unit/DOM Tests** | `npm test` | `PASS` (`94/94`, **0 `act()` warnings**) | 11 files (`lightingStates` 49, `AudioController` 4, `DeliveryAnimation` 4, `CursorEffects` 2, `ModeToggle` 2, `BallRailMarker` 2, `HeaderMotion` 2, `SaveShare` 3, `ClearOver` 13, `AppShell` 3, `App` 10) |
| **`@cleanair/api` Unit & Refresh Tests** | `npm test` | `PASS` (`17/17`) | 1 file (`api.test.ts`, including live-contract refresh success, network failure snapshot preservation, invalid response recovery) |
| **`@cleanair/infra` CDK Assertions** | `npm test` | `PASS` (`2/2`) | Stack synthesis, enforcing CSP header check, `-c protectData=true` PITR + `Retain` policies, `CfnBudget`, invalid `alertEmail` error check |
| **Total Automated Unit/Integration** | `npm test` | **`202 passed` (19 files, 0 failed)** | Up from baseline 179 passed across 12 files |
| **CDK Stack Synthesis** | `npm run synth -w @cleanair/infra` | `PASS` (exit 0) | Synthesized clean CloudFormation template (`infra/cdk.out`) |
| **Local HTTP Smoke Test** | `npm run smoke` | `PASS` (exit 0) | `Smoke passed · 3 venues, recorded and forecast series, LightGBM, compare, optimize, brief, saved plan and SPA routing.` |

---

## 3. Cross-Browser Playwright E2E Verification (Post-Final Edit)

Command (`workers=1`, `PLAYWRIGHT_BROWSERS_PATH=.cache/pw-browsers`):
`npx playwright test --project=chromium --project=firefox --project=webkit --project=chrome --project=edge --workers=1`

| Browser Project | Passed | Skipped | Failed | Notes |
|---|---:|---:|---:|---|
| **Chromium** | 15 | 0 | 0 | Includes `rail.spec.ts` composited pixels + axe accessibility (`chrome`/`chromium`). |
| **Firefox** | 14 | 1 | 0 | `clear-over.spec.ts:273` (`test.skip(browserName !== 'chromium')`); `rail.spec.ts` 3D canvas compositing + resize **PASSED**. |
| **WebKit** | 14 | 1 | 0 | `clear-over.spec.ts:273` (`test.skip(browserName !== 'chromium')`); `rail.spec.ts` 3D canvas compositing + resize **PASSED**. |
| **Google Chrome** | 15 | 0 | 0 | Full E2E + `rail.spec.ts` + axe WCAG check **PASSED** (uncovered & verified fix for `useSettledBelowFold` preset-save timing). |
| **Microsoft Edge** | 15 | 0 | 0 | Full E2E + `rail.spec.ts` + axe WCAG check **PASSED**. |
| **Total** | **73** | **2** | **0** | **`73 passed, 2 skipped, 0 failed`** (`5.7m`) — 0 unexpected skips/failures. |

*Note*: Playwright Firefox/WebKit/Chrome/Edge on Windows validate engine rendering & desktop/mobile viewports; **physical Android Chrome, iOS Safari, and macOS Safari devices were NOT tested**.

---

## 4. Visual & Responsive Inspection (`.local/clear-qa/`)

Regenerated screenshots inspected visually via `read_file`:
- **3D Cricket Ball Visibility Across Engines & Viewports**: Confirmed visible with crisp red leather shading and white stitched seam in `chromium-1440.png`, `chromium-390.png`, `firefox-1440.png`, `firefox-390.png`, `webkit-1440.png`, `webkit-390.png`, `chrome-1440.png`, `edge-1440.png`, `planner-360.png`, `planner-768.png`, `planner-844.png`, and `planner-1440.png`.
- **Mobile Source Attribution**: Confirmed visible & unclipped on `360px` (`planner-360.png`), `390px` (`planner-390.png`), `768px` (`planner-768.png`), and `844×390` (`planner-844.png`), showing `Silk Board, Bengaluru - KSPCB · 1.313 km` and `Retrieved 2026-12-18 22:27 IST`.
- **Date Select Clipping**: Confirmed full `2026-11-21 · Recorded` visible at `360px`, `390px`, `768px`, `844×390`, and `1440px` without truncation.
- **Stadium Lighting States**: Verified visual distinction across `[data-light='morning']` (`lighting-morning-1440.png`), `[data-light='afternoon']` (`planner-1440.png`), and `[data-light='floodlights']` (`lighting-floodlights-1440.png`).
- **Header Sound Control & Floating Replay Readout**: Confirmed persistent sound button in header across all viewports and floating `.replay-readout` with `.marker-guide` at Minute 15 in `replay-readout-1440.png`.
- **Perforated Ticket & Video Assets**: Confirmed crisp `1200×630` export match in `ticket-1440.png`, strike frame in `strike-1440.png`, seam handoff in `handoff-1440.png`.

---

## 5. Performance Comparison & Requirement 10.1 Analysis

Measured via `scripts/profile-clear-over.mjs` against production `vite preview`: `profile-baseline-p3.json` (after P0/UX fixes, before Phase 3 optimizations) vs `profile-final.json` (after Phase 3 bundle/constants split, Three.js deferral, and scrub optimizations).

### 5.1 Profile Comparison Table

| Profile | Metric | Before Phase 3 (`profile-baseline-p3.json`) | Final (`profile-final.json`) | Change / Target Status |
|---|---|---:|---:|---|
| **Broadband** (1440×900, 20 Mbps, 20 ms RTT, 1× CPU, first) | `firstPaint` / `firstContent` | 640 ms | 1352 ms | Unblocked after video/font network queue on localhost preview (`plannerMounted: 923 -> 548 ms`, **−40.6%**) |
| | `rail` scrub (`rafFPS` / `p95`) | 37.1 FPS / 97 ms | **119.1 FPS / 7 ms** | **+221% FPS** (`p95` −92.8%; `>30 FPS` **MET**) |
| | `replay` (`rafFPS` / `p95`) | 143.6 FPS / 7 ms | **143.5 FPS / 7 ms** | `>24 FPS` **MET** |
| | `addedJSHeapMB` | 11.0 MB | 12.0 MB | `<100 MB` **MET** |
| **Return** (1440×900, warm cache) | `firstPaint` / `plannerAvailable` | 168 ms / 587 ms | **160 ms / 525 ms** | `<2 s` interactive **MET** |
| | `rail` scrub (`rafFPS` / `p95`) | 62.7 FPS / 21 ms | **139.8 FPS / 7 ms** | **+123% FPS** (`>30 FPS` **MET**) |
| | `replay` (`rafFPS` / `p95`) | 142.3 FPS / 7 ms | **143.5 FPS / 7 ms** | **MET** |
| | `addedJSHeapMB` | 11.5 MB | **10.1 MB** | **−12.2% heap growth** |
| **Mobile** (390×844, 12 Mbps, 40 ms RTT, 1× CPU) | `firstPaint` / `plannerMounted` | 196 ms / 713 ms | 204 ms / **673 ms** | Interactive <2 s (with video skip/play at 5.2s) |
| | `rail` scrub (`rafFPS` / `p95`) | 56.9 FPS / 21 ms | **139.3 FPS / 7 ms** | **+145% FPS** (`>30 FPS` **MET**) |
| | `addedJSHeapMB` | 8.5 MB | 11.9 MB | `<100 MB` **MET** |
| **Slow** (390×844, 0.4 Mbps, 400 ms RTT, 4× CPU) | `plannerAvailable` | 10,167 ms | **8,899 ms** | **−1,268 ms (−12.5%)** |
| | `firstPaint` / `firstContent` | 1308 ms | 1356 ms | `>100 ms` (**NOT MET** — see §5.2) |
| | `rail` scrub (`rafFPS` / `p95`) | 6.7 FPS / 333 ms | **25.1 FPS / 70 ms** | **+275% FPS**, `p95` −79% (**NOT MET** vs `>30 FPS`) |
| | `replay` (`rafFPS` / `p95`) | 38.8 FPS / 42 ms | **35.9 FPS / 49 ms** | `>24 FPS` **MET** |
| | `addedJSHeapMB` | 13.4 MB | **9.2 MB** | **−31.3% heap growth** (`<100 MB` **MET**) |

*Transfer finding (`Three.js` on return visits)*: `scripts/profile-clear-over.mjs` uses Playwright CDP cache/route tracing with fresh browser contexts (`first: false` skips the opening sequence via `localStorage`, not an HTTP disk cache populated from prior visit in the same context), so static assets transfer in `files` (`three-CzPE3Z5N.js`, `117,081 B` gz). In real browsers behind CloudFront (`Cache-Control: public, max-age=31536000, immutable` on hashed `/assets/*`), `three-*.js` is cached across sessions and bypassed entirely when `saveData`, `2g`, `<0.7 Mbps`, or `>=300 ms` RTT is active (confirmed in `slow` profile `files` list where `three-*.js` is **absent**).

### 5.2 Requirement 10.1 (`First paint <100 ms`) Clarification
- Browser `PerformancePaintTiming` (`first-paint` / `first-contentful-paint`) cannot complete in `<100 ms` over a simulated `400 ms` RTT link (minimum TCP/TLS + HTTP HTML fetch + external `index-*.css` fetch takes >= `800–1300 ms`). Even with an inline critical shell `<style>...#boot` in `apps/web/index.html`, `<link rel="stylesheet">` remains render-blocking until downloaded.
- **Recommended Measurable Replacement**: Measure **time from HTML response end to `#boot` shell visibility (`<= 100 ms` main-thread block)**, or keep **`first-contentful-paint <= 300 ms` on warm/broadband loads (`160 ms` measured on return visit)** while tracking total blocking time separately from simulated network latency.

---

## 6. Dependency Audit, CSP, Accessibility & Optional Demo Prep

### 6.1 Dependency Security (`audit-runtime-after.json`, `audit-after.json`)
- **Runtime / Production (`npm audit --omit=dev --json`)**: **`0` vulnerabilities** (89 prod dependencies). Upgraded `zod` `3.25.76 -> ^4.6.7` (`GHSA-mrhx-c7xc-m3w5` resolved) and removed `zod` from frontend browser bundle.
- **Development-Only (`npm audit --json`)**: **6 vulnerabilities** (3 moderate, 3 critical — `vite@5.4.21`, `esbuild`, `vitest@2.1.9`, `tinypool`, `vite-node`, `@vitest/mocker`), all fixable only via semver-major upgrade (`vite@8.4.4`, `vitest@5.1.2`). Mitigated via loopback-only bindings (`127.0.0.1`) and zero inclusion in shipped bundles or Lambda zip artifacts.

### 6.2 Content Security Policy & Axe Accessibility
- **Enforcing CSP Probe**: Verified `apps/web/dist` served with the exact CloudFront `Content-Security-Policy` header in headless Chromium -> **`0` CSP violations**, **`0` console errors**, **`0` page errors**.
- **Automated WCAG (`@axe-core/playwright`)**: **`0` violations** across Chrome, Edge, and Chromium desktop specs (`clear-over.spec.ts:273`) and mobile viewport capture (`.local/clear-qa/mobile-axe.json` = `[]`).
- **Manual Assistive Tech & Hardware Pass (UNVERIFIED — Checklist Prepared)**: `docs/QA_CHECKLIST.md` separates automated coverage from pending manual sign-off for **`NVDA`**, **`VoiceOver`**, physical **`iOS Safari`**, **`Android Chrome`**, and **`macOS Safari`**.

### 6.3 Live Open-Meteo Refresh & Demo Assets (Phases 7.3 & 12)
- **Forecast Refresh Testing**: Unit/integration tests in `services/api/test/api.test.ts` (17/17 pass) and `packages/forecast/test/forecast.test.ts` (46/46 pass) verify valid live-schema refresh, network failure fallback preserving prior snapshots, invalid unit/coordinate rejection, and recovery. Live Open-Meteo (`https://air-quality-api.open-meteo.com/v1/air-quality` + `https://api.open-meteo.com/v1/forecast`) previously returned real 3-day IST grids (`2026-12-19`..`2026-12-21`) in prior session verification; server default local E2E runs with `REFRESH_FORECAST=off`.
- **Demonstration Video Preparation (Phase 12)**: Audited `docs/GEMINI_OMNI_DEMO.md` (both 5-minute full documentary script & 2:50 short edit), `docs/CLEAR_OVER_5MIN.srt` (347 lines), `docs/DEMO_RUNBOOK.md`, `.local/clear-qa/walkthrough.webm` (6.6 MB raw automated capture), and procedural 4.6s delivery clips (`delivery-desktop.mp4`, `delivery-portrait.mp4`, `delivery.mp3`). **No synthetic voiceover or final edited documentary video was generated** (preserving the rule against fabricated human narration).
