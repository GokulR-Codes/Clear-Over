# Implementation Plan: Clear Over

## Overview

This implementation plan breaks down the Clear Over feature into 13 major task groups covering foundation setup, opening sequence, time controls, comparison windows, recorded rise replay, training lineup, export functionality, microinteractions, responsive design, accessibility, performance optimization, error handling, testing, and documentation.

The plan follows a phased approach aligned with the design document's implementation phases, allowing for iterative development and testing. Each task includes requirements traceability to ensure all acceptance criteria are met.

**Estimated timeline**: 15 days (see Phase breakdown in design.md)
**Key milestones**: Foundation (Day 2), Opening Sequence (Day 5), Hero & Controls (Day 8), Recorded Rise & Training (Day 11), Export & Polish (Day 14), QA & Handoff (Day 15)

## Tasks

- [x] 1. Foundation & Setup
  - [x] 1.1 Create component directory structure
    - [x] 1.1.1 Create `OpeningSequence/` directory with DeliveryAnimation, AudioController, IntroStateMachine
    - [x] 1.1.2 Create `TimeOfDayLighting/` directory for lighting context provider
    - [x] 1.1.3 Create `StadiumArtwork/` directory for hero section background
    - [x] 1.1.4 Create `BallRailMarker/` directory for 3D time control marker
    - [x] 1.1.5 Create `RecordedRiseReplay/` directory for enhanced timeline
  - [x] 1.2 Install and configure dependencies
    - [x] 1.2.1 Install Three.js (`three@^0.170.0`) in `apps/web`
    - [-] 1.2.2 Originally evaluated GSAP; unused `gsap@^3.15.1` removed in favor of pure CSS/WAAPI/rAF
    - [x] 1.2.3 Verify existing dependencies (React 18, DnD Kit, Fontsource) are compatible
    - [x] 1.2.4 Update `vite.config.ts` to add dynamic import split points for `three`, `model`, and `snapshots`
  - [x] 1.3 Create static poster fallback
    - [x] 1.3.1 Design composed still image: batter follow-through at contact, ball mid-flight, "SIX" visible, stadium under lights
    - [x] 1.3.2 Export as optimized WebP (`poster-desktop.webp` 158 kB, `poster-portrait.webp` 98 kB) with JPEG fallback (`176 kB` / `130 kB`)
    - [x] 1.3.3 Create portrait crop for mobile (1080×1920)
    - [x] 1.3.4 Place images in `/public/images/intro/` directory
  - [x] 1.4 Set up lighting system context
    - [x] 1.4.1 Create `LightingContext.tsx` with provider and useLighting hook
    - [x] 1.4.2 Define lighting states (dawn, morning, afternoon, floodlights) with colors, gradients, shadow intensity
    - [x] 1.4.3 Create `deriveLight(startMinute)` and `getLightingStateWithTransition()` mapping time to interpolated lighting states
    - [x] 1.4.4 Add lighting provider to `AppShell.tsx` wrapping planner content

_Requirements: 1.7 (reduced motion poster), 2.3-2.6 (lighting states), 10.5 (poster size)_

- [x] 2. Opening Sequence Implementation
  - [x] 2.1 Build intro state machine
    - [x] 2.1.1 Create `IntroStateMachine.tsx` with phase states (`checking`, `preparing`, `playing`, `skipped`, `completed`, `ready`)
    - [x] 2.1.2 Implement `eligible()` checking reduced motion, shared link pattern `/p/:id`, session storage `co_intro_seen_v1`
    - [x] 2.1.3 Add localStorage check with versioned key `co_intro_seen_v1`
    - [x] 2.1.4 Implement watchdog timer, fallback to poster if no playable frame
    - [x] 2.1.5 Add skip handling for button click, Escape key, and timeout
    - [x] 2.1.6 Write completion flag to sessionStorage and localStorage on finish/skip
  - [x] 2.2 Create video-based delivery animation
    - [-] 2.2.1–2.2.5 Procedural SVG/Canvas renderer (`scripts/cricket-scene.mjs` + `scripts/render-cricket.mjs`) generated H.264 desktop (`1920×1080`, 1.5 MB) and portrait (`1080×1920`, 1.46 MB) 24 fps MP4s instead of Blender/GLB
    - [x] 2.2.6 Create `DeliveryAnimation.tsx` component with video element, autoplay muted, poster attribute
    - [x] 2.2.7 Implement handoff animation (ball seam → crease lines → time rail)
    - [x] 2.2.8 Measure `StartTimeControl` rail position after layout, position final ball marker
    - [x] 2.2.9 If rail offscreen, use start-time readout as handoff destination
  - [x] 2.3 Build audio system
    - [x] 2.3.1 Source or create audio assets: synthesized crowd bed, boot thuds, bat crack, flight pass, cheer, detent click
    - [x] 2.3.2 Export as MP3 (`delivery.mp3`, 74.5 kB <200 kB), place in `/public/audio/`
    - [x] 2.3.3 Create `AudioController.tsx` with cue timing matching delivery timeline
    - [x] 2.3.4 Implement audio context unlock from `"Enable sound"` button gesture and persistent Header `"Sound"` toggle
    - [x] 2.3.5 Synchronize audio cues to video currentTime or realtime clock
    - [x] 2.3.6 Handle skip/mute: fade tail, cancel queued sounds, cleanup nodes
    - [x] 2.3.7 Add `"Replay intro with sound"` to Help modal (`FirstRunGuide.tsx`) after entry
    - [x] 2.3.8 Persist mute preference in sessionStorage
  - [x] 2.4 Integrate intro into AppShell
    - [x] 2.4.1 Check intro eligibility on mount (`OpeningSequence.tsx` wrapping lazy `App`)
    - [x] 2.4.2 Render `OpeningSequence` overlay when eligible, planner when ready
    - [x] 2.4.3 Keep background controls inert (`inert` attribute) while intro plays
    - [x] 2.4.4 Restore focus to planner after intro completes/skips
    - [x] 2.4.5 Ensure FirstRunGuide doesn't cover intro or appear as second gate

_Requirements: 1.1-1.10 (all opening sequence criteria), 11.1-11.3 (video/audio fallbacks)_

- [x] 3. Time Control & Lighting Integration
  - [x] 3.1 Build 3D ball rail marker
    - [x] 3.1.1 Create `BallRailMarker.tsx` with Three.js canvas positioned over time rail input (`#start-time-range`)
    - [x] 3.1.2 Model procedural stitched cricket ball (`SphereGeometry(0.96, 20, 13)`, ~480 triangles ≤ 512) with canvas leather/seam texture
    - [x] 3.1.3 Add rim light matching current lighting state color
    - [x] 3.1.4 Implement rotation on startMinute change (~1 rotation per 30 minutes)
    - [x] 3.1.5 Add ease-to-rest damping via `requestAnimationFrame` exponential easing (no GSAP)
    - [x] 3.1.6 Add contact shadow / compositor redraw sync on visibility, resize, and settlement (`preserveDrawingBuffer: true` + `useLayoutEffect`/`ResizeObserver`)
    - [x] 3.1.7 Implement 2D CSS `.seam-ball` fallback if WebGL unavailable or lost
    - [x] 3.1.8 Dispose geometries, materials, textures, and listeners on unmount
    - [x] 3.1.9 Render on demand when marker at rest (`frame` stops until next target change or resize)
  - [x] 3.2 Apply lighting to hero section
    - [x] 3.2.1 Subscribe to lighting context in hero components (`AppShell`, `StadiumArtwork`, `BallRailMarker`, `HazeStage`)
    - [x] 3.2.2 Apply `skyGradient` / `--sky-top` / `--sky-bottom` to stadium background
    - [x] 3.2.3 Update stadium artwork layers with `--rim-color` drop-shadow and `--stands-brightness`
    - [x] 3.2.4 Pass interpolated `hazeDirection` (and optional `windFromDeg`) to `HazeStage` for subtle atmospheric specks
    - [x] 3.2.5 Apply rim light color to 3D ball marker
    - [x] 3.2.6 Interpolate between adjacent lighting states for custom times via `getLightingStateWithTransition(startMinute, 45)`
  - [x] 3.3 Enhance StartTimeControl with presets
    - [x] 3.3.1 Restructure to show ball marker, compositor-driven `translateX` rail, and four preset buttons (06:00, 10:00, 14:00, 18:00)
    - [x] 3.3.2 Implement preset click to set startMinute to that value
    - [x] 3.3.3 Add shared pill indicator (`.presets i`) that slides to selected preset
    - [x] 3.3.4 Fade out pill when custom time selected
    - [x] 3.3.5 Disable presets that would extend past midnight for current duration (while allowing `22:00` for 120-min sessions)
    - [x] 3.3.6 Implement keyboard support (Arrow keys, Home, End) with `aria-valuetext` announcements
    - [x] 3.3.7 Verify responsive layout and contrast across desktop, tablet, and mobile viewports
  - [x] 3.4 Build stadium artwork component
    - [x] 3.4.1 Render layered stadium: CSS sky/stands lighting states (`dawn`, `morning`, `afternoon`, `floodlights`) + WebP stands and batter foreground
    - [x] 3.4.2 Serve optimized `ground.webp` and `player.webp` with alpha
    - [x] 3.4.3 Apply mobile portrait crop preserving upper body, bat, partial stadium
    - [x] 3.4.4 Implement subtle pointer parallax (`--drift`) on desktop fine-pointer when motion enabled
    - [x] 3.4.5 Disable parallax on touch, reduced motion, and when hero leaves viewport
    - [x] 3.4.6 Apply lighting tints (`data-light` rules + interpolated CSS variables) to artwork layers

_Requirements: 2.1-2.10 (time control interaction, lighting states, presets), 7.6-7.8 (pill glide), 8.1-8.4 (responsive hero)_

- [x] 4. Comparison Windows Redesign
  - [x] 4.1 Restructure CompareWindows as scorecard
    - [x] 4.1.1 Change layout to broadcast 2×2 scorecard grid (`CompareWindows.tsx`)
    - [x] 4.1.2 Each window: preset label, start time, mass in µg, percentage delta from selected
    - [x] 4.1.3 Implement `"SELECTED"` badge with lime accent border when user's time matches preset
    - [x] 4.1.4 Implement `"★ LOWEST"` badge when preset has lowest mass among available presets
    - [x] 4.1.5 Show combined badges when both conditions true
    - [x] 4.1.6 For custom times, hide SELECTED badge on all presets
    - [x] 4.1.7 Disable and reduce opacity for unavailable presets (past midnight end)
    - [x] 4.1.8 Update styling: readable scorecard aesthetic, cricket-themed borders
    - [x] 4.1.9 Verify layout stability when values update
  - [-] 4.2 Legacy `KpiRow/` consolidated directly into `StartTimeControl` hero metrics (`KpiRow/` legacy stubs removed; 64–100 px desktop / mobile typography, Barlow Condensed 800, units with values, and source caveat preserved)

_Requirements: 3.1-3.8 (comparison windows), 8.5 (mobile 2×2 grid)_

- [x] 5. Recorded Rise Replay
  - [-] 5.1 Legacy `ExposureTimeline/` consolidated directly into `RecordedRiseReplay.tsx` (`ExposureTimeline/` removed; dual Quick dashed + Hourly solid SVG curves, scaled axes, µg/m³ readout & µg mass axis preserved)
  - [x] 5.2 Implement replay animation
    - [x] 5.2.1 Add `"Replay a recorded rise"` button loading St. John's Nov 8 2026 18:00 example
    - [x] 5.2.2 On replay start, animate both curves from origin over 8s
    - [x] 5.2.3 Render `.seam-ball` marker traveling along Hourly curve
    - [x] 5.2.4 Show floating `.replay-readout` card + `.marker-guide` following marker on wide desktop screens, falling back cleanly to static readout below the chart on `<=767px` mobile and reduced motion
    - [x] 5.2.5 Implement pause/play button freezing marker at current minute
    - [x] 5.2.6 Add scrub slider to jump to specific minute
    - [x] 5.2.7 Keyboard support: Space=pause/play, Arrow=step minute
    - [x] 5.2.8 On completion, persist both curves with final values (589.3 vs 260.0 µg) and delta label (+329.3 µg)
  - [x] 5.3 Update captain's brief for recorded rise (`Planning.tsx` `CaptainBrief` + `commentary()`)
    - [x] 5.3.1–5.3.5 Detect rise/fall/within-10% cases and state exact values without inventing causal attribution
  - [x] 5.4 Add accessible data table (`<details>View replay data</details>`)
    - [x] 5.4.1–5.4.4 Render table with Minute, IST, Drill, PM2.5 (µg/m³), Quick (µg), Hourly (µg), caption, `scope="col"`/`scope="row"`, keyboard scroll container

_Requirements: 4.1-4.12 (recorded rise replay all criteria), 9.7-9.8 (accessible data table)_

- [x] 6. Training Lineup & Optimization
  - [x] 6.1 Merge lineup and activity exposure into `ScheduleStudio.tsx` (`TrainingEditor/` & `ExposureByActivity/` removed)
    - [x] 6.1.1–6.1.11 DnD Kit drag handles (`≡`), dashed lime drop indicator, swap transitions, `Move earlier`/`Move later`, `Alt+ArrowUp`/`Alt+ArrowDown`, `"Keep warm-up first"` lock, 5-min duration steppers, lifted chip shadow, mobile 44 px targets
  - [x] 6.2 Integrate ScheduleStudio optimizer
    - [x] 6.2.1–6.2.9 `"Find better order"`, optional `"Include other start times"`, before/after comparison, `"Apply new order"`, `"Undo"`, no-improvement message, warm-up lock constraint, preserved drill minutes

_Requirements: 5.1-5.13 (training lineup all criteria), 8.6 (mobile single column), 8.7 (touch targets)_

- [x] 7. Perforated Ticket Export (`SaveShare`)
  - [x] 7.1 Redesign `SaveShare.tsx` with perforated ticket layout
    - [x] 7.1.1–7.1.8 Double crease borders, perforated divider, Barlow Condensed 800 hero mass, metadata, monitor attribution (`Silk Board` distance/type), caveat text, plan reference code
  - [x] 7.2 Implement velocity tilt interaction
    - [x] 7.2.1–7.2.6 Pointer velocity tilt capped at ≤4°, neutral reset on leave/blur/visibility change, disabled on touch & reduced motion, tested in `SaveShare.test.tsx`
  - [x] 7.3 Implement save and share flow
    - [x] 7.3.1–7.3.6 `api.savePlan()`, `"Save plan"` → `"Saving…"` → `"Copy link"` / retry & error recovery preserving local plan
  - [x] 7.4 Implement PNG export (`shareCard.ts`)
    - [x] 7.4.1–7.4.6 1200×630 canvas export waiting on `document.fonts.ready`, system-font fallback offline, zero external URLs, verified in `clear-over.spec.ts`

_Requirements: 6.1-6.12 (perforated ticket all criteria), 7.14 (button to progress)_

- [ ] 8. Microinteractions & Polish
  - [x] 8.1 Implement mode toggle transition (`ModeToggle`)
    - [x] 8.1.1 Spring thumb slide (`220ms`) with checked checkmark indicator, `aria-checked`, keyboard toggle, instant state with reduced motion (verified in `ModeToggle.test.tsx`)
  - [x] 8.2 Implement magnetic buttons
    - [x] 8.2.1–8.2.4 Applied to optimizer & download buttons via `CursorEffects`, fine-pointer only, focus/reduced-motion disabled (`CursorEffects.test.tsx`)
  - [x] 8.3 Implement seam ring cursor (`CursorEffects`)
    - [x] 8.3.1–8.3.6 Fixed pointer-transparent seam cursor disabled over inputs/charts/touch/reduced motion (`CursorEffects.test.tsx`)
  - [x] 8.4 Implement hold to confirm (`HoldButton`)
    - [x] 8.4.1–8.4.5 700 ms hold duration, cancel on release/leave/blur/Escape, Confirm/Cancel alternative buttons, header one-click Reset plan
  - [x] 8.5 Implement skeleton handoff for loading
    - [x] 8.5.1–8.5.5 `.shared-load` skeleton (`aria-busy="true"`) with low-contrast sweep animation (`recovery.spec.ts`)
  - [x] 8.6 Add single crease wipe reveals for evidence headings (`#evidence .revealed:after`)
  - [-] 8.7 Global 0.98 tap-click ripple omitted in favor of `.magnetic`, explicit focus states, and ticket `stamp` animation (`SaveShare.css`)

_Requirements: 7.1-7.12 (microinteractions all criteria)_

- [ ] 9. Responsive & Accessibility
  - [x] 9.1 Implement responsive breakpoints (`1440px`, `768px`, `390px`, `360px`, `844×390` landscape, mobile `.data-credit` attribution & unclipped date select)
  - [x] 9.2 Implement sticky summary (`Header.tsx` compact scrolled header with `"Jump to setup"`, sound toggle, Help, Reset)
  - [x] 9.3 Implement keyboard navigation across intro, rail presets/slider, drill reorder, replay, and 2px lime focus ring
  - [ ] 9.4 Screen reader support
    - [x] 9.4.1–9.4.6 `aria-label`, `role="slider"`, `aria-valuetext`, `role="status"` live regions, and accessible replay table implemented and DOM-tested
    - [ ] Manual assistive-technology pass on physical NVDA / VoiceOver remains pending
  - [x] 9.5 Implement reduced motion support
    - [x] 9.5.1–9.5.6 OS `prefers-reduced-motion: reduce` default plus session-scoped `"Enable motion"` override (`FirstRunGuide.tsx` + `lib/motion.ts` + `HeaderMotion.test.tsx`)
  - [x] 9.6 Verify color contrast (`axe-core` 0 violations across desktop Chromium/Chrome/Edge and mobile `mobile-axe.json`)

_Requirements: 8.1-8.10 (responsive), 9.1-9.12 (accessibility all criteria)_

- [ ] 10. Performance Optimization
  - [x] 10.1 Implement code splitting
    - [x] 10.1.1 Main planner (`App.tsx`) dynamic-imported behind lean `main.tsx` + `OpeningSequence` shell
    - [x] 10.1.2 `BallRailMarker/scene` & Three.js lazy-loaded via `requestIdleCallback`/`pointerdown`/`focusin`
    - [x] 10.1.3 Forecast snapshots (`snapshots.ts`), historical LightGBM (`model.ts`), and media split cleanly (`@cleanair/contracts/constants` removes Zod from web bundle)
  - [x] 10.2 Optimize assets (H.264 desktop 1.50 MB & portrait 1.46 MB MP4, 74.5 kB MP3, WebP+JPEG posters/layers, Fontsource Latin subsets)
  - [x] 10.3 Implement 3D performance optimizations (~480-triangle sphere, `MeshPhongMaterial`, geometry/material/texture disposal, on-demand rAF, >100 ms slow-frame downgrade)
  - [x] 10.4 Implement animation performance optimizations (compositor `translateX` rail ball, GSAP removed, below-fold scrub debounce, `contain: layout paint`, paused `HazeStage` during input)
  - [x] 10.5 Implement memory management (`addedJSHeapMB` ~9.2–12.0 MB across profiles in `profile-final.json` << 100 MB target)

_Requirements: 10.1-10.12 (performance all criteria)_

- [x] 11. Error Handling & Fallbacks
  - [x] 11.1–11.5 Intro poster/video/audio fallbacks, WebGL `.seam-ball` fallback, offline bundled snapshots, 404 recovery, offline PNG export, `AppErrorBoundary`

_Requirements: 11.1-11.10 (error handling all criteria)_

- [ ] 12. Testing & Validation
  - [x] 12.1 Unit test suites passing across all 5 workspaces (`@cleanair/core` 43, `@cleanair/forecast` 46, `@cleanair/web` 93, `@cleanair/api` 17, `@cleanair/infra` 2 = 201 tests total)
  - [x] 12.2 Playwright E2E coverage across Chromium, Firefox, WebKit, Chrome, and Edge (`clear-over.spec.ts`, `rail.spec.ts`, `recovery.spec.ts`; valid `22:00` 120-min start verified)
  - [ ] 12.3 Run performance tests (`profile-final.json`)
    - [ ] 12.3.1 First frame <100 ms (`NOT MET`: measured `1352 ms` broadband first / `160 ms` return / `1356 ms` slow `firstPaint` due to blocking stylesheet & network RTT; see Performance Analysis)
    - [x] 12.3.2 Interactive <2 s on broadband (`plannerMounted: 548 ms`, `plannerAvailable: 525 ms` return)
    - [x] 12.3.3–12.3.5 Bundle & asset sizes recorded (`App`: `135.15 kB` / `46.09 kB` gz; `three`: `465.45 kB` / `116.78 kB` gz; posters `<200 kB`)
    - [ ] 12.3.6 Scrubbing >30 fps across all presets (`119.1–139.8 FPS` broadband/return/mobile; `slow` 0.4 Mbps + 4× CPU improved from `6.7 FPS` to `25.1 FPS` (`p95: 70 ms`), shy of >30 FPS)
    - [x] 12.3.7 Replay >24 fps across all presets (`35.9 FPS` slow, `142.4–143.5 FPS` mobile/desktop)
    - [x] 12.3.8 Memory increase <100 MB mobile (`9.2–12.0 MB`)
  - [ ] 12.4 Browser matrix tests
    - [ ] 12.4.1 Chrome Desktop verified; physical Android Chrome pending
    - [ ] 12.4.2 Playwright WebKit verified on Windows; physical macOS/iOS Safari pending
    - [x] 12.4.3 Firefox Desktop verified
    - [x] 12.4.4 Edge Desktop verified
    - [x] 12.4.5 Fallbacks verified
  - [x] 12.5 Workspace suites passing (`typecheck`, `build`, `test`, `smoke`, `infra synth`)

_Requirements: All acceptance criteria validation_

- [ ] 13. Documentation & Assets
  - [x] 13.1 Asset manifest (`docs/CLEAR_OVER_ASSETS.md`)
  - [x] 13.2 Project documentation (`README.md`, `apps/web/README.md`, `FirstRunGuide.tsx` help/motion toggle, `docs/QA_CHECKLIST.md`)
  - [x] 13.3 Attribution documentation updated with caveats; open legal redistribution questions flagged for owner approval before public launch (`docs/LICENSES_AND_ATTRIBUTION.md`)
  - [x] 13.4 Capture deliverables regenerated under `.local/clear-qa/` (`profile-final.json`, `mobile-axe.json`, viewports & browser captures, `walkthrough.webm`) alongside `HYDROGEN_*.md` reports

## Task Dependency Graph

```json
{
  "waves": [
    {
      "id": 0,
      "tasks": ["1.1.1", "1.1.2", "1.1.3", "1.1.4", "1.1.5", "1.2.1", "1.2.2", "1.2.3", "1.2.4"]
    },
    {
      "id": 1,
      "tasks": ["1.3.1", "1.3.2", "1.3.3", "1.3.4", "1.4.1", "1.4.2", "1.4.3", "1.4.4"]
    },
    {
      "id": 2,
      "tasks": ["2.1.1", "2.1.2", "2.1.3", "2.1.4", "2.1.5", "2.1.6"]
    },
    {
      "id": 3,
      "tasks": ["2.2.1", "2.2.2", "2.2.3", "2.2.4", "2.2.5", "2.2.6", "2.2.7", "2.2.8", "2.2.9", "2.3.1", "2.3.2", "2.3.3", "2.3.4", "2.3.5", "2.3.6", "2.3.7", "2.3.8", "3.1.1", "3.1.2", "3.1.3", "3.1.4", "3.1.5", "3.1.6", "3.1.7", "3.1.8", "3.1.9", "3.4.1", "3.4.2", "3.4.3", "3.4.4", "3.4.5", "3.4.6"]
    },
    {
      "id": 4,
      "tasks": ["2.4.1", "2.4.2", "2.4.3", "2.4.4", "2.4.5", "3.2.1", "3.2.2", "3.2.3", "3.2.4", "3.2.5", "3.2.6", "3.3.1", "3.3.2", "3.3.3", "3.3.4", "3.3.5", "3.3.6", "3.3.7"]
    },
    {
      "id": 5,
      "tasks": ["4.1.1", "4.1.2", "4.1.3", "4.1.4", "4.1.5", "4.1.6", "4.1.7", "4.1.8", "4.1.9", "4.2.1", "4.2.2", "4.2.3", "4.2.4", "4.2.5"]
    },
    {
      "id": 6,
      "tasks": ["5.1.1", "5.1.2", "5.1.3", "5.1.4", "5.2.1", "5.2.2", "5.2.3", "5.2.4", "5.2.5", "5.2.6", "5.2.7", "5.2.8", "5.3.1", "5.3.2", "5.3.3", "5.3.4", "5.3.5", "5.4.1", "5.4.2", "5.4.3", "5.4.4"]
    },
    {
      "id": 7,
      "tasks": ["6.1.1", "6.1.2", "6.1.3", "6.1.4", "6.1.5", "6.1.6", "6.1.7", "6.1.8", "6.1.9", "6.1.10", "6.1.11", "6.2.1", "6.2.2", "6.2.3", "6.2.4", "6.2.5", "6.2.6", "6.2.7", "6.2.8", "6.2.9"]
    },
    {
      "id": 8,
      "tasks": ["7.1.1", "7.1.2", "7.1.3", "7.1.4", "7.1.5", "7.1.6", "7.1.7", "7.1.8", "7.2.1", "7.2.2", "7.2.3", "7.2.4", "7.2.5", "7.2.6", "7.3.1", "7.3.2", "7.3.3", "7.3.4", "7.3.5", "7.3.6", "7.4.1", "7.4.2", "7.4.3", "7.4.4", "7.4.5", "7.4.6"]
    },
    {
      "id": 9,
      "tasks": ["8.1.1", "8.1.2", "8.1.3", "8.1.4", "8.2.1", "8.2.2", "8.2.3", "8.2.4", "8.3.1", "8.3.2", "8.3.3", "8.3.4", "8.3.5", "8.3.6", "8.4.1", "8.4.2", "8.4.3", "8.4.4", "8.4.5", "8.5.1", "8.5.2", "8.5.3", "8.5.4", "8.5.5", "8.6.1", "8.6.2", "8.6.3", "8.7.1", "8.7.2", "8.7.3", "8.7.4", "8.7.5"]
    },
    {
      "id": 10,
      "tasks": ["9.1.1", "9.1.2", "9.1.3", "9.1.4", "9.1.5", "9.2.1", "9.2.2", "9.2.3", "9.2.4", "9.3.1", "9.3.2", "9.3.3", "9.3.4", "9.3.5", "9.3.6", "9.3.7", "9.4.1", "9.4.2", "9.4.3", "9.4.4", "9.4.5", "9.4.6", "9.5.1", "9.5.2", "9.5.3", "9.5.4", "9.5.5", "9.5.6", "9.6.1", "9.6.2", "9.6.3", "9.6.4", "9.6.5"]
    },
    {
      "id": 11,
      "tasks": ["10.1.1", "10.1.2", "10.1.3", "10.1.4", "10.1.5", "10.2.1", "10.2.2", "10.2.3", "10.2.4", "10.2.5", "10.3.1", "10.3.2", "10.3.3", "10.3.4", "10.3.5", "10.3.6", "10.4.1", "10.4.2", "10.4.3", "10.4.4", "10.4.5", "10.4.6", "10.5.1", "10.5.2", "10.5.3", "10.5.4", "10.5.5", "10.5.6"]
    },
    {
      "id": 12,
      "tasks": ["11.1.1", "11.1.2", "11.1.3", "11.1.4", "11.1.5", "11.1.6", "11.2.1", "11.2.2", "11.2.3", "11.2.4", "11.3.1", "11.3.2", "11.3.3", "11.3.4", "11.4.1", "11.4.2", "11.5.1", "11.5.2", "11.5.3"]
    },
    {
      "id": 13,
      "tasks": ["12.1.1", "12.1.2", "12.1.3", "12.1.4", "12.1.5", "12.1.6", "12.1.7", "12.1.8", "12.1.9", "12.1.10"]
    },
    {
      "id": 14,
      "tasks": ["12.2.1", "12.2.2", "12.2.3", "12.2.4", "12.2.5", "12.2.6", "12.2.7", "12.2.8", "12.2.9", "12.2.10", "12.2.11", "12.2.12", "12.3.1", "12.3.2", "12.3.3", "12.3.4", "12.3.5", "12.3.6", "12.3.7", "12.3.8", "12.3.9", "12.3.10", "12.4.1", "12.4.2", "12.4.3", "12.4.4", "12.4.5"]
    },
    {
      "id": 15,
      "tasks": ["12.5.1", "12.5.2", "12.5.3", "12.5.4", "12.5.5", "12.5.6"]
    },
    {
      "id": 16,
      "tasks": ["13.1.1", "13.1.2", "13.1.3", "13.1.4", "13.1.5", "13.2.1", "13.2.2", "13.2.3", "13.2.4", "13.2.5", "13.3.1", "13.3.2", "13.3.3", "13.4.1", "13.4.2", "13.4.3", "13.4.4", "13.4.5", "13.4.6", "13.4.7", "13.4.8", "13.4.9"]
    }
  ]
}
```
