# Clear Over | The ball becomes the clock

You are Claude Opus working inside the existing **Clean Air Window** repository. Act as the senior frontend engineer, cricket art director, 3D animator, sound designer and interaction designer responsible for shipping **Clear Over**. Build the redesign in the actual app, run it, use it, critique it and refine it. Deliver working code, original or appropriately licensed assets and evidence of what you tested. A plan, a mockup, a video concept or a standalone landing page alone is incomplete.

## 1. What should win the demo

Open under floodlights. A fast bowler plants their front foot, releases a spinning ball, and a batter steps through the line and sends it over long-on for six. We see it clear the rope. The crowd comes up. As the camera follows the ball, its seam becomes a fine white crease. The ball settles onto the actual practice-time control. The captain can now move that very same ball from 6 AM to 2 PM and see what changes for the same training session.

**The first interaction should finish the story the animation started.** Make the user feel the difference between hitting a six and choosing an hour. The six is the emotional payoff. The useful discovery is that shifting the start or order of the same drills can change estimated PM2.5 inhalation.

Design for a Bengaluru cricket captain on a phone at the nets, a coach comparing schedules on a laptop, and a judge watching a short live demo. Aim for the production quality of a prime-time cricket broadcast and the precision of a well-made coaching tool.

Keep the name **Clear Over** and the line **Same training. Cleaner hour.** Immediately explain the utility in plain English. Suggested supporting line — “Compare estimated PM2.5 inhalation across Bengaluru practice times without cutting drills.” Use the current plan for every figure, caption and chart. The interface should still communicate its purpose with sound off, motion disabled and the artwork hidden.

The winning sequence goes like this.

1. **Feel it.** A readable, beautiful cricket delivery, contact and six. Even the silent version works.
2. **Try it.** A visible time control, ground, date, mode, session minutes and one large estimate. No second welcome screen.
3. **Understand it.** Change the time. The light, selected window, estimate and captain’s brief respond together. Minutes hold steady.
4. **Prove it.** Replay a real recorded rise. Compare a starting reading with the hourly curve. Reorder the drills, inspect the evidence and save a useful scorecard.

If the effect competes with a decision, move it to the margins or drop it. Spend the largest share of creative effort on the delivery, the transition into the time control and the recorded replay.

## 2. Start inside this repository

Read the applicable project instructions, inspect the working tree and preserve unrelated edits. Use Node 24, npm workspaces and the existing React 18, TypeScript, Vite, component CSS, Fontsource, DnD Kit, Vitest and Testing Library setup. Keep the primary work in `apps/web`. Check installed versions before choosing dependencies. Respect the lockfile. Avoid a framework migration, a second state store, a new design-system dependency or changes to the API, ML, data, infrastructure or calculation packages for decorative features.

| Read first | Use it for |
| --- | --- |
| `README.md`, `apps/web/README.md`, `docs/ARCHITECTURE.md`, `docs/DEMO_RUNBOOK.md`, `docs/QA_CHECKLIST.md`, `docs/LICENSES_AND_ATTRIBUTION.md` | Product promise, demo cases, offline behavior, credits and publication limits |
| `apps/web/src/App.tsx`, `main.tsx`, `components/AppShell/AppShell.tsx`, `state/store.tsx` under that source tree | Existing component order, StrictMode, plan reducer, preview vs applied state, offline and shared snapshots |
| `apps/web/src/lib/engineAdapter.ts`, `lib/format.ts`, `lib/api.ts`, `lib/shareCard.ts` | One integration point for calculations, display precision, API calls and PNG output |
| `apps/web/src/styles/tokens.css`, `styles/global.css`, individual component styles, `apps/web/vite.config.ts` | Existing type, palette, responsive layout, motion and split data chunks |
| `apps/web/src/App.test.tsx`, `packages/contracts/src/index.ts`, `packages/core/src/simulate.ts`, `compare.ts`, `optimize.ts` | Real behavior, modes, units, validation and acceptance tests |

Run the existing frontend before editing. Reuse a running local server if it belongs to this app. Otherwise follow the README. Capture a desktop and phone baseline, including the view after dismissing the guide. Inspect the existing loader, sticky rail, window comparison, drill ordering, timeline and ticket. Identify what currently forces unnecessary scrolling or divides attention. State a short implementation plan and continue immediately into the work.

### Use your available skills deliberately

- Inspect the available skills, connectors and browser tools. If **frontend-design** is installed, use it for the initial composition, type hierarchy, material choices and a second visual critique. Commit to the direction below. Avoid generating a catalogue of unrelated themes.
- If the official **GSAP skills** are installed, consult `gsap-timeline` for the delivery and handoff, `gsap-react` for lifecycle, `gsap-scrolltrigger` for any scroll-linked artwork and `gsap-performance` before final profiling. Use only relevant modules. Use CSS and native browser APIs for simpler interactions.
- If **Context7** is available, use it to check version-specific APIs and peer compatibility. Send only public library queries. Otherwise use first-party docs and the local package types.
- Use **Playwright** or an available browser to operate the controls, inspect layouts, take screenshots and exercise real failures. Use **Chrome DevTools** or its MCP integration for traces and network checks when available. A DOM snapshot cannot tell you whether the bat met the ball.
- If Blender, local rendering tools or approved project assets are available, use them. Check what actually exists. Never claim a render, sound, browser test, frame rate or tool run you did not produce or inspect. Complete the feasible work with local alternatives when a tool is missing.
- Keep a small task checklist. After each major pass, inspect the result and fix visible defects. If context is compacted, reread this brief and inspect the diff before resuming. Keep private project data local. Do not publish, deploy, buy assets, install assistant plugins, send data to asset services or use a paid API without permission.

## 3. Visual direction from the live reference

Study [Pubzi’s homepage](https://previewwws.xyz/html/pubzi/?storefront=envato-elements) from the loader through the first few scroll sections if browser access is available. Check the settled state after reveals. The following observations are sufficient if the reference is unavailable.

| Reference detail | Clear Over interpretation |
| --- | --- |
| Dark preloader with a bright centered identity | A near-black stadium emerges from darkness. Light catches the seam, then boots enter frame. The wordmark lives in the broadcast graphic. |
| White oversized display type with a sharp lime accent | Use a short two-line headline. Put the selected hour and estimated mass in the strongest visual positions. Keep the small units intact. |
| Compact sticky masthead, centered mark and outlined round controls | Give the brand, sound, help and reset a deliberate composition. Reserve compact circles for familiar icon controls with accessible names. Keep key actions labeled. |
| A large object breaking the edge of a frame, with scattered pieces and a pool of colored light | Use one hero batter in follow-through, the white ball, fine grass lift and a stadium light behind the shoulder. Let the bat cross a decorative frame. Keep it clear of the numbers and controls. |
| Lime cursor dot and ring, animated section entrances and large gaps between visual beats | Adapt to a seam-ring pointer, brief crease wipes and changing illustration scale. Compress the gaps where a captain needs to compare numbers. |
| Layered art beside a bold heading, alternating sides on scroll | Alternate the stadium scene, a horizontal comparison board, the drill lineup, a full-width chart and a scorecard. Build a different shape for each job. |

Use the reference for rhythm and depth. Create original artwork, copy, layout, code and motion. Leave its gaming characters, floating green cubes, template logos, decorative counters, social navigation and store links out of Clear Over. Avoid collisions between headline, foreground art and buttons at intermediate widths.

### Art direction — the last over under lights

- **Light and material.** Start with the current ink `#060A0E`, chalk `#F4F7F2` and lime `#C8FF3D`. Use muted blue-black for depth, a restrained cool stadium rim light, real grass greens, a warm willow bat and fine off-white seams. Let lime mean interactive focus or selection. Preserve the existing semantic tokens for comparisons, evidence and warnings. Pair every color signal with text, shape or a symbol. Avoid inventing medical risk bands.
- **Typography.** Keep Barlow Condensed 700/800 for broad match headlines, Space Grotesk for UI and readable explanations, JetBrains Mono with tabular numerals for times and data. Use fluid sizing. Try 64–100 px for the key desktop figure, 44–64 px on phones, 16 px for essential body copy. Test the longest venue and the largest real numbers. Uppercase headings selectively. Never uppercase an entire scientific sentence through CSS. Protect `µg`, `µg/m³`, `PM2.5` and `IST` from changes in case, wrapping and clipping.
- **Surface vocabulary.** Build visual identity from a double crease line, the stitched arc of a ball and perforations on the final ticket. Use one device per surface. Let the ground image own the opening. Use plain readable scoreboards for dense data, with a subtle pitch edge or net shadow at section boundaries. Keep decorative images away from chart axes and form labels.
- **Background images.** Produce an original, locally served stadium panorama or render with separate foreground and far-stand layers. Include a matte sight screen, rope, worn practice strip, field markings, stands and Bengaluru-inspired silhouettes. Use a consistent camera and lighting direction for the opening, planner and export art. Provide intentional phone crops. If the ground is illustrative, avoid presenting it as a photograph of a specific venue.
- **Icons and controls.** Extend the existing Icons set with a consistent stroke, cap and silhouette. Ball seam for time, oval for ground, cones for warm-up, shoes for running, bat for batting, catching hands for fielding, scorebook for evidence. Use ordinary plus, minus, undo, download, close and sound symbols where they communicate faster. Cricket language may introduce a tool. The functional label must still explain it.
- **Restraint.** Avoid grids of identical glowing cards, giant empty hero space, pill-shaped everything, fake sponsor logos, ambient confetti, fabricated live scores, automatic carousels, stock cricket emojis, generic motivational copy and decorative graphs with invented data. A still screenshot should look composed even halfway down the page.

## 4. Direct the loading page like a cricket film

Replace the timed percentage sequence in `ClearingLoader`. The opening itself is the loading experience. On the first eligible visit to `/`, start the planner and prepare the intro concurrently. Put an inexpensive first frame, the brand, **Enable sound** and **Skip intro** on screen right away. The shot must work without waiting for the forecast API. Aim for about 4.6 seconds of authored motion. Every beat below has a visual job.

| Time | Camera and action | Sound when enabled |
| --- | --- | --- |
| 0.00–0.45 s | Match-cut from an extreme close-up of the seam in the bowler’s fingers to pitch level. Two floodlights bloom softly. Establish which way the delivery goes. | Quiet open-air crowd bed and a short breath of air. |
| 0.45–1.35 s | Low three-quarter tracking shot of the last strides. Show the gather, back-foot landing, front-foot brace and high bowling arm. Keep the non-striker’s wicket and distant batter legible. | Two accelerating boot thuds and a short spike scrape on the plant. |
| 1.35–1.98 s | Release above the shoulder. Follow the spinning seam down the pitch. Show one full-length bounce just short of the batter, a tiny puff of dry turf and a change in vertical speed. | Thin release rush, then a short earthy pitch tick at the bounce. |
| 1.98–2.38 s | Cut to a low side-on view. The front foot is planted, head steady, hands together, eyes down. The bat accelerates from the backlift. Contact near 2.20 s, in front of the pad, with the face angled up. Briefly expand time around impact. | Dip the crowd a little just before impact. Align one dry willow crack and a low wooden body sound to contact. |
| 2.38–3.65 s | Follow through over the shoulder. Cut behind the batter and follow the climbing ball past a bank of lights. Compress the uneventful middle of the flight with a motivated cut. In the wide shot the rope and a fielder are both below the ball as it crosses into the stands on the full. | Short rising air pass. The crowd swells after the strike and peaks at the rope. |
| 3.65–4.05 s | A single bold **SIX** stamp lands against a clean patch of sky. Allow a beat for recognition. Keep the ball visible. | A restrained scoreboard clack under the cheer. No voice-over or music needed. |
| 4.05–4.60 s | The camera matches onto the seam. Two fine lines flatten into the time rail. A ball-sized marker comes to rest at the selected start. The background resolves to the selected time of day. | Fade the crowd cleanly into silence. One soft detent as the marker settles. |

### Cricket and animation quality

- Use two distinct, original adult athletes in unbranded training kits. Give the bowler an athletic run-up and a continuous overarm action with shoulder rotation and a follow-through. Keep the release hand attached to the ball up to the release frame. Give the batter a grille helmet, gloves, pads and a recognisable flat willow blade with shoulders, toe, grip and spine. Use a credible two-handed lofted on-drive. Keep both gloves attached to the handle. No baseball swing, bent rubber bat, toy stick figures or sliding feet.
- Build the pitch to believable proportions with a 22-yard wicket-to-wicket length, two sets of three stumps and bails, return and popping creases, a sight screen, field and rope. Use the [MCC pitch and boundary laws](https://www.lords.org/getmedia/a4ef9f77-2a25-4f5b-a286-4601f08e6334/Laws-of-Cricket-2017-Code-4th-Edition-%282026%29_5.pdf) for reference. Use a scuffed white leather night ball with a raised stitched seam, a coherent spin axis and a readable contact shadow. Hold a consistent screen direction across cuts.
- Author the delivery around named events such as `plant`, `release`, `bounce`, `contact`, `rope`, `six` and `handoff`. Store the event times once. Drive bones, camera cuts, sound scheduling, captions, particles and any reduced-cost version from the same source. Use time-based sampling, independent of display refresh rate.
- For a live rig, parent the ball to the hand socket until release, then preserve its world transform on detach. Solve incoming motion in world space through a chosen pitch point to the moving blade’s sweet spot at the exact contact time. Match the end of each trajectory segment to the next. Reverse and damp the vertical component at the bounce. Give the outgoing shot new velocity only at contact. Use gravity, a high launch, forward spin or backspin consistent with the shot and a ball path that clears the boundary before it lands. Use cinematic time remapping for the cut. Do not fake clearance by placing a huge ball over the camera.
- Light faces, hands, blade and seam with a cool rim and soft ground bounce. Use contact shadows, restrained motion blur and a small turf response. Keep the impact frame sharp enough to freeze. Limit shake to a tiny local camera impulse at impact. Avoid full-screen flashes. Use a dedicated portrait camera or an art-directed portrait export so head, blade, bounce and rope survive phone cropping.
- Freeze the frame immediately before, at and after contact. Inspect the front foot, hands and bat face. Prove that the ball reaches the blade, changes direction once and clears the rope. A moving still, a spinning ball logo or a text-only “6” cannot substitute for this action in the main experience.

### Choose a feasible production path and finish it

1. Inventory actual models, textures, audio and local tools before starting. Assume the cricket assets may need to be made. Prefer an original, rigged 3D sequence. For high-quality fixed camera work, author it in Blender, render a short local web clip with a poster and use lightweight interactive 3D in the planner. Preserve the editable scene or generation script and cue sheet. Provide a browser-compatible video format, muted inline playback, an explicit fallback and art-directed mobile framing. Do not download every variant.
2. If Blender or a ready rig is unavailable, implement the full delivery in Three.js using locally authored meshes, articulated joint hierarchies, pose keyframes, contact constraints and the same camera plan. A deliberate stylized sports illustration with faceted fabric, expressive silhouettes and good anatomy is appropriate. Render in real perspective with lighting, occlusion and depth. For loaded GLBs, inspect bone and clip names. Confirm the swing and delivery before wiring them to the timeline.
3. Make the main planner feel three-dimensional after the film. A small lit stitched ball in the hero can rotate with an actual start-time change, then ease to rest. A layered stadium can shift by a few pixels with view direction. Prioritize one excellent object and a composed background. Retire the full stadium renderer when the intro leaves. Keep real text and controls in HTML.
4. Provide a lightweight original poster of the same shot for reduced motion, failed decoding, unsupported graphics or constrained hardware. A reduced-motion visitor should land directly in a polished, usable planner. If a required asset remains unavailable, implement the best working local version and name the precise visual or audio limitation in the handoff. Never ship empty source URLs, hidden missing-file requests or a TODO pretending to be a finished scene.

### Sound direction

Use locally licensed or original, trimmed effects. Organize as an ambience bed, boots, release, bounce, bat crack, flight, crowd and one mechanical click. Aim for a crisp transient on willow with a short body and a small outdoor reflection. Avoid a gunshot, metallic baseball ping or stock explosion. Keep the crowd wide and behind the action. Check the mix in mono on small speakers. Leave headroom and avoid clipping.

On a fresh visit, play visuals silently with a conspicuous **Enable sound** control. Unlock or resume the audio context only from an intentional gesture. Continue from the correct time, dropping past cues. After entry, make **Replay intro with sound** available through a clear control so the full sequence can be heard from frame one. Include a persistent, labeled mute switch. Respect explicit mute and [browser playback restrictions](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay). Do not require sound permission to enter.

If using a video, prefer a synchronized mix on the media timeline or sync separate stems to its playback clock. For realtime rendering, schedule from one clock and resynchronize on pause, backgrounding and resume. Cancel queued sounds and fade any tail on skip, mute or unmount. Guard against duplicate cues in React StrictMode. Keep the rest of the app quiet. A subtle optional tap on a deliberate preset change is plenty. Never play a sound on every pointer move, drag step or scroll.

### Loading, skipping and focus

- Replace the current timer-driven 20/55/85/100 values with actual readiness. When total bytes are unknowable, use an indeterminate moving seam and a short truthful status such as “Preparing the pitch”. Keep film playback time separate from network progress. Stop reporting loading once ready. Never delay a local calculation to show effects.
- Keep a single welcome state in `AppShell`. Suggested path — checking eligibility → preparing → playing → handing off → ready. Skip, Escape, media rejection, timeout, graphics loss, blocked storage and reduced motion must each reach ready safely. Use one idempotent exit path. Skip must work during preparation and playback. Offer entry immediately, and set a short startup watchdog, for example 1.5–2 seconds without a playable frame, then use the light version. Do not block on audio, remote fonts or forecasts.
- Play automatically once per eligible browser session. Record completion and skip. Reuse or deliberately version `co_intro_seen_v1`. Read whether this was a `/p/:id` entry before the app’s existing URL replacement. Open shared plans directly with a targeted loading state. Avoid replay on reset, route cleanup, forecast refresh, resizing or returning from another tab. Manual film replay never changes the plan.
- The existing `FirstRunGuide` can open a native modal. Prevent that dialog from covering the film or appearing as a second gate. Prefer a dismissible inline hint on the first planner visit and retain the help button, dismissal preference and accessible guide. Only one overlay may own focus. Keep background controls inert while the intro owns focus. Restore focus and scroll position deliberately after exit. Leave keyboard users a visible way to skip.
- Measure the time marker after responsive layout stabilizes. Use its real screen position for the last transition. If the marker is offscreen, use the visible start-time readout as the destination or crossfade directly. Never auto-scroll the page to complete a trick. The visual ball is decorative and cannot intercept the actual range input.

## 5. Build the planner as a sequence of decisions

### First view — choose the hour

Break up the current wall of equal-weight dark panels. At the current laptop layout, source details occupy much of the top and the main estimate sits deep in a separately scrolling rail. Promote the selected estimate and start time. Use one natural page scroll with a compact sticky summary only when useful. Preserve the source, retrieval time and limitations close to the decision.

Suggested desktop composition at approximately 1440 × 900, also to be checked at 1280 × 720. Use this sketch to guide spatial relationships. Adapt the exact dimensions and copy to the content.

```text
 CLEAR OVER           Plan   Drills   Evidence   Share           Sound   Help   Reset plan
 ─────────────────────────────────────────────────────────────────────────────────────────
 BENGALURU · IST      [ Ground ▾ ]  [ Practice date ▾ ]      Recorded / CAMS + source
                                                                                    │
 Same training.                                     Ground under changing light     │
 Cleaner hour.                                      Batter in follow-through        │
 [selected start]     [duration]                    Bat crosses decorative frame    │
 [estimated mass + µg]  [Quick | Hour-by-hour]       Light falls off before type     │
 Short explanation + source caveat                                                  │
 ────────●────────────────── start-time rail with day profile ────────────────────────
 [ 6 AM · Dawn nets ] [ 10 AM · Morning ] [ 2 PM · Afternoon ] [ 6 PM · Floodlights ]
    comparable figures            selected state             lowest among presets
 Captain’s brief                                        [ Replay a recorded rise ]
```

- **Header and entry.** Keep the brand legible. Give section links real destinations, visible active and focus states, and scroll margins below the sticky header. Include the available offline status, help, reset and sound. Put replay of the intro under help or sound. Present the existing ticker as a restrained strip with pause control, or a static summary where motion or width is constrained. Do not label recorded or forecast values “Live”.
- **Ground and date.** Keep `DataPicker` and `GroundSelector` behavior. Support St. John’s Grounds, M Chinnaswamy Stadium and Sarakki Pitch from the actual dataset. The selected ground and date should be obvious before interaction. Preserve forecast and recorded groups, Tomorrow when available, stale or archived indicators, the station name and distance where relevant, rise notices and any applicable alerts. Use a compact picker or an expandable venue sheet on narrow screens. Selection must be usable without hovering.
- **The hero is working UI.** Bring `KpiRow`, `StartTimeControl` and `ModeToggle` together. The large labeled value is estimated inhaled mass in µg. Also show duration, average PM2.5 in µg/m³, source and mode. Keep each number and unit together visually and in its accessible name. Connect the time rail and all presets to the same plan.
- **Scrub the day.** Move the ball along a real native 5-minute range control. Keep its readout aligned to the valid interval, with a visible latest start. If the mini-chart shows the full 24 hours, map the cursor to actual minutes in that scale and shade the unavailable tail. Avoid misaligning the rail and chart for sessions with different durations. Keep the data series and decorative seam separate. Where the marker means concentration, anchor it to the actual curve.
- **Light as feedback.** Warm side light at 6 AM, clear overhead light at 10 AM, short shadows at 2 PM and cool floodlights at 6 PM. Interpolate gently for custom times. Treat the artistic light as time-of-day illustration. Use the existing `HazeStage` inputs for a subtle layer of airborne specks moving downwind. Keep the wind-from label accurate. Use neither haze nor sky color to imply a verified view, a diagnosis or an official pollution category.
- **Windows.** Keep `CompareWindows` connected to the active mode. Show the four valid presets as a compact scoreboard and reuse its choices for the preset interaction if that eliminates duplication. Include start, mass, start concentration and a plainly labeled relative comparison. Clearly distinguish **Selected** and **Lowest of these times**, including when both are true. Allow a custom time with no preset selected. Never call the best preset the best time of the entire day. Never imply that a lower reading is safe.
- **Captain’s brief.** Put the plain-language answer close to the comparison. Use the existing immediate local brief and verified optional rewrite. Preserve provenance and caveat. During rapid edits, discard late replies. Keep the answer readable in sentence case. Do not obscure the current answer with a loader.

### Second beat — show why the hour matters

Turn `ExposureTimeline` into a full-width cricket broadcast worm chart with a **Replay a recorded rise** control. This is a separate action from **Replay intro**. Preserve its current data-driven selection and hourly mode. Make the demo easy to discover from the first view. Use a single functional action or link to the same control. Preserve edited drills when replaying and offer a clear way back to the prior plan if the action replaces context.

- Keep the solid hourly curve for cumulative estimated mass. Add a clearly labeled, user-controlled dashed Quick reference for the same plan, using the engine’s Quick timeline. Both use the same minute and µg axes. Fit the scale to both curves and the active scenario envelope. Separate the concentration trace or readout in µg/m³. Avoid implying a peak concentration is a peak in cumulative mass.
- On intentional replay, reveal the two curves from the same origin. A seam-shaped marker passes through actual samples with a small readout for IST time, current drill, applied PM2.5 and cumulative mass. Show where the curves diverge. Use the current engine timelines with no invented intermediate observations. Keep the full result visible on demand. A user can pause, scrub, jump to the end, inspect with the keyboard and read the table. A new plan cancels playback and updates the data immediately.
- Give the example a clear payoff. At St. John’s Grounds on 8 November 2026 at 18:00 IST, the default 120-minute session gives **260.0 µg** in Quick and **589.3 µg** hour by hour. The difference is **329.3 µg** between two estimation methods for that plan. It is not a saving. The nearby Silk Board monitor rose from 50.25 to 91 to 225.5 µg/m³ across the three hourly readings. The cause is unknown. These figures are test fixtures only. Never hardcode them as live results.
- When the two methods agree or the hourly estimate is lower, change the commentary accordingly. A rising story is appropriate only when supported. Avoid a dramatic warning for ordinary data.

### Third beat — build the training order

- Bring `TrainingEditor` and `ExposureByActivity` into a common lineup. Align each drill’s icon, minutes, stepper and estimated contribution so editing one row visibly changes the matching result. Make training minutes distinct from the percentage of estimated mass. Keep each control’s label, bound and error feedback. No decorative “overs” that silently redefine minutes.
- In `ScheduleStudio`, show the conventional order, current order and proposed changes like a batting-order board. Let a lifted chip cast a slight shadow and reserve the drop slot. Use the existing DnD Kit sensors, keyboard and Move earlier/later buttons. Animate other chips into their new slots only once. Never put pointer magnetism or a second drag library on a handle.
- Keep “Keep warm-up first”, the existing optimizer, a clear before-and-after time and drill order, **Use this arrangement** and **Undo**. Show exactly what changed and whether any estimate improved. Keep individual drill minutes fixed during optimization and reordering. Update the proposal when the user edits minutes. State when there is no improvement. No false win animation.
- In `Matchup`, put Plan A and B on a readable same-date scoreboard with the same minutes. Label the hourly method explicitly, even while Quick is selected above. Preserve B’s ground, start and order controls. Show “same estimate”, “more” or “less” with units and direction. Stack cleanly on a phone.

### Fourth beat — inspect and share

- **Pitch report.** Group `Weather`, `EnvironmentMap`, `EvidencePanel`, `UncertaintyBand`, `ModelCheck`, `Alerts` and `HowItsCalculated` into legible subsections. A map source should highlight its matching evidence note by pointer, keyboard or touch. Keep the map schematic, preserve actual geometry and attribution, differentiate monitors from context, and show time, source and observation availability accurately. Avoid claiming roads, construction or heat detections caused a rise.
- **Model check.** Keep recorded monitor data, regional CAMS forecasts, separate historical LightGBM checks and illustrative sensitivity scenarios distinct. Show the model check only for supported cases. Explain limitations and missed peaks. Keep the accessible calculation table and the existing explanation of breathing assumptions. No confidence guarantees or recommendations to exercise.
- **Scorecard.** Make `SaveShare` feel like a perforated cricket ticket with one hero number, date, ground, IST time, duration, mode, source, estimated mass, comparison baseline when applicable and short caveat. Preview and downloaded 1200 × 630 PNG should agree. Check font readiness, long text, high values and export with the API unavailable. Keep images local so export works. Never export cursor, tilt, shimmer or a partial animation frame.
- **Save a link.** Show the real save state, copy fallback, expiry and that anyone with the link can read it. Local links remain local to that installation. Preserve pinned snapshot behavior and a clear error when a shared plan is unavailable. Keep the user’s plan intact on failures. Retain offline PNG download.
- **Stumps.** End with a thin boundary-rope rule, small wordmark, credits, method link and a keyboard-accessible return to setup. Preserve all required source acknowledgements. No filler sponsor grid or unrelated marketing sections.

## 6. Motion with a purpose

Use one visual language across the app. A quick press feels like bat contact, an option change travels like the seam and a confirmed selection settles like a scoreboard tile. Motion must respond immediately, be interruptible and always finish in the latest state. The following are candidate placements. Use each only if the final UI still has the relevant job. Skip a pattern if it would add a fake action or a second unnecessary control.

| Requested interaction | Best location and exact behavior | Conditions and fallback |
| --- | --- | --- |
| **Toggle squash** | Refine the existing `ModeToggle`. Compress only the moving thumb to about 90% along its travel axis for 65–85 ms, glide across and settle within 220 ms. Keep labels fixed, checkmark visible and `aria-checked` correct. | Change the calculation immediately. Support keyboard and repeated taps. Instant checked state with reduced motion. |
| **Hold to confirm** | Keep the existing `TrainingEditor` → `HoldButton` for discarding edits. Fill a seam or crease for roughly 700 ms and confirm once. Name the scope of reset accurately. | Cancel on early release, pointer exit/cancel, blur, Escape or unmount. Provide an explicit Confirm/Cancel alternative without a timed hold. Preserve “Already at defaults” and the header’s existing one-click Reset plan path. Never gate normal navigation, saving or applying a reversible proposal. |
| **Magnetic buttons** | Use on one or two large actions, such as the optimizer and download. Within the button, ease the inner face toward a fine pointer by at most 3–5 px and return gently. | Keep the hit area, text bounds and focus ring stable. No magnetism on sliders, steppers, tabs, charts, drag handles, keyboard focus, disabled buttons, touch or reduced motion. |
| **Tap pill glide** | Give the real `StartTimeControl` presets one shared, measured selection background. Translate and resize it to the selected option in 180–240 ms. Make the active label readable throughout. | Respect native radio behavior, arrows, disabled times and font/width changes. Fade the pill out at custom times. If presets wrap, use a short crossfade between rows. Skip a second pill if merged into the comparison board. |
| **Skeleton handoff** | On a genuinely pending shared-plan read, reserve the final score and plot geometry. Use faint crease lines and a single low-contrast light sweep. Replace with the completed board in 120–180 ms without shifting layout. | Show only after a brief delay if work is still pending. Use `aria-busy` and one polite status. Never fake loading for local estimates, hide usable cached readings or flash defaults as the saved plan. |
| **Button to progress** | In `SaveShare`, keep the Save plan button’s width stable. On a real request change the face to “Saving…” and a traveling seam. Resolve to “Link ready”, then expose Copy link. | Prevent double submission. Show a percent only with measured progress. On failure restore an appropriate action and preserve the plan. Clipboard success needs its own confirmation. Avoid artificial delay on instant work. |
| **Velocity tilt** | Replace the current position-only preview tilt in `SaveShare` with a shallow physical response to speed. Compute smoothed pointer displacement divided by elapsed time, clamp velocity, map it to a maximum of about 4° and damp toward zero when movement stops. | Tilt only the ticket artwork. Leave important figures readable. Reset on leave, blur and tab hide. Keep dense comparison buttons flat if tilt harms scanning. Disable on touch and reduced motion. |

### Cursor, click, scroll and small delights

- **Cursor.** Rework `CursorEffects` into a small seam ring with a lightly trailing outer stroke on fine pointers. Preserve the native pointer. Expand on a large action and settle on exit. Suppress over text, form controls, chart inspection and dragging. Use a fixed pointer-transparent layer and refs or CSS custom properties, with at most one paint update per animation frame. Avoid rendering the React tree on each pointer movement.
- **Click and tap.** A short local 0.98 press and a single 180–260 ms crease ripple inside the activated control are enough. A keyboard action deserves equivalent confirmation. Leave blank page clicks and disabled items quiet. Successful saves stamp the ticket once. Keep errors still and readable.
- **Scroll.** Preserve native vertical scroll. As the hero leaves, move the far stands a little less than the close netting, shorten the lighting gradient and settle a compact session summary into the header. Reveal section headings with a single short crease wipe and at most 8–16 px of movement. Keep content visible by default if scripts fail. Stop offscreen effects. No hijacked wheels, endless pinning, forced horizontal journeys or slow entrance queues.
- **State changes.** On a new start time, set the actual numbers in the same update as the selection. A short line sweep or digit mask can show what changed. Do not count through fabricated data or let old values win a race. A rapid scrub should coalesce decorative updates, then settle once. Skip repetitive announcements during motion.
- **Layered effects.** One focal animation per view. Keep the ticket still until interacted with. Give a chart crosshair priority over the cursor ring. Turn down drifting particles while the user is editing or dragging. On touch, replace hover-only information with an explicit tap, label or disclosure.
- **Accessible motion.** Respect `prefers-reduced-motion` in CSS and JavaScript, including changes during a session. Provide a pause or calm mode for sustained decorative motion and the ticker. In reduced motion, take the short path to the final state with ordinary controls, static art, visible values and direct navigation. Keep keyboard focus visible, logical and unobscured.

## 7. Engineering requirements

### Keep one source of truth

Use `AppShell`, `useAppStore`, `lib/engineAdapter.ts`, existing formatters and shared contracts. Keep media state independent of domain state. The opening must never dispatch a plan change. Derive lighting and decoration from the selected values. Do not let a decorative timeline mutate the actual start time or displayed risk.

| Surface | Calculation contract |
| --- | --- |
| Primary estimate, activity breakdown, captain’s brief, ticker, preset windows, share output | Follow the active Quick or Hour-by-hour mode. `compareWindows` receives the active mode. |
| Exposure timeline, drill optimization, Plan A vs B, sensitivity scenarios | Keep their existing hourly basis. Explicitly label a separate Quick overlay. Never silently substitute the header’s Quick total here. |
| Quick | Applies the starting concentration across the session. A different drill order at the same start and same durations cannot produce a Quick ordering gain. |
| Hour-by-hour | Uses the engine’s minute integration of the interpolated hourly series, with the appropriate drill-specific breathing rates. Keep rounding and timeline endpoints as returned. |
| Recorded data, forecasts, saved plans and historical model evaluation | Preserve source, time, units and version. Keep saved readings pinned across refresh. Avoid a made-up current reading or an observation timestamp for a forecast. |

Use typed, narrowly scoped utilities where useful, for example a pure cue sheet, an intro controller, an audio controller, an optional scene module and a shared motion preference hook. Keep a single lifecycle owner for each effect. Prefer plain CSS for short transitions, SVG for charts and markers, and a single animation clock for each scene. If using GSAP, scope animations and revert them on cleanup. DnD Kit owns the drag transforms. Compose secondary animations inside a child element.

Use dynamic imports for expensive 3D and avoid blocking the main bundle on media. Reuse Vite’s data split points. Direct Three.js is fine. If using [React Three Fiber](https://r3f.docs.pmnd.rs/getting-started/introduction) here, choose the React 18 compatible v8 line and verify the peers of any helpers. Avoid adding two renderers, multiple smooth-scroll systems, a second chart library or a physics engine for a predetermined trajectory. Install only the needed compatible packages in the web workspace.

### Real responsive behavior

- At wide sizes use a centered max-width grid, deliberate asymmetry, and a readable line length. Give the comparison and timeline real horizontal room. On short laptops prioritize the selected mass, source and time rail. Avoid independently scrolling setup panels.
- On tablets collapse the art before shrinking labels. At phone widths put the ground and date, key figure, mode, start time and a reachable rail before long explanations. Use a short stadium crop behind the top margin. Keep a useful 2 × 2 comparison, single-column drill controls, a legible chart and responsive table. Do not shrink a desktop screenshot into a phone.
- Retain a compact mobile summary and jump to setup when the time control has left view. Account for device insets, orientation changes, zoom, open menus and the on-screen keyboard. Preserve the last field and footer above any sticky bar. Test the longest monitor name, both units and multi-line warnings.
- Use semantic HTML, legitimate buttons, native range/radio inputs where possible, explicit names and units, logical reading order, visible unclipped focus rings and approximately 44 px touch targets. Maintain contrast over every lighting state. Provide a text equivalent for the intro and data equivalents for charts. Keep decorative canvases out of the accessibility tree. Ensure touch, mouse and keyboard can complete the full path independently.

### Performance and resilience

- Measure the current production output first. Aim for a visible first frame immediately, good responsiveness during start-time scrubbing, near-60 fps on a capable laptop and a stable lower-cost mobile version. Treat these as targets to measure. Keep the new initial interactive JS small. Target no eager 3D download for shared links, repeat entry or reduced motion. Aim for a phone poster under 200 KB and about 2 MB or less for first-play mobile media. Measure and report real transfer sizes and any exceptions.
- Serve local assets with explicit dimensions. Select one appropriate resolution. Avoid simultaneous video decode and a heavy WebGL scene. Limit pixel ratio, geometry, blur, particles and post-processing according to performance. Reuse buffers, render on demand when at rest and stop invisible work. A beautiful low-cost poster is better than a broken scene on an unsupported device.
- Dispose of geometry, materials, textures, renderers, timers, tweens, observers, event handlers, audio nodes and stale fetches. Guard against late media resolution after skip. Avoid recurring React state updates for pointer trails or particles. Keep controls responsive while assets load and while the API is down.
- Keep the current ability to use bundled data when the API is unavailable. Preserve archived forecasts, local calculations, model checks, comparisons and PNG export. Use a truthful offline indicator and explain link saving. Never present an unavailable remote service as a successful operation.
- Document the origin, author, terms and required attribution for new assets in a small manifest. Keep original or approved reusable files local. Preserve existing data attribution and distribution limits. No hotlinking to Pubzi, broadcast footage, unlicensed team marks or borrowed commentary.

## 8. Build in passes and prove the result

1. Capture the baseline and verify the real fixtures. Sketch a short hierarchy and motion plan in the task notes. Choose the 3D route after inspecting the available tools.
2. Build a vertical slice — first frame, delivery, six, sound control, skip, handoff and one functioning time change. View the result at full speed and step through keyframes. Correct the swing before decorating the rest.
3. Complete the planner layouts, all existing flows and the recorded replay. Add the selected microinteractions. Check low-motion, mobile and offline paths as you go.
4. Run a visual review. Compare the new screenshots against the brief. Find and fix the three weakest details. Check whether a captain can tell the selected hour, estimated mass, duration and source at a glance. Verify the two estimation modes cannot be confused. Retest after revisions.
5. Run automated checks and the browser matrix below. Keep existing coverage and stable selectors where feasible. Test any intentional change in behavior explicitly. Do not delete a test just to turn the run green.

### Acceptance cases

- **First visit.** One clear delivery, one pitch bounce, one audible contact if enabled, a visible six, one handoff. Skip via button, touch or Escape before load and mid-flight. No overlapping native guide, stale audio, lost focus, locked scroll or duplicate canvas. Return visit, manual replay and a direct shared link all behave differently as specified.
- **Default.** Reset returns to St. John’s Grounds, the latest complete recorded date, 2 PM IST, Quick, 15 min warm-up, 30 min running, 45 min batting and 30 min fielding in the default order. On the bundled 21 November 2026 snapshot, Quick at 6 AM gives 676.6 µg, Quick at 2 PM gives 340.3 µg and Hour-by-hour at 2 PM gives 319.4 µg. Preserve 120 minutes throughout.
- **Recorded rise.** From defaults, run the recorded example and verify 589.3 µg Hour-by-hour and 260.0 µg Quick, the synchronized captain’s brief and a clearly hourly primary chart even in Quick mode. Check a rising, a falling and an equal case. Check edited minutes do not silently revert.
- **Controls.** Test presets, custom 5-minute steps, venue, data date, zero minutes, maximum drill values, midnight boundary and rejection after 22:00 for a 120-minute plan. Verify disabled choices, selection and lowest marker separately. Never show invalid numbers, a misleading percentage or a winning zero-minute plan.
- **Schedule.** Reorder by pointer, keyboard and Move buttons. Test warm-up lock. Request a recommendation, increase batting by 5 minutes, apply it, then undo. The workload should still be 125 minutes. Test identical plans, a different Plan B ground and a different order. Keep the A/B hourly label visible.
- **Sources.** Check a forecast day and a supported LightGBM historical day. Confirm correct status, timestamps, attribution, alerts and sensitivity wording. Test an unavailable forecast refresh. Ensure map highlights resolve to the right evidence after a ground change.
- **Share.** Save and copy locally, open a valid and invalid `/p/:id`, confirm original readings survive refresh, change the plan while saving and verify an old link cannot appear as the new plan. Download and inspect the PNG. Test an unavailable API without disrupting another developer’s server. Verify the offline workflow and recovery.
- **Motion and device.** Test 360 × 800, 390 × 844, 768 × 1024, 1280 × 720 and 1440 × 900, plus phone landscape, 200% zoom, keyboard only, coarse pointer, reduced motion, slow network, hidden tab, blocked playback and media failure. Check graphics-disabled fallback if using WebGL. Inspect console and network for errors, missing files and duplicate loads.
- **Automate.** Add focused tests for intro eligibility, skip and cleanup, Hold cancellation, selected vs lowest, reduced motion, async save success/failure and replay values. The current jsdom tests stub reduced motion. Test non-reduced behavior separately with controlled timers or browser tests. Mock media boundaries in unit tests. Verify actual motion in a browser.

Use the project scripts from the repository root. If dependencies are absent, use the lockfile with `npm ci`. Run focused web checks while iterating, then complete the repository checks.

```sh
npm test -w @cleanair/web
npm run build -w @cleanair/web
npm run typecheck
npm run build
npm test
```

Use `npm run dev` for the local web and API services if they are not already running. With both running, execute `npm run smoke` in another terminal against the local installation. It creates a local test plan. Use the README’s offline forecast setting for a reproducible demo when useful. Do not deploy.

### Final response after implementing

Give me a short walkthrough of the actual result, the files and dependencies changed, how to see the film again with sound, where to try the recorded example, and how to run the app. Show the best desktop and phone screenshots, plus contact and boundary frames or a short local recording if supported. Report test results, transfer sizes, what you measured, any skipped effects and why. Name any remaining blocker or unverified device behavior. Distinguish original work, external assets and fallbacks accurately.

Finish with a working experience I can demonstrate. One memorable ball, one time decision, one verifiable comparison.
