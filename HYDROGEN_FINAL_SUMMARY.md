# HYDROGEN FINAL SUMMARY

PROJECT: CLEAN AIR WINDOW / CLEAR OVER

EXECUTION STATUS:
Completed:
- Step 1: Repository reconnaissance & preservation of pre-existing workspace changes
- Phase 1 (P0): Task 2.1 (3D cricket ball visibility/compositing/resize/lifecycle in `BallRailMarker.tsx` & `rail.spec.ts`), Task 2.2 (mobile `.data-credit` attribution visibility in `Planning.css`), Task 2.3 (narrow-viewport date `<select>` unclipping in `Planning.css`)
- Phase 2 (P1): Task 3.1 (transition-aware `getLightingStateWithTransition()` in `LightingContext.tsx`), Task 3.2 (morning/afternoon/Interpolated CSS lighting rules in `StadiumArtwork.css`), Task 3.3 (mounted lightweight `HazeStage` connected to `hazeDirection`), Task 3.4 (persistent shared `Header` sound toggle + StrictMode fix), Task 3.5 (session-scoped `"Enable motion"` override under `prefers-reduced-motion: reduce`), Task 3.6 (responsive floating `.replay-readout` with static mobile/reduced-motion fallback in `RecordedRiseReplay.tsx`)
- Phase 3 (P1): Task 4.1 (hardware/throttle baseline), Task 4.2 (deferred/pruned Three.js delivery + low-bandwidth bypass), Task 4.3 (compositor rail scrubbing & discrete preset settle flush), Task 4.4 (`@cleanair/contracts/constants` split removing Zod from browser bundle + lazy LightGBM), Task 4.5 (Req 10.1 First Paint discrepancy documented)
- Phase 4 (P2): Task 5.1 (removed unused `gsap@^3.15.1`), Task 5.2 (classified 11 orphan targets, preserved `HazeStage/` & `poster-desktop.svg`, deleted confirmed dead legacy stubs)
- Phase 5 (P2): Task 6.1 (resolved `act()` warnings), Task 6.2 (expanded unit/integration coverage to 202 passing tests across all 5 workspaces)
- Phase 6 (P2): Task 7.1 (`zod@^4.6.7` upgrade + zero runtime advisories), Task 7.2 (documented 6 semver-major dev-only advisories)
- Phase 7–10 & 12–13: Full local verification (`typecheck`, `build`, `test`, `smoke`, 5-browser Playwright E2E), doc/spec reconciliation (`tasks.md`, `design.md`, `QA_CHECKLIST.md`, `LICENSES_AND_ATTRIBUTION.md`), rebuilt `dist/` + `cdk.out/` + `.local/clear-qa/` captures, enforcing CSP & opt-in `-c protectData=true` CDK hardening, demo prep asset audit, and all final reports

Partially completed:
- Requirement 10.1 (`First paint <100 ms`): NOT MET over simulated RTT / blocking external CSS (`1352 ms` broadband first / `160 ms` return / `1356 ms` slow `firstPaint`) — documented root cause & measurable replacement target
- Slow-device rail scrubbing (`0.4 Mbps`, `400 ms RTT`, `4x CPU`): improved from `6.7 FPS (p95: 333 ms)` to `25.1 FPS (p95: 70 ms)`, still shy of `>30 FPS` under severe combined network + 4× CPU contention
- Accessibility & Browser Matrix physical pass: automated axe & Playwright engines passed (`Chromium`, `Firefox`, `WebKit`, `Chrome`, `Edge`), while manual screen-reader (`NVDA`, `VoiceOver`) & physical device (`iOS Safari`, `Android Chrome`, `macOS Safari`) testing remains pending in `docs/QA_CHECKLIST.md`

Blocked:
- Public hosting / dataset redistribution (Phase 11): Unresolved third-party legal rights covering OpenAQ historical CPCB/KSPCB records, LightGBM-derived weights/trees, Open-Meteo non-commercial limits, OSM ODbL 1.0 share-alike scope, and NASA FIRMS citations require human legal sign-off (`HYDROGEN_DEPLOYMENT_READINESS.md`)

Requires approval:
- Running `npm run deploy` with production context parameters (`-c alertEmail=...`, optional `-c bedrockModelId=...`, `-c protectData=true`) after legal clearance
- Optional semver-major upgrade of dev tooling (`vite@8.x`, `vitest@5.x`) to resolve the 6 remaining dev-only advisories

Descoped:
- Global 0.98 tap-click ripple (`tasks.md` 8.7) omitted in favor of existing `.magnetic` hover microinteraction, focus rings, and save `stamp` feedback; synthetic documentary voiceover intentionally not fabricated (Phase 12)

FUNCTIONAL REPAIRS:
- Fixed invisible Three.js cricket ball on the practice start rail by retaining the WebGL drawing buffer cleanly and triggering deterministic synchronous/animation-frame draws on initial visibility (`useLayoutEffect`), `ResizeObserver`, `window` resize, and `visibilitychange`, without polling RAF when idle (`BallRailMarker.tsx`, `rail.spec.ts`).
- Fixed a `React.StrictMode` async race in `OpeningSequence.tsx` affecting sound opt-in cleanup and a `useSettledBelowFold` debounce race in `AppShell.tsx` that could abort immediate `"Save plan"` actions right after discrete preset clicks.

RESPONSIVE IMPROVEMENTS:
- Restored `.data-credit` station attribution below `767px` using compact wrapping layout (`Planning.css`) and fixed date `<select>` text clipping down to `360px` (`2026-11-21 · Recorded` fully legible across `360px`, `390px`, `768px`, `844×390`, `1440px`).
- Resolved `.presets i` transient `color-contrast` violations across all viewports (`mobile-axe.json = []`) and implemented responsive desktop-floating vs mobile/reduced-transition `.replay-readout` placement.

ANIMATION IMPROVEMENTS:
- Activated continuous custom-time lighting interpolation (`getLightingStateWithTransition`) across sky gradient, rim light, stands filter, and `HazeStage` wind-driven atmospheric particles (`hazeDirection`), plus dedicated `[data-light='morning']` and `[data-light='afternoon']` stadium rules.
- Added shared persistent `"Sound"` toggle in `Header.tsx` and session-scoped `"Enable motion"` override (`co_motion_override_v1`) in `FirstRunGuide.tsx`.

PERFORMANCE:
Before (`profile-baseline-p3.json` after P0/P1/P2 fixes):
- `broadband` rail scrub: `37.1 FPS` (`p95: 97 ms`), `plannerMounted: 923 ms`, `App` chunk `180.60 kB / 55.66 kB gz` (`final-build.log`)
- `return` rail scrub: `62.7 FPS` (`p95: 21 ms`), `addedJSHeapMB: 11.5 MB`
- `mobile` rail scrub: `56.9 FPS` (`p95: 21 ms`)
- `slow` (0.4 Mbps, 400 ms RTT, 4× CPU): `rail 6.7 FPS` (`p95: 333 ms`), `plannerAvailable: 10,167 ms`, `addedJSHeapMB: 13.4 MB`

After (`profile-final.json` & final build):
- `App` chunk reduced to `135.87 kB / 46.31 kB gz` (`128` Vite modules, zero `zod` in browser bundle), `three` deferred + bypassed on low-bandwidth connections
- `broadband` rail scrub: `119.1 FPS` (`p95: 7 ms`), `plannerMounted: 548 ms` (−40.6%)
- `return` rail scrub: `139.8 FPS` (`p95: 7 ms`), `firstPaint: 160 ms`, `plannerAvailable: 525 ms`, `addedJSHeapMB: 10.1 MB`
- `mobile` rail scrub: `139.3 FPS` (`p95: 7 ms`), `addedJSHeapMB: 11.9 MB`
- `slow` rail scrub: `25.1 FPS` (`p95: 70 ms`), `plannerAvailable: 8,899 ms` (−12.5%), `replay: 35.9 FPS`, `addedJSHeapMB: 9.2 MB` (−31.3%)

Remaining limitations:
- `First paint <100 ms` is physically unachievable under external stylesheet fetch + 400 ms RTT; `slow` 4× CPU rail scrub (`25.1 FPS`) sits slightly below `>30 FPS` during initial resource decoding/fetches.

CODE HYGIENE:
- Uninstalled unused `gsap@^3.15.1` and removed its Vite manual chunk.
- Audited all 11 candidate files: retained `HazeStage/` (`ACTIVE`) and `poster-desktop.svg` (`NEEDS REVIEW`), and deleted confirmed unused legacy folders/stubs (`ClearingLoader/`, `KpiRow/`, `MarqueeTicker/`, `ExposureByActivity/`, `ExposureTimeline/`, `TrainingEditor/`, `BallRailMarker/Ball2DFallback.tsx`, `BallRailMarker/types.ts`, `RecordedRiseReplay/AnimatedMarker.tsx`, `RecordedRiseReplay/types.ts`, `StadiumArtwork/types.ts`).

TEST RESULTS:
- `npm run typecheck`: PASS (`0` errors across all 6 TypeScript projects)
- `npm run build`: PASS (`2.33s` Vite production bundle + TypeScript packages)
- `npm test`: `202 passed, 0 failed` (`@cleanair/core` 43, `@cleanair/forecast` 46, `@cleanair/web` 94 with 0 `act()` warnings, `@cleanair/api` 17, `@cleanair/infra` 2)
- `npm run synth -w @cleanair/infra`: PASS
- `npm run smoke`: PASS
- Cross-browser Playwright E2E (`chromium`, `firefox`, `webkit`, `chrome`, `edge`): `73 passed, 2 skipped (chromium-only probes on ff/wk), 0 failed`

SECURITY:
- Upgraded `zod@^4.6.7` (`GHSA-mrhx-c7xc-m3w5` remediated) and stripped `zod` from web chunks via `@cleanair/contracts/constants` -> `npm audit --omit=dev --json` reports `0` runtime vulnerabilities.
- Upgraded CloudFront CSP from `Content-Security-Policy-Report-Only` to enforcing `Content-Security-Policy` with `0` Chromium console/CSP violations.
- Left 6 semver-major dev-only advisories (`vite`, `vitest`, `tinypool`, `esbuild`, `vite-node`, `@vitest/mocker`) unforced, isolated to loopback `127.0.0.1` dev/test execution.

DOCUMENTATION:
- Reconciled `.kiro/specs/clear-over/{tasks.md,design.md}` (`22:00` validity, modern component names, verified statuses), `docs/QA_CHECKLIST.md` (separating automated verification from pending NVDA/VoiceOver/physical-device checks), `docs/DEPLOYMENT.md` (enforcing CSP, `-c protectData=true`, parameter validation), and `docs/LICENSES_AND_ATTRIBUTION.md` (explicit LightGBM & release-review items).
- Created deliverables: `HYDROGEN_PROGRESS.md`, `HYDROGEN_CHANGELOG.md`, `HYDROGEN_VERIFICATION_REPORT.md`, `HYDROGEN_DEPLOYMENT_READINESS.md`, and `HYDROGEN_FINAL_SUMMARY.md`.

DEPLOYMENT READINESS:
- CDK stack hardened with enforcing CSP, opt-in `-c protectData=true` (`RemovalPolicy.RETAIN`, DynamoDB PITR, S3 `autoDeleteObjects: false`), and synthesis-time regex validation for `alertEmail` & `bedrockModelId`. Zero live AWS deployment executed. Legal review of third-party datasets/model artifacts remains required prior to public hosting.

FINAL RECOMMENDATION:
Hold public release pending project-owner legal sign-off on OpenAQ CPCB/KSPCB historical records, LightGBM-derived trees, Open-Meteo non-commercial limits, and completion of the manual NVDA/VoiceOver/physical-mobile QA checklist; technically verified and ready for private staging deployment via `-c protectData=true` once approved.
