# Operation Clear Over — Hydrogen Changelog

Comprehensive record of engineering modifications, architectural decisions, removed dependencies/components, and compatibility impacts across **Operation Clear Over** on `Clean Air Window / Clear Over`.

All pre-existing user/workspace modifications (around `HEAD b8702b0` plus Clear Over feature additions) were preserved without reset or forced pushes.

---

## 1. Phase One (P0) — Critical Functional & Responsive Fixes

### `apps/web/src/components/BallRailMarker/BallRailMarker.tsx` & `e2e/rail.spec.ts`
- **Root Cause**: `BallRailMarker` originally drew once while its `<canvas>` carried `hidden={!ready}`, before `setReady(true)` revealed the canvas and halted its `requestAnimationFrame` loop upon angular settlement; without redrawing after layout visibility or using `preserveDrawingBuffer`, browser compositors cleared the WebGL drawing buffer. Additionally, the old `rail.spec.ts` sampled pixels synchronously inside `drawElements()` prior to browser compositing.
- **Change**: Enabled `preserveDrawingBuffer: true` for retained buffer guarantees across compositor cycles, synced canvas sizing/redraw inside `useLayoutEffect` + nested `requestAnimationFrame` when `ready` flips true, wired `ResizeObserver`, `window` `resize`, and `visibilitychange` handlers to re-render when visible without running an idle continuous RAF loop, and ensured `dispose()` cancels pending RAFs, disconnects observers/listeners, and disposes `geometry`/`material`/`texture`/`renderer`.
- **Verification**: Updated `e2e/rail.spec.ts` to measure composited 2D-sampled red pixels (`> 20%` coverage) after two `requestAnimationFrame` ticks on initial paint, after keyboard interaction + damping settlement, across `768×1024`, `390×844`, `360×800`, `844×390`, and `1440×900` resizes, and graceful fallback to CSS `.seam-ball` on `webglcontextlost`.

### `apps/web/src/components/Planning/Planning.css`
- **Task 2.2 (Mobile Source Attribution)**: Removed `.data-credit { display: none; }` below `767px`. Styled `.data-credit` as a compact full-row `flex` wrap block (`<= 960px`, `12px` text below `767px`, `overflow-wrap: break-word`) keeping monitor station name, distance, and retrieval time legible without horizontal overflow.
- **Task 2.3 (Date-Select Clipping)**: Added `min-width: 0` on `.caw-data-buttons`, `label`, and grid containers alongside `width: 100%; max-width: 100%; font-size: max(1rem, 15px);` on `.setup-fields select`, eliminating label clipping (`2026-11-21 · Recorded`) across `360px`, `390px`, `768px`, `844×390`, and `1440px`.

---

## 2. Phase Two (P1) — UX, Lighting, Audio, Motion & Replay Improvements

### `apps/web/src/components/TimeOfDayLighting/{LightingContext.tsx,lightingStates.ts}` & `StadiumArtwork/{StadiumArtwork.tsx,StadiumArtwork.css}`
- **Task 3.1 (Lighting Interpolation)**: Wired `LightingProvider` (`startMinute` prop -> `useMemo`) and `setLightingByTime()` to `getLightingStateWithTransition(startMinute, 45)` instead of discrete `getLightingStateFromTime()`, providing smooth color, sky-gradient, shadow-intensity, and `hazeDirection` interpolation across transition windows while preserving exact `17:00 = afternoon` / `17:05 = floodlights` boundaries.
- **Task 3.2 (Stadium Lighting Styles)**: Added distinct atmospheric pseudo-element sky gradients and stands brightness/contrast/saturation treatments for `[data-light='morning']` and `[data-light='afternoon']`, driven by CSS custom properties (`--sky-top`, `--sky-bottom`, `--rim-color`, `--ambient-color`, `--shadow-intensity`, `--stands-brightness`), `contain: layout paint`, and reduced-motion rules (`transition: none` under `prefers-reduced-motion: reduce` / `:root[data-motion='reduced']`).

### `apps/web/src/components/HazeStage/HazeStage.tsx` & `AppShell.tsx`
- **Task 3.3 (`HazeStage` Resolution)**: Confirmed as `ACTIVE` rather than dead code; mounted `<HazeStage windFromDeg={weather[4]} />` in `AppShell.tsx` connected to `currentLighting.hazeDirection` (`mulberry32` deterministic particles, capped 16 mobile / 28 desktop, pointer-transparent `aria-hidden`, pauses automatically when scrolled offscreen via `IntersectionObserver`, during pointer interaction / `180ms` slider `input` ticks, and disabled when `intro`, `reduced`, or `data-low-fx` is active).

### `apps/web/src/components/Header/Header.tsx` & `OpeningSequence/OpeningSequence.tsx`
- **Task 3.4 (Persistent Header Sound Control)**: Shared `SoundControl` context (`soundEnabled`, `soundStatus`, `toggleSound`) between `OpeningSequence`, `Header`, and `FirstRunGuide` without duplicating `AudioController` instances. Added `<button data-slot="sound-toggle" aria-pressed={soundEnabled}>` in `Header` with accessible label, live `role="status"` announcement, and gesture-based `AudioContext` unlock handling. Also fixed a `React.StrictMode` double-effect race in `OpeningSequence.tsx` (`mounted` ref + `queueMicrotask` cleanup) so async sound opt-in cleanup does not silently cancel `enable()`.

### `apps/web/src/lib/motion.ts` & `FirstRunGuide.tsx`
- **Task 3.5 (Reduced-Motion Session Override — Req 9.5.6)**: Added session-scoped `sessionStorage` key `co_motion_override_v1` with `useSyncExternalStore` hooks (`useReducedMotion()`, `useOsReducedMotion()`, `setMotionOverride()`, `syncMotionAttribute()` syncing `document.documentElement.dataset.motion`). When OS `prefers-reduced-motion: reduce` is active, defaults to reduced motion and exposes an accessible `"Enable motion"` toggle (`aria-pressed`) in the Help modal (`FirstRunGuide.tsx`) plus matching `:root[data-motion='enabled']` / `[data-motion='reduced']` CSS overrides.

### `apps/web/src/components/RecordedRiseReplay/RecordedRiseReplay.tsx`
- **Task 3.6 (Replay Readout)**: Implemented responsive dual strategy via `data-floating` (`'--marker-frac'` CSS variable + vertical `.marker-guide` line): floating `.replay-readout` card tracks the seam marker above the plot on wide viewports when motion is enabled, cleanly reverting to an unobstructed static bar below the chart on mobile (`<= 767px`) and reduced-motion sessions.

---

## 3. Phase Three (P1) — Performance & Bundle Optimization

- **Pure Domain Constants Package Split (`packages/contracts/src/constants.ts`, `apps/web`, `packages/core`)**: Extracted dependency-free domain constants and TS types into `@cleanair/contracts/constants` (`exports["./constants"]`), removing `zod` from the browser bundle entirely. Reduced `App-*.js` from `224.34 kB / 71.34 kB gz` to **`135.87 kB / 46.31 kB gz`** (`128` modules vs `223` previously) and eliminated Zod v4's `new Function("")` CSP JIT probe in production.
- **Scrubbing Hot-Path Isolation (`AppShell.tsx`, `Planning.tsx`, `StartTimeControl.{tsx,css}`)**:
  - Wrapped memoized pure child components (`CompareWindows`, `ScheduleStudio`, `EnvironmentMap`, `EvidencePanel`, `UncertaintyBand`, `HowItsCalculated`, `Header`, `Footer`, `ModeToggle`, `FirstRunGuide`) in `React.memo`, passed explicit scalar props to `Weather` and `DataPicker` (removing store subscriptions), and skipped redundant `CaptainBrief` template updates (`generatedBy === 'template'`).
  - Added `useSettledBelowFold(plan, series)` in `AppShell.tsx`: coalesces continuous 5-minute rail scrubbing ticks (`160ms` trail debounce) while keeping preset jumps (`delta > 15`), structural edits, pointer release (`pointerup`), and focus switches (`focusout`) synchronous — preventing stale state aborts on immediate `"Save plan"` actions.
  - Switched rail thumb positioning (`StartTimeControl`) to compositor-only `transform: translateX(...)` (`will-change: transform`), removed duplicate inline stadium `backgroundImage`, and fixed transient contrast violations in `StartTimeControl.css` `.presets i` during pill transitions.
- **Deferred Three.js, Dynamic Model Check & Low-Bandwidth Guards (`BallRailMarker.tsx`, `scene.ts`, `DeliveryAnimation.tsx`, `Planning.tsx`, `state/store.tsx`)**:
  - Narrowed Three.js imports in `scene.ts` and switched `MeshStandardMaterial` to lighter `MeshPhongMaterial`.
  - Deferred Three.js scene import behind `requestIdleCallback(..., { timeout: 140 })` or immediate `pointerdown`/`focusin`.
  - Skipped heavy H.264 video & WebGL 3D scene initialization on `saveData`, `2g`/`slow-2g`, `< 0.7 Mbps` downlink, or `>= 300 ms` RTT, preserving the fast SVG/CSS seam marker and static poster.
  - Dynamically imported `@cleanair/forecast/src/model` (`165.99 kB / 48.40 kB gz`) inside `ModelCheck` only when rendering recorded days.
  - Debounced `sessionStorage.setItem` persistence (`150ms`) with synchronous flush on `pagehide`, `beforeunload`, and `visibilitychange`.

---

## 4. Phase Four (P2) — Code Hygiene & Dependency Cleanup

- **Removed Unused GSAP (Task 5.1)**: Confirmed zero imports of `gsap` across active source; uninstalled `gsap@^3.15.1` from `apps/web/package.json` via `npm uninstall gsap -w @cleanair/web`, updated `package-lock.json`, and removed the `'gsap'` manualChunk entry from `apps/web/vite.config.ts`.
- **Orphaned Component Audit (Task 5.2)**:
  - `ACTIVE`: `HazeStage/` (wired into `AppShell` and `LightingContext`).
  - `NEEDS REVIEW` (preserved): `apps/web/public/images/intro/poster-desktop.svg` (explicitly referenced as "The earlier local SVG remains untouched" in `docs/CLEAR_OVER_ASSETS.md`).
  - Confirmed `LEGACY` / `UNUSED` & Removed: `ClearingLoader/`, `KpiRow/`, `MarqueeTicker/`, `ExposureByActivity/`, `ExposureTimeline/`, `TrainingEditor/`, `BallRailMarker/Ball2DFallback.tsx`, `BallRailMarker/types.ts`, `RecordedRiseReplay/AnimatedMarker.tsx`, `RecordedRiseReplay/types.ts`, and `StadiumArtwork/types.ts`. All functional capabilities were already consolidated in `AppShell`, `StartTimeControl`, `RecordedRiseReplay`, `ScheduleStudio`, and `BallRailMarker`.

---

## 5. Phase Five (P2) — Test Coverage & Determinism

- **Task 6.1**: Fixed promise close handling in `AudioController.tsx` (`Promise.resolve(ctx.close()).catch(...)`) and async query settling in `App.test.tsx` (`await screen.findByTestId('model-total')`); confirmed 0 React `act()` warnings across all Vitest runs (without suppressing warnings).
- **Task 6.2 New Test Suites**:
  - `AudioController.test.ts` (4 tests): initialization, mute/unmute sync, autoplay rejection recovery, node cleanup.
  - `DeliveryAnimation.test.tsx` (4 tests): play lifecycle, skip cancellation, reduced-motion still poster, cleanup.
  - `SaveShare.test.tsx` (3 tests): pointer velocity tilt clamping, keyboard copy/focus selection, save success, offline/server error retry.
  - `ModeToggle.test.tsx` (2 tests): mode transitions, rapid clicks, reduced motion, `aria-checked`.
  - `CursorEffects.test.tsx` (2 tests): fine-pointer ring & magnetic button movement, reduced-motion/touch suppression, cleanup.
  - `BallRailMarker.test.tsx` (2 tests): async scene init, `useLayoutEffect` post-visibility draw, resize redraw, loop stop on settlement, WebGL context loss fallback & geometry/texture/renderer disposal.
  - `HeaderMotion.test.tsx` (2 tests): persistent header sound toggle synchronization & `"Enable motion"` session override.
  - `lightingStates.test.ts` (+1 transition boundary check -> 49 tests) and `AppShell.test.tsx` (+1 synchronous preset-to-ticket propagation check -> 3 tests).
  - `services/api/test/api.test.ts` (17 tests): added live-contract `fetchForecast()` + `refresh()` success/network-failure/invalid-unit preservation & recovery test.
- **E2E Reliability (`e2e/recovery.spec.ts`)**: Hardened wait points (`networkidle`, `model-total` & `[data-rail-ball="3d"]` settlement) and focused `#start-time-range` explicitly before `page.keyboard.press('ArrowRight')` so WebKit/Firefox do not scroll/lose focus.

---

## 6. Phase Six (P2) — Dependency Security Remediation

- **Task 7.1 (`zod` Runtime Advisory `GHSA-mrhx-c7xc-m3w5`)**: Upgraded `zod` from `3.25.76` to `^4.6.7` in `packages/contracts` and `services/api`, updated `services/api/src/validation.ts` (`z.string().date()` -> `z.iso.date()` for Zod 4), and removed `zod` from client browser chunks via `@cleanair/contracts/constants`. `npm audit --omit=dev --json` dropped from 1 high vulnerability to **`0` runtime vulnerabilities**.
- **Task 7.2 (Dev-Only Advisories)**: Audited 6 remaining dev-only advisories (`vite@5.4.21`, `vitest@2.1.9`, `esbuild`, `tinypool`, `vite-node`, `@vitest/mocker`). Deferred `npm audit fix --force` (which requires breaking semver-major upgrades to `vite@8.x` and `vitest@5.x`); mitigated locally via strict `127.0.0.1` server binding (`scripts/dev.mjs`, `apps/web/vite.config.ts`) and zero inclusion in runtime bundles/Lambdas.

---

## 7. Phase Eight & Ten — Documentation & Infrastructure Hardening

- **Spec & QA Reconciliation (Tasks 9.1–9.3)**: Corrected `22:00` validity contradictions (`22:00` = valid 120-minute start), synchronized modern component names (`CompareWindows`, `ScheduleStudio`, `SaveShare`) in `.kiro/specs/clear-over/design.md` and `tasks.md`, and reconciled completion checkboxes in `tasks.md`, `design.md`, and `docs/QA_CHECKLIST.md` strictly against verified evidence while preserving an explicit manual screen-reader/physical-device sign-off section. Added LightGBM & open legal redistribution details to `docs/LICENSES_AND_ATTRIBUTION.md`.
- **CDK Infrastructure Readiness (`infra/lib/cleanair-stack.ts`, `infra/test/stack.test.ts`, `scripts/deploy.mjs`, `docs/DEPLOYMENT.md`)**:
  - Switched CloudFront header from `Content-Security-Policy-Report-Only` to enforcing `Content-Security-Policy` (including `media-src 'self'`, `object-src 'none'`, `form-action 'self'`).
  - Added opt-in `-c protectData=true` CDK flag toggling DynamoDB/S3 `RemovalPolicy.RETAIN`, DynamoDB `PointInTimeRecoveryEnabled: true`, and S3 `autoDeleteObjects: false`.
  - Added regex validation for `-c alertEmail` (`/^[^\s@]+@[^\s@]+\.[^\s@]+$/`) and `-c bedrockModelId`.
  - Added unit tests in `infra/test/stack.test.ts` validating CSP header synthesis, `-c protectData=true` retention/PITR, budget alarm synthesis, and invalid `alertEmail` rejection. **No deployment (`npm run deploy`) was executed.**
