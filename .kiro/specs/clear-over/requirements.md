# Requirements Document

## Introduction

This document specifies the requirements for Clear Over, a cricket-themed redesign of the Clean Air Window application. The requirements are derived from the technical design and ensure that the implemented system delivers a memorable, functional air quality planning experience for Bengaluru cricket teams.

**Target users**:
- Cricket captains planning practice sessions on mobile devices
- Coaches comparing schedules on laptops  
- Judges and stakeholders watching brief live demonstrations

**Core value proposition**: "Same training. Cleaner hour." — Compare estimated PM2.5 inhalation across practice times and drill orders without changing training duration.

## Glossary

- **Clear Over**: The cricket-themed air quality planning application
- **Opening sequence**: The cinematic cricket delivery animation shown on first visit
- **Ball marker**: The interactive 3D cricket ball that serves as the time control marker
- **Time rail**: The horizontal slider control for selecting practice start time
- **Recorded rise**: A historical example where PM2.5 concentrations increased significantly during a session
- **Quick mode**: Estimation method using the starting concentration across the entire session
- **Hour-by-hour mode**: Estimation method using interpolated hourly readings
- **Drill**: A training activity (warm-up, running, batting, fielding) with assigned minutes
- **Ground**: A cricket practice venue (St. John's Grounds, M Chinnaswamy Stadium, Sarakki Pitch)
- **Lighting state**: Visual representation of time-of-day (dawn, morning, afternoon, floodlights)
- **Perforated ticket**: The cricket scorecard-styled export format for saving plans
- **Seam**: The stitched pattern on a cricket ball, used as a visual motif throughout the design

## Requirements

### Requirement 1: Opening Sequence

**User Story**: As a first-time visitor, I want to see a memorable cricket delivery sequence that transitions into the planning interface, so that I understand the app's cricket theme and feel engaged before making decisions.

#### Acceptance Criteria

1.1 WHEN a user visits the application for the first time AND has not opted for reduced motion, THEN THE system SHALL automatically play a 4.6-second opening animation showing a cricket delivery, contact, six, and handoff to the time control

1.2 WHEN the opening sequence plays, THEN THE system SHALL display the animation muted by default with a visible "Enable sound" button

1.3 WHEN the user clicks "Enable sound" during the opening sequence, THEN THE system SHALL unlock the audio context and play synchronized cricket sound effects (crowd, boots, bat contact, cheer, click)

1.4 WHEN the user clicks "Skip intro" or presses the Escape key during the opening sequence, THEN THE system SHALL immediately transition to the planner interface and record that the intro was skipped

1.5 WHEN the opening sequence completes or is skipped, THEN THE system SHALL record completion in session storage with key 'co_intro_seen_v1'

1.6 WHEN the user visits the application again in the same session, THEN THE system SHALL skip the opening sequence and proceed directly to the planner

1.7 WHEN the user has 'prefers-reduced-motion' enabled, THEN THE system SHALL skip the opening animation and show a static poster image instead

1.8 WHEN the opening sequence fails to load within 2 seconds, THEN THE system SHALL show a static poster and proceed to the planner interface

1.9 WHEN the user enters via a shared plan link (URL pattern /p/:id), THEN THE system SHALL skip the opening sequence regardless of visit history

1.10 WHEN the opening sequence completes, THEN THE system SHALL transition the cricket ball's seam into the time rail marker at the selected start time

### Requirement 2: Time Control and Lighting

**User Story**: As a cricket captain, I want to scrub through different practice times and immediately see visual feedback about the time of day, so that I can quickly understand what time I'm planning for.

#### Acceptance Criteria

2.1 WHEN the user moves the ball marker along the time rail, THEN THE system SHALL update the selected start time in 5-minute increments

2.2 WHEN the start time changes, THEN THE system SHALL update the displayed estimate, lighting state, and comparison windows within 100 milliseconds

2.3 WHEN the start time is between 05:00 and 08:00, THEN THE system SHALL display dawn lighting with warm amber rim light and cool sky colors

2.4 WHEN the start time is between 08:01 and 12:00, THEN THE system SHALL display morning lighting with bright overhead white light and soft blue sky

2.5 WHEN the start time is between 12:01 and 17:00, THEN THE system SHALL display afternoon lighting with neutral white and pale blue-grey tones

2.6 WHEN the start time is between 17:01 and 21:00, THEN THE system SHALL display floodlight lighting with cool white stadium lights and deep blue backdrop

2.7 WHEN the user selects a start time that would extend past midnight (a 120-minute plan may start at 22:00) for the current session duration, THEN THE system SHALL disable that time option and show it as unavailable

2.8 WHEN the user clicks a preset time button (6 AM, 10 AM, 2 PM, 6 PM), THEN THE system SHALL set the start time to that preset and update all dependent values

2.9 WHEN the ball marker is moved, THEN THE system SHALL rotate the 3D ball model proportionally to the time change and ease to rest with damping

2.10 WHEN the user interacts with the time control via keyboard (Arrow keys, Home, End), THEN THE system SHALL update the time and announce the new value to screen readers

### Requirement 3: Comparison Windows

**User Story**: As a coach, I want to see how the estimated PM2.5 inhalation compares across different practice times, so that I can identify the cleaner time windows for my team's training.

#### Acceptance Criteria

3.1 WHEN the planner loads with a valid plan, THEN THE system SHALL display four preset comparison windows showing estimates for 6 AM, 10 AM, 2 PM, and 6 PM

3.2 WHEN the user's selected start time matches a preset window, THEN THE system SHALL mark that window with "SELECTED" badge and lime accent border

3.3 WHEN a preset window has the lowest estimated mass among the four presets, THEN THE system SHALL mark it with "★ LOWEST" badge

3.4 WHEN the selected start time is also the lowest, THEN THE system SHALL display both "★ SELECTED · LOWEST" badges on that window

3.5 WHEN the user selects a custom time not matching a preset, THEN THE system SHALL display the custom time's estimate in the hero section and show no SELECTED badge on preset windows

3.6 WHEN each comparison window displays, THEN THE system SHALL show the start time, estimated mass in µg, and percentage difference from the selected time

3.7 WHEN the comparison data updates, THEN THE system SHALL preserve the scorecard layout and update values without shifting the page layout

3.8 WHEN a preset time is unavailable for the current session duration, THEN THE system SHALL disable that preset and show it with reduced opacity

### Requirement 4: Recorded Rise Replay

**User Story**: As a user, I want to replay a recorded air quality rise example, so that I can understand why hour-by-hour estimation differs from Quick mode and see the importance of timing.

#### Acceptance Criteria

4.1 WHEN the user clicks "Replay a recorded rise", THEN THE system SHALL load the St. John's Grounds November 8, 2026 18:00 IST example with default training load

4.2 WHEN the recorded rise replay begins, THEN THE system SHALL animate both the Quick curve (dashed) and Hour-by-hour curve (solid) from the same origin

4.3 WHEN the replay animation runs, THEN THE system SHALL move a seam-shaped marker along the hourly curve showing the current minute, drill, PM2.5 concentration, and cumulative mass

4.4 WHEN the replay completes, THEN THE system SHALL show the final values: Quick 260.0 µg and Hour-by-hour 589.3 µg, with a difference of 329.3 µg

4.5 WHEN the recorded rise example is active, THEN THE system SHALL update the captain's brief to explain the hourly rise from 50.25 to 225.5 µg/m³

4.6 WHEN the user clicks pause during replay, THEN THE system SHALL freeze the marker at the current position and allow inspection

4.7 WHEN the user drags the scrub handle during replay, THEN THE system SHALL jump the marker to the selected minute

4.8 WHEN the user presses Space during replay, THEN THE system SHALL toggle pause/resume

4.9 WHEN the user presses Arrow keys during replay, THEN THE system SHALL step forward or backward by one minute

4.10 WHEN the replay is active, THEN THE system SHALL provide an accessible data table below the chart showing all timeline points

4.11 WHEN the recorded data shows a falling concentration instead of rising, THEN THE system SHALL update the commentary to reflect "Concentration fell during the session"

4.12 WHEN the hourly and quick estimates are within 10% of each other, THEN THE system SHALL state "Estimates differ by at most 10% of Quick"

### Requirement 5: Training Lineup and Reordering

**User Story**: As a cricket captain, I want to adjust training minutes and reorder drills to see how it affects estimated PM2.5 inhalation, so that I can optimize the session structure for air quality.

#### Acceptance Criteria

5.1 WHEN the training lineup displays, THEN THE system SHALL show each drill with position number, icon, name, minutes, stepper controls, estimated mass contribution, and percentage

5.2 WHEN the user drags a drill by its handle, THEN THE system SHALL allow reordering and show a dashed lime border around the valid drop zone

5.3 WHEN the user drops a drill in a new position, THEN THE system SHALL update the drill order, recalculate estimates, and animate other drills into their new positions within 200 milliseconds

5.4 WHEN the user presses Arrow+Modifier keys while focused on a drill, THEN THE system SHALL move that drill up or down in the order

5.5 WHEN the user clicks "Move earlier" or "Move later" buttons, THEN THE system SHALL reorder the drill accordingly without requiring drag interaction

5.6 WHEN the "Keep warm-up first" checkbox is enabled, THEN THE system SHALL lock the warm-up drill in position 1 and prevent reordering it

5.7 WHEN the user changes drill minutes using stepper controls, THEN THE system SHALL update the total duration, estimated mass, and percentage breakdown immediately

5.8 WHEN the total session duration changes, THEN THE system SHALL validate that the new end time does not exceed 24:00 IST

5.9 WHEN the user clicks "Find better order", THEN THE system SHALL run the optimizer and display a proposed drill order with before/after comparison

5.10 WHEN the optimizer finds an improvement, THEN THE system SHALL show the mass difference (e.g., "-21.6 µg") and provide "Apply new order" and "Undo" buttons

5.11 WHEN the optimizer finds no improvement, THEN THE system SHALL display "No better arrangement found for this time"

5.12 WHEN the user clicks "Apply new order" for an optimizer proposal, THEN THE system SHALL update the drill order and preserve the drill minutes

5.13 WHEN the user clicks "Undo" after applying an order change, THEN THE system SHALL restore the previous drill order

### Requirement 6: Perforated Ticket Export

**User Story**: As a user, I want to save my training plan as a cricket scorecard-styled image, so that I can share it with my team or keep it for my records.

#### Acceptance Criteria

6.1 WHEN the user views the ticket preview, THEN THE system SHALL display a perforated ticket design with double crease lines, the estimated mass as hero number, ground, date, time, duration, mode, source attribution, and caveat

6.2 WHEN the user moves their mouse over the ticket, THEN THE system SHALL calculate pointer velocity and tilt the ticket up to ±4 degrees based on movement speed

6.3 WHEN the user stops moving their pointer or leaves the ticket area, THEN THE system SHALL smoothly return the ticket to its neutral position

6.4 WHEN the user is on a touch device, THEN THE system SHALL disable the velocity tilt effect and keep the ticket flat

6.5 WHEN the user has reduced motion enabled, THEN THE system SHALL disable the velocity tilt effect

6.6 WHEN the user clicks "Save plan", THEN THE system SHALL send the plan to the API and display "Saving…" with a traveling seam indicator

6.7 WHEN the save completes successfully, THEN THE system SHALL change the button to "Link ready" and reveal the "Copy link" button

6.8 WHEN the user clicks "Copy link", THEN THE system SHALL copy the shared plan URL to the clipboard and confirm with a visual indicator

6.9 WHEN the user clicks "Download PNG", THEN THE system SHALL generate a 1200×630 pixel PNG image of the ticket matching the preview layout

6.10 WHEN the PNG export runs, THEN THE system SHALL wait for web fonts to load before rendering to ensure typography matches the preview

6.11 WHEN the API is unavailable, THEN THE system SHALL still allow PNG download using the local plan data and show an accurate offline indicator

6.12 WHEN a save fails, THEN THE system SHALL restore the "Save plan" button, preserve the user's current plan, and display a clear error message

### Requirement 7: Microinteractions

**User Story**: As a user, I want the interface to feel responsive and alive, so that my interactions feel immediate and the cricket theme is reinforced through animation.

#### Acceptance Criteria

7.1 WHEN the user toggles between Quick and Hour-by-hour modes, THEN THE system SHALL compress the toggle thumb to 90% scale for 70 milliseconds during the 220-millisecond transition

7.2 WHEN the user clicks a large action button (optimizer, download), THEN THE system SHALL shift the button's inner face up to 5 pixels toward the pointer position

7.3 WHEN the user moves their mouse over a large action button, THEN THE system SHALL ease the magnetic effect in and out without shifting the hit area or focus ring

7.4 WHEN the user hovers over the time rail or preset buttons, THEN THE system SHALL display a seam ring cursor with a lightly trailing outer stroke

7.5 WHEN the user hovers over text, form controls, charts, or is dragging an element, THEN THE system SHALL hide the seam ring cursor

7.6 WHEN the user changes a preset time, THEN THE system SHALL slide a shared pill background to the selected option in 200 milliseconds

7.7 WHEN a preset time wraps to a new row, THEN THE system SHALL crossfade the pill between rows in 180 milliseconds

7.8 WHEN a custom time is selected that doesn't match a preset, THEN THE system SHALL fade out the pill background

7.9 WHEN the user clicks "Hold to confirm" buttons (like Reset), THEN THE system SHALL fill a progress indicator over 700 milliseconds and confirm on completion

7.10 WHEN the user releases a hold button early or moves the pointer away, THEN THE system SHALL cancel the action and reset the progress indicator

7.11 WHEN the user is on a touch device or using keyboard, THEN THE system SHALL provide explicit "Confirm" and "Cancel" buttons as alternatives to hold gestures

7.12 WHEN the user has reduced motion enabled, THEN THE system SHALL disable toggle squash, magnetic buttons, pill glide, velocity tilt, and seam cursor effects while keeping instant state changes

### Requirement 8: Responsive Layout

**User Story**: As a user on any device, I want the application to adapt to my screen size, so that I can effectively plan practice sessions whether I'm on a phone, tablet, or desktop.

#### Acceptance Criteria

8.1 WHEN the viewport width is 1440 pixels or wider, THEN THE system SHALL display the hero section with stadium artwork beside the controls in an asymmetric composition

8.2 WHEN the viewport width is between 768 and 1439 pixels, THEN THE system SHALL compress the stadium artwork before reducing text sizes

8.3 WHEN the viewport width is 767 pixels or narrower, THEN THE system SHALL stack the stadium artwork above the controls and use a portrait-cropped image showing upper body, bat, and partial stadium

8.4 WHEN the viewport width is 390 pixels or narrower, THEN THE system SHALL prioritize the selected mass, time rail, and comparison windows before long explanatory text

8.5 WHEN the comparison windows display on mobile, THEN THE system SHALL show a 2×2 grid that remains readable without horizontal scrolling

8.6 WHEN the training lineup displays on mobile, THEN THE system SHALL stack drill controls in a single column with touch-friendly 44-pixel-minimum tap targets

8.7 WHEN the recorded rise chart displays on mobile, THEN THE system SHALL maintain a legible x-axis (time) and y-axis (mass) without truncating labels

8.8 WHEN the user scrolls down on desktop, THEN THE system SHALL show a compact sticky summary in the header with ground, date, start time, and estimated mass

8.9 WHEN the user scrolls down on mobile, THEN THE system SHALL show a jump-to-setup link in the sticky summary to quickly return to the time control

8.10 WHEN the browser viewport changes size or orientation, THEN THE system SHALL recalculate responsive breakpoints and adjust the layout accordingly without losing state

### Requirement 9: Accessibility

**User Story**: As a user with accessibility needs, I want to navigate and use the application with keyboard, screen reader, or assistive technology, so that I can plan practice sessions independently.

#### Acceptance Criteria

9.1 WHEN the opening sequence plays, THEN THE system SHALL keep background controls inert and provide a keyboard-accessible "Skip intro" button

9.2 WHEN the user presses Escape during the opening sequence, THEN THE system SHALL skip the intro and restore keyboard focus to the planner

9.3 WHEN the user navigates with the Tab key, THEN THE system SHALL follow a logical order through header, ground selector, date picker, time control, comparison windows, drills, evidence, and export

9.4 WHEN the user focuses an interactive element, THEN THE system SHALL display a visible 2-pixel lime focus ring with 4.5:1 contrast against backgrounds

9.5 WHEN the user interacts with the time rail slider, THEN THE system SHALL announce the current time and estimated mass via aria-valuetext (e.g., "14:00 IST, 340.3 micrograms")

9.6 WHEN the comparison windows update, THEN THE system SHALL announce the selected and lowest states to screen readers (e.g., "2 PM selected, lowest of these times, 340.3 micrograms")

9.7 WHEN the recorded rise replay plays, THEN THE system SHALL update an aria-live region with the current state and provide an accessible data table as an alternative

9.8 WHEN charts display, THEN THE system SHALL provide accessible data tables below with all timeline points, labeled axes, and clear units

9.9 WHEN the user has reduced motion enabled, THEN THE system SHALL skip all animations, use static artwork, provide instant state changes, and maintain functional controls

9.10 WHEN the user increases browser zoom to 200%, THEN THE system SHALL reflow content without horizontal scrolling and keep all functionality accessible

9.11 WHEN color is used to convey information (selected, lowest, alerts), THEN THE system SHALL also provide text labels, icons, or shape distinctions

9.12 WHEN text is displayed over backgrounds, THEN THE system SHALL maintain 4.5:1 contrast for body text and 3:1 contrast for large text across all lighting states

### Requirement 10: Performance

**User Story**: As a user on a mobile device or slower connection, I want the application to load quickly and run smoothly, so that I can plan practice sessions without frustration.

#### Acceptance Criteria

10.1 WHEN the application loads, THEN THE system SHALL display the first frame within 100 milliseconds

10.2 WHEN the application loads, THEN THE system SHALL become interactive within 2 seconds on a broadband connection

10.3 WHEN the opening sequence loads, THEN THE system SHALL lazy load video and audio assets without blocking the main JavaScript bundle

10.4 WHEN the opening sequence loads on mobile, THEN THE system SHALL use a portrait-cropped video file approximately 2 MB or smaller

10.5 WHEN the reduced motion poster image loads, THEN THE system SHALL use an optimized image approximately 200 KB or smaller

10.6 WHEN the user scrubs the time rail, THEN THE system SHALL maintain at least 30 frames per second during interaction

10.7 WHEN the recorded rise replay plays, THEN THE system SHALL maintain at least 24 frames per second for the animation

10.8 WHEN the user navigates away from the opening sequence, THEN THE system SHALL dispose of all video, audio, 3D geometries, materials, and textures to free memory

10.9 WHEN the 3D ball marker is at rest, THEN THE system SHALL stop rendering the Three.js scene to conserve resources

10.10 WHEN the user's device shows performance degradation (frame time >100ms for 3 consecutive frames), THEN THE system SHALL reduce particle count, disable parallax, and downgrade effects

10.11 WHEN the application runs on a mid-range mobile device, THEN THE system SHALL increase memory usage by no more than 100 MB

10.12 WHEN assets fail to load or timeout, THEN THE system SHALL fall back to static alternatives (poster image, 2D ball marker, no particles) and remain functional

### Requirement 11: Error Handling

**User Story**: As a user experiencing errors or failures, I want clear feedback and recovery options, so that I can continue using the application despite issues.

#### Acceptance Criteria

11.1 WHEN the opening sequence video fails to decode, THEN THE system SHALL fall back to a Three.js realtime animation or static poster

11.2 WHEN WebGL is unsupported or disabled, THEN THE system SHALL render the ball marker as a 2D CSS element on the time rail

11.3 WHEN the audio context is blocked by the browser, THEN THE system SHALL continue with muted playback and display the "Enable sound" option

11.4 WHEN the API is unavailable, THEN THE system SHALL use bundled data for calculations and display a truthful offline indicator

11.5 WHEN a forecast refresh fails, THEN THE system SHALL keep stale data, show an alert explaining the limitation, and allow continued use

11.6 WHEN a shared plan link returns 404, THEN THE system SHALL display a clear error message and preserve the user's current plan

11.7 WHEN the user's plan parameters are invalid (e.g., negative minutes), THEN THE system SHALL clamp values to valid ranges and show a warning

11.8 WHEN PNG export fails due to missing fonts, THEN THE system SHALL wait for fonts to load or use system fallbacks and report the issue

11.9 WHEN saving a plan fails, THEN THE system SHALL display a specific error message, restore the "Save plan" button, and preserve the current plan

11.10 WHEN the application encounters a critical error, THEN THE system SHALL display an error boundary with a "Reset" button that reloads the application at the root URL

### Requirement 12: Data Preservation

**User Story**: As a user working with shared or historical plans, I want my saved plans to retain their original air quality readings, so that comparisons remain valid over time.

#### Acceptance Criteria

12.1 WHEN the user saves a plan, THEN THE system SHALL store the ground, date, start time, drill order, drill minutes, mode, and the original PM2.5 readings used for the calculation

12.2 WHEN the user opens a shared plan link, THEN THE system SHALL load the saved plan with pinned readings and not substitute current forecast data

12.3 WHEN a saved plan is opened and new forecast data has been retrieved, THEN THE system SHALL preserve the original pinned readings for that plan's estimates

12.4 WHEN the user modifies a loaded shared plan, THEN THE system SHALL use current data for the new plan and treat it as a separate local plan

12.5 WHEN a saved plan expires (90 days), THEN THE system SHALL return a 404 error and not allow retrieval

12.6 WHEN the user is offline, THEN THE system SHALL allow viewing, modifying, and exporting plans using bundled data, with a clear offline indicator

12.7 WHEN the user refreshes the page while working on a local plan, THEN THE system SHALL restore the user's last state if stored in session storage

**Validates: Design sections 2.3 Data Flow, 3.6 Evidence & Export, 5.3 Data & API Errors**

---

**Requirements document version**: 1.0  
**Last updated**: 2026-12-18  
**Status**: Derived from design document
