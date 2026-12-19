# Verification

Use the checked-in snapshots and Node.js 24. Run `npm ci`, `npm run typecheck`, `npm run build` and `npm test`. Set `REFRESH_FORECAST=off` before starting `npm run dev`. In a second terminal run `npm run smoke`. Confirm that both /api/v1/health paths respond on ports 5173 and 8787.

## Checks to repeat when data changes

1. Select St. John's Grounds on 8 November 2026 at 18:00 IST with the default 120 minutes. Verify 260.0 µg in Quick and 589.3 µg in Hour by hour. The captain’s brief must follow the active mode.
2. Reset to St. John's Grounds, latest recorded day, 14:00, Quick. Verify 15 minutes warming up, 30 running, 45 batting and 30 fielding.
3. On 21 November 2026 verify that the model check is separate from the recorded curve. On a CAMS day check the forecast label, empty observation timestamp and forecast weather.
4. Try the drag handle, keyboard and move buttons. Check minutes before and after. Set all minutes to zero. Check the empty state. Prevent a 120-minute practice from starting after 22:00.
5. Set Plan B to the same site, start and order as A. Confirm equality. Change the site or order. Both estimates remain hourly.
6. Save a link, open it at a narrow width and compare estimates. Check the reset button at the top during scrolling. Download the PNG and confirm the unit, date and data source.
7. Stop only the API, reload the web app and check the offline notice. Recorded hours, cached forecasts, model checks and local comparisons should still work. Saving needs the server.
8. Separately, if a deployment is ever authorized, check deep links and JSON 404s with the deployed smoke command. Verify EventBridge invokes refresh, failures preserve the prior snapshot and cost alerts are configured.

The automated suites cover engine regressions, input validation, real data completeness, parity with native LightGBM, forecast failure handling, plan storage, browser components and CDK synthesis. Device-specific drag and keyboard behavior and live AWS operations require separate testing.

## Clear Over acceptance

- [x] In a fresh tab profile check muted first visit, sound opt-in, strike, boundary, six and a single seam settling at the selected hour. Skip using the button and Escape. Reload, test Help replay with sound and repeat with storage blocked. Verify the still on reduced motion, failed media and a delayed first frame. (Automated in `clear-over.spec.ts`, `recovery.spec.ts`, `AudioController.test.ts`, `DeliveryAnimation.test.tsx`; Header also exposes persistent sound toggle.)
- [x] Check 06:00, 10:00, 14:00 and 18:00 lighting. At 17:00 it remains afternoon. At the next five-minute step the floodlights are on. Check custom times, tied minimums and zero-minute plans. The default Quick mass is 340.3 µg, and 18:00 is the lowest **preset** at 309.2 µg. (Automated in `lightingStates.test.ts`, `AppShell.test.tsx`, `clear-over.spec.ts` + visual captures.)
- [x] Confirm both replay curves start at zero and end at 260.0 µg Quick and 589.3 µg hourly. Pause, scrub, use Space, step a minute, open the table and inspect the last row. Check the 329.3 µg difference and avoid attributing the rise. (Automated in `clear-over.spec.ts` & `App.test.tsx`; floating marker readout on desktop, static below chart on narrow/reduced motion.)
- [x] Lock warm-up, try the handle, Alt + arrows, drag keyboard pickup, Earlier and Later. Check optimizer suggestions, no improvement, changing minutes during preview and undo. Confirm early release, pointer exit and Escape cancel discard. Try Confirm and Cancel with keyboard and touch. (Automated in `clear-over.spec.ts`, `recovery.spec.ts`, `ClearOver.test.tsx`.)
- [x] Share, copy or manually select the URL, open it in a new tab and edit. Confirm the original pin survives a fresh forecast, the edit switches to local data, corrupt or expired links leave local work intact and the local plan survives reload. Retry failed saves. Compare the downloaded 1200×630 canvas with the ticket, including offline system fonts. (Automated in `clear-over.spec.ts`, `recovery.spec.ts`, `SaveShare.test.tsx`.)
- [ ] Check the 360×800, 390×844, 768×1024, 1280×720, 1440×900 and landscape layouts. Rotate without reloading. Check native 200% zoom, sticky summary and Jump to setup. Check visible focus, 44 px targets, labels and contrast for every lighting state. Do a separate screen-reader and physical-device pass. (Automated across viewports, focus/44px/contrast via Playwright & axe; **manual NVDA / VoiceOver and physical iOS Safari / Android Chrome / macOS Safari pass remains pending**.)
- [x] Check stale CAMS notices, retrieved time and original observed time on recorded days. Keep LightGBM historical. Inspect the peak-error caveat, sensitivity multipliers and map labels. (Automated in `clear-over.spec.ts`, `recovery.spec.ts`, `App.test.tsx`, plus restored mobile `.data-credit` verified in captures.)

### Manual Screen-Reader & Physical-Device Pass (Pending Release Sign-Off)

- [ ] **NVDA (Windows + Chrome/Firefox)**: Verify intro polite announcements, slider `aria-valuetext`, replay live updates, drill drag-and-drop keyboard pickup/drop announcements, and sound/motion toggle status text.
- [ ] **VoiceOver (macOS Safari & iOS Safari)**: Verify landmark navigation, Help dialog focus trap/restore, swipe order on stacked mobile hero, and native `<select>` announcements.
- [ ] **iOS Safari (physical device)**: Verify muted H.264 inline playback, "Enable sound" Web Audio unlock on user gesture, WebGL cricket ball rendering/fallback, viewport rotation state preservation, and sticky summary safe-area spacing.
- [ ] **Android Chrome (physical device)**: Verify touch drag-and-drop on `ScheduleStudio`, 44 px touch targets, pinch/200% zoom reflow, PNG download behavior, and mid-range device scrubbing smoothness.
- [ ] **macOS Safari (physical device)**: Verify desktop WebGL compositing, HDR/gamma lighting appearance across dawn/morning/afternoon/floodlights, and Canvas 1200×630 share card export.

## Reproduce browser evidence

Install Playwright engines with `npx playwright install chromium firefox webkit`. Run `npm run test:browser` with both services up. On Windows with Chrome and Edge installed, `npx playwright test` adds those channels. The Chromium-only graphics and axe probe skips Firefox and WebKit. Use `--workers=1` on a constrained host.

For output measurements and recording use `npm run build` and the local Vite preview on port 4173. Run `node scripts/profile-clear-over.mjs` then `node scripts/capture-clear-over.mjs`. Use one at a time on a quiet machine. The profile distinguishes first paint, Skip availability, planner mount and planner availability after the opening. Resource Timing sums completed transfers at the sampling cutoff. Frame measurements count actual displayed time or marker changes during requestAnimationFrame sampling. The memory figure is sampled JavaScript heap growth, excluding GPU, decoder and browser-process allocations.

CI uses Node 24 and a local HTTP proxy with bundled forecasts. No AWS account or live data refresh is required. Keep any generated snapshots and browser captures private.
