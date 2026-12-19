# Design Document: Clear Over

## Overview

**Clear Over** transforms the Clean Air Window application into a cricket-themed experience that opens with a cinematic six, hands off to a ball-as-time-control, and proves why practice timing matters through a memorable recorded rise replay. The redesign prioritizes emotional engagement followed by functional utility, targeting Bengaluru cricket captains on mobile, coaches comparing schedules on laptops, and judges watching brief demos.

The tagline is "Same training. Cleaner hour." The first interaction completes the story the animation started.

### Design Philosophy

The design follows these core principles:

1. **Cricket cinema meets functional tool**: Opening sequence has film-quality delivery, contact, and six celebration, transitioning seamlessly into working UI
2. **The ball IS the clock**: Visual metaphor where the cricket ball's seam becomes the time rail marker
3. **Light as state feedback**: Time-of-day lighting (dawn, morning, afternoon, floodlights) illustrates the selected hour
4. **Information density without clutter**: Promote the selected estimate and comparison, compress decorative gaps
5. **Progressive revelation**: Feel → Try → Understand → Prove

### Key Decisions

- **Production path**: Primary approach is pre-rendered 3D video (~4.6s) with Three.js for interactive 3D elements in planner; fallback to composed still imagery for reduced motion
- **Audio strategy**: Muted by default with explicit opt-in; cinematic sound mix (crowd, boots, bat crack) synchronized to video timeline
- **State integration**: Opening animation is loading experience but never mutates plan state; decorative elements derive from actual selected values
- **Performance targets**: <200KB poster image, ~2MB mobile video, 60fps on capable laptops, stable lower-cost mobile alternative

## Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Clear Over                            │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Opening Sequence (ClearingLoader replacement)         │ │
│  │  - Video/3D delivery animation                         │ │
│  │  - Audio controller (opt-in)                           │ │
│  │  - Skip/reduced motion handling                        │ │
│  └────────────────────────────────────────────────────────┘ │
│                            ↓                                 │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  AppShell (enhanced)                                   │ │
│  │  - Session state (intro seen/skipped)                  │ │
│  │  - Focus management                                    │ │
│  │  - Lighting system (time-of-day)                       │ │
│  └────────────────────────────────────────────────────────┘ │
│                            ↓                                 │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Planner Layout (restructured)                         │ │
│  │  ┌──────────────────┐  ┌──────────────────────────────┤ │
│  │  │ Hero Controls    │  │  Stadium Artwork             │ │
│  │  │ - Time ball rail │  │  - Batter follow-through     │ │
│  │  │ - Large estimate │  │  - Time-matched lighting     │ │
│  │  │ - Quick presets  │  │  - Layered parallax          │ │
│  │  └──────────────────┘  └──────────────────────────────┤ │
│  │  ┌──────────────────────────────────────────────────┐ │ │
│  │  │ Comparison Windows (scorecard style)             │ │ │
│  │  └──────────────────────────────────────────────────┘ │ │
│  │  ┌──────────────────────────────────────────────────┐ │ │
│  │  │ Recorded Rise Replay (broadcast worm chart)      │ │ │
│  │  └──────────────────────────────────────────────────┘ │ │
│  │  ┌──────────────────────────────────────────────────┐ │ │
│  │  │ Training Lineup (batting order board)            │ │ │
│  │  └──────────────────────────────────────────────────┘ │ │
│  │  ┌──────────────────────────────────────────────────┐ │ │
│  │  │ Evidence & Export (pitch report + ticket)        │ │ │
│  │  └──────────────────────────────────────────────────┘ │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

## Components and Interfaces

### Component Hierarchy

**New Components**:
- `OpeningSequence/` - Replaces `ClearingLoader`, handles video/3D delivery
  - `DeliveryAnimation.tsx` - Core animation controller
  - `AudioController.tsx` - Sound management with opt-in
  - `IntroStateMachine.tsx` - Eligibility, skip, completion tracking
- `StadiumArtwork/` - Hero section background with time-matched lighting
- `TimeOfDayLighting/` - Shared lighting system (6AM dawn → 6PM floodlights)
- `BallRailMarker/` - 3D interactive ball on time control
- `RecordedRiseReplay/` - Dual-curve worm chart (superseded `ExposureTimeline`)
- `CompareWindows/` - Comparison windows as broadcast-style scorecard (implemented directly rather than separate `CricketScorecard/` folder)
- `ScheduleStudio/` - Unified training lineup board & optimizer (merged former `TrainingEditor/` and `ExposureByActivity/` rather than separate `BattingOrderBoard/` folder)
- `SaveShare/` - Perforated cricket ticket export & share flow (implemented directly rather than separate `PerforatedTicket/` folder)

**Enhanced Components**:
- `AppShell.tsx` - Opening state management, lighting context provider, inline hero `.numbers` KPI group (superseding `KpiRow.tsx`)
- `Header.tsx` - Sound toggle, Help/reset controls, compact sticky summary
- `StartTimeControl.tsx` - Integration with 3D ball marker
- `CompareWindows.tsx` - Restructured as 2×2 cricket scoreboard
- `CursorEffects.tsx` - Seam ring trail on fine pointers
- `SaveShare.tsx` - Perforated ticket with velocity tilt

**Preserved Components** (legacy unused folders removed in cleanup: `ClearingLoader`, `KpiRow`, `MarqueeTicker`, `ExposureByActivity`, `ExposureTimeline`, `TrainingEditor`):
- `GroundSelector`, `DataPicker`, `EnvironmentMap`, `EvidencePanel`, `Alerts`, `Footer`, `HowItsCalculated`, `Weather`, `ModelCheck`, `UncertaintyBand`, `HazeStage`

### Data Flow

```
User Entry
    ↓
Check intro eligibility (/p/:id = skip, seen = skip, reduced-motion = skip)
    ↓
[Eligible] → Play opening sequence (async load video/audio)
    ↓
Skip/Complete → Set session flag → Never replay on reset/refresh
    ↓
AppShell ready → Planner with selected time
    ↓
Time change → Update plan → Derive lighting → Update 3D ball rotation
    ↓
Recorded rise replay → Animate dual curves from same origin
    ↓
Export → Generate perforated ticket PNG
```

**State Management**:
- Existing `useAppStore` handles all plan state (time, ground, drills, mode)
- New session-scoped state: `intro_seen_v1`, `sound_enabled`, `reduced_motion_active`
- Decorative state derives from plan: lighting angle, ball rotation, haze direction
- Opening sequence state is independent, never writes to plan

## 3. Component Design

### Opening Sequence Component

#### Timeline & Keyframes

**Event-driven timeline** (4.6 seconds total):

| Time (s) | Event | Visual | Audio (opt-in) |
|----------|-------|--------|----------------|
| 0.00 | `open` | Extreme close-up: seam in fingers, two floodlights bloom | Quiet crowd bed, air breath |
| 0.45 | `stride` | Low tracking: last strides, gather, plant | - |
| 0.90 | `plant` | Front-foot brace, bowling arm high | Boot thud 1 |
| 1.20 | - | Back-foot landing | Boot thud 2, spike scrape |
| 1.35 | `release` | Ball leaves hand above shoulder | Thin rush |
| 1.65 | `bounce` | Full-length bounce, puff of turf | Earthy pitch tick |
| 1.98 | `stance` | Cut to side-on: batter planted, hands together | Crowd dip |
| 2.20 | `contact` | Bat meets ball, face angled up, **slow motion** | **Willow crack** |
| 2.38 | `follow` | Follow-through over shoulder | - |
| 2.75 | `flight` | Cut behind batter, ball climbs past lights | Rising air pass, crowd swell |
| 3.40 | `rope` | Ball clears boundary on the full | Crowd peaks |
| 3.65 | `six` | Bold "SIX" stamp in sky, ball visible | Scoreboard clack |
| 4.05 | `handoff` | Camera matches seam, flattens to time rail | Crowd fades |
| 4.60 | `settle` | Ball-sized marker at selected start time | Soft detent click |

**Animation Controller**:
```typescript
interface AnimationEvent {
  name: 'open' | 'stride' | 'plant' | 'release' | 'bounce' | 
        'stance' | 'contact' | 'follow' | 'flight' | 'rope' | 
        'six' | 'handoff' | 'settle';
  time: number;  // seconds from start
  camera?: CameraPosition;
  sound?: AudioCue;
}

const DELIVERY_TIMELINE: AnimationEvent[] = [/* ... */];
```

**Production paths**:

1. **Primary: Pre-rendered video**
   - Blender animation: rigged bowler & batter, cricket ball with seam, 22-yard pitch
   - Render 1920×1080 @ 24fps, H.264 with separate audio stems
   - Muted autoplay, synchronized audio on opt-in
   - Portrait crop: 1080×1920 for mobile (preserve head, blade, bounce, rope)

2. **Fallback: Three.js realtime**
   - Load GLB models (bowler, batter, ball, pitch, stadium)
   - Keyframe-driven poses, camera cuts at named events
   - Contact constraint solver for ball trajectory
   - Lower poly count, stylized illustration aesthetic

3. **Reduced motion: Static poster**
   - Composed still: batter follow-through at contact
   - Ball mid-flight, "SIX" visible, stadium under lights
   - Instant load into planner, no animation

#### Audio System

```typescript
interface AudioController {
  unlock(): void;              // Resume context from gesture
  play(cue: AudioCue): void;   // Schedule sound at current time
  sync(videoTime: number): void; // Resync to video clock
  mute(): void;
  unmute(): void;
  cleanup(): void;
}

interface AudioCue {
  id: string;
  url: string;
  time: number;      // Event time in seconds
  volume: number;
  fadeIn?: number;
  fadeOut?: number;
}

const AUDIO_CUES: AudioCue[] = [
  { id: 'crowd_bed', url: '/audio/crowd-bed.mp3', time: 0, volume: 0.6 },
  { id: 'boot_1', url: '/audio/boot-thud.mp3', time: 0.90, volume: 0.8 },
  { id: 'boot_2', url: '/audio/boot-thud.mp3', time: 1.20, volume: 0.85 },
  { id: 'bat_crack', url: '/audio/bat-contact.mp3', time: 2.20, volume: 1.0 },
  { id: 'crowd_swell', url: '/audio/crowd-cheer.mp3', time: 2.75, volume: 0.9 },
  { id: 'detent', url: '/audio/soft-click.mp3', time: 4.60, volume: 0.4 },
];
```

**Behavior**:
- First visit: show "Enable sound" button, visuals play muted
- After unlock: play from current time, dropping past cues
- Skip/mute during playback: fade tail, cancel queued sounds
- "Replay intro with sound": available from Help menu after entry
- Persist mute preference across session

#### State Machine

```typescript
type IntroState = 
  | 'checking_eligibility'
  | 'preparing'          // Loading video/assets
  | 'playing'            // Animation running
  | 'skipped'            // User skipped
  | 'completed'          // Finished naturally
  | 'ready';             // Entered planner

const isEligible = (): boolean => {
  // Skip if reduced motion
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  // Skip if shared link entry
  if (window.location.pathname.startsWith('/p/')) return false;
  // Skip if seen this session
  if (sessionStorage.getItem('co_intro_seen_v1') === '1') return false;
  // Skip if localStorage says seen (versioned)
  try {
    if (localStorage.getItem('co_intro_seen_v1') === '1') return false;
  } catch {}
  return true;
};
```

**Watchdog timer**: If no playable frame within 1.5–2 seconds, use static poster and proceed to ready.

**Skip handling**:
- Button, Escape key, or timeout during preparation/playback
- Idempotent exit: cleanup audio, cancel timers, write flag, transition to ready
- Restore keyboard focus to planner
- Background controls inert while intro owns focus

#### Handoff Animation

Final transition (`handoff` → `settle`, 4.05–4.60s):

1. Camera follows ball's seam as it rotates
2. Seam's curved stitching flattens into two white crease lines
3. Lines stretch horizontally to become the time rail
4. Ball-sized circular marker appears and settles at selected start time
5. Background cross-fades from stadium sky to time-of-day lighting for selected hour
6. Stadium artwork fades up in planner layout behind marker

**Technical approach**:
- Measure `StartTimeControl` rail position after layout stabilizes
- Use screen coordinates to position final ball
- If marker is offscreen, use start-time readout as destination
- Transition via CSS transform + opacity, or shader-based morph
- Never auto-scroll page to complete the trick

### Time-of-Day Lighting System

**Lighting states** mapped to start time:

| Time Range | Preset | Description | Colors |
|------------|--------|-------------|---------|
| 05:00–08:00 | Dawn nets | Warm side light, long shadows | Amber rim (#FFB366), cool sky (#4A6B8A) |
| 08:01–12:00 | Morning | Clear overhead, short shadows | Bright white (#F4F7F2), soft blue sky (#87CEEB) |
| 12:01–17:00 | Afternoon | High sun, minimal shadow | Neutral white, pale blue-grey (#B0C4DE) |
| 17:01–21:00 | Floodlights | Cool stadium lights, rim glow | Cool white (#E0E8F0), deep blue (#1B2838) |

**Implementation**:
```typescript
interface LightingState {
  rimColor: string;
  ambientColor: string;
  skyGradient: [string, string];
  shadowIntensity: number;
  hazeDirection: number;  // Wind from, degrees
}

function getLightingForTime(startMinute: number): LightingState {
  const hour = startMinute / 60;
  if (hour <= 8) return DAWN_LIGHTING;
  if (hour <= 12) return MORNING_LIGHTING;
  if (hour <= 17) return AFTERNOON_LIGHTING;
  return FLOODLIGHT_LIGHTING;
}
```

**Applied to**:
- Stadium artwork layers (foreground batter, background stands)
- 3D ball marker on time rail (subtle rim light)
- HazeStage particles (direction + subtle tint)
- Hero section gradient backdrop

**Interpolation**: Gentle lerp between adjacent states for custom times (e.g., 11:30 blends morning → afternoon).

### Hero Section & Time Control

#### Layout (Desktop ~1440×900)

```
┌─────────────────────────────────────────────────────────────────┐
│ CLEAR OVER    Plan  Drills  Evidence  Share    Sound  Help  Reset│
├─────────────────────────────────────────────────────────────────┤
│ BENGALURU · IST    [Ground ▾]  [Practice date ▾]   Recorded/CAMS│
│                                                                   │
│ Same training.                    ┌───────────────────────────┐ │
│ Cleaner hour.                     │  Stadium Artwork          │ │
│                                   │  Batter in follow-through │ │
│ 14:00 IST          120 min       │  Bat crosses frame        │ │
│ 340.3 µg           Quick          │  Afternoon lighting       │ │
│ Estimated PM2.5 inhalation        │  Layered parallax         │ │
│ Using starting concentration      └───────────────────────────┘ │
│                                                                   │
│ ◉────●──────────────────────────────────────────────────────    │
│ │    └─ Ball marker at 14:00                                     │
│ └─ Day profile curve (0–24h)                                     │
│                                                                   │
│ ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│ │ 6 AM     │ │ 10 AM    │ │ 2 PM ★   │ │ 6 PM             │   │
│ │ Dawn nets│ │ Morning  │ │ Afternoon│ │ Floodlights      │   │
│ │ 676.6 µg │ │ 489.2 µg │ │ 340.3 µg │ │ 512.8 µg         │   │
│ │ +98.7%   │ │ +43.7%   │ │ LOWEST   │ │ +50.6%           │   │
│ └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │
│                                                                   │
│ At 2 PM, estimated inhalation is lowest among these times.       │
│ — Captain's brief (verified rewrite if available)                │
│                                                                   │
│ [ Replay a recorded rise ]                                       │
└─────────────────────────────────────────────────────────────────┘
```

#### Key Elements

**Typography hierarchy**:
- Brand: Barlow Condensed 800, 24px
- Tagline: Space Grotesk 600, 18px
- Selected time: Barlow Condensed 700, 64–100px fluid
- Estimated mass: Barlow Condensed 800, 64–100px fluid, with 32px "µg" unit
- Duration/mode: Space Grotesk 500, 20px
- Body: Space Grotesk 400, 16px
- Data labels: JetBrains Mono 500, 14px, tabular-nums

**Color palette**:
- Ink: `#060A0E` (backgrounds, text)
- Chalk: `#F4F7F2` (primary text, contrast)
- Lime: `#C8FF3D` (interactive focus, selection)
- Stadium rim: `#4A6B8A` (depth, shadows)
- Grass: `#2D5016`, `#3A6B1E` (pitch artwork)
- Willow: `#C19A6B` (bat, warm accent)
- Seam: `#F4F7F2` (ball stitching, rail marker)

**Ball rail marker** (3D interactive):
- WebGL canvas positioned absolutely over native `<input type="range">`
- Stitched cricket ball (512 tri), rotating on start-time change
- Rotation speed: ~1 full rotation per 30-minute change
- Ease to rest with damping (gsap or CSS)
- Rim light matches time-of-day lighting state
- Contact shadow on rail

**Comparison windows** (scorecard style):
- 2×2 grid on desktop, stacked on mobile
- Each window: preset label, start time, mass, comparison delta
- Selected state: lime accent border, "SELECTED" badge
- Lowest state: "★ LOWEST" badge, bold value
- Both can be true: "★ SELECTED · LOWEST"
- Inactive states: subtle border, reduced opacity
- Never claim lowest preset is lowest time of entire day

#### Stadium Artwork

**Layers**:
1. **Background gradient**: Time-of-day sky (vertical gradient)
2. **Far stands**: Silhouette of stadium seating, Bengaluru-inspired skyline
3. **Sight screen**: Matte white panel behind batter
4. **Pitch**: Worn practice strip with crease lines
5. **Batter foreground**: Follow-through pose, bat crosses decorative frame
6. **Lighting overlay**: Rim lights, lens flare suggestion (subtle)

**Responsive behavior**:
- Desktop: Full artwork visible, asymmetric composition
- Tablet: Compress stands before shrinking batter
- Mobile: Portrait crop focusing on upper body, bat, partial stadium

**Parallax effect** (subtle):
- On pointer move (desktop only), far stands shift -2px, batter +1px
- Creates depth illusion
- Disabled on touch, reduced motion
- Retired when hero leaves viewport

**Production**:
- Original illustration or Blender render
- Separate layer PNGs with alpha
- Optimized WebP with JPEG fallback
- Max dimensions: 1920×1080 desktop, 1080×1920 mobile crop

### Recorded Rise Replay Component (`RecordedRiseReplay`)

Supersedes legacy `ExposureTimeline` as broadcast worm chart.

#### Dual-Curve Animation

**Data structure**:
```typescript
interface ReplayData {
  quickCurve: TimelinePoint[];   // Quick mode cumulative mass
  hourlyCurve: TimelinePoint[];  // Hourly mode cumulative mass
  drills: DrillSegment[];        // Current drill at each point
  startTime: string;             // IST clock time
  totalDuration: number;         // minutes
}

interface TimelinePoint {
  minute: number;        // 0–120
  cumulativeMass: number; // µg
  pm25: number;          // µg/m³ at this minute
  drill: string;         // 'warmup' | 'running' | 'batting' | 'fielding'
}
```

**Replay sequence**:
1. User clicks "Replay a recorded rise"
2. Chart axes draw in (200ms)
3. Both curves animate from origin simultaneously
4. Seam-shaped marker travels along hourly curve
5. Readout shows: IST time, current drill, PM2.5, cumulative mass
6. Curves diverge visibly where hourly data rises
7. Animation completes at session end (~6–10 seconds for 120min session)
8. Final state persists: both curves, final values, comparison delta

**Visual treatment**:
- Hourly curve: Solid chalk line, 3px
- Quick curve: Dashed chalk line, 2px, `stroke-dasharray: 8 4`
- Axes: Ink, 1px, clearly labeled units
- Marker: Stitched seam circle, 16px diameter, travels along hourly
- Readout: Floating card, follows marker with offset
- Background: Subtle pitch texture or net shadow

**Interaction**:
- Pause/resume button
- Scrub handle to jump to specific minute
- Keyboard: Space = pause, Arrow = step minute
- Hover on curve: show value at that point
- Accessible data table below chart

**Example case** (St. John's Grounds, 8 Nov 2026, 18:00 IST):
- Quick estimate: **260.0 µg** (flat line from 50.25 µg/m³)
- Hourly estimate: **589.3 µg** (follows 50.25 → 91 → 225.5 µg/m³)
- Difference: **329.3 µg** (shown as "Hour-by-hour method: +329.3 µg vs Quick")
- Commentary: "The hourly reading rose from 50.25 to 225.5 µg/m³ during this session. Using the starting concentration alone gives 260.0 µg. Following the hourly curve gives 589.3 µg—a difference of 329.3 µg for the same training load."

**Edge cases**:
- Hourly ≈ Quick: "Estimates differ by at most 10% of Quick"
- Hourly < Quick (rare): "Concentration fell during the session"
- No rise: "Concentration remained stable" (adjust commentary)

### Training Lineup Component (`ScheduleStudio`)

Unified former `TrainingEditor` + `ExposureByActivity` into batting-order metaphor.

#### Layout

```
Training Lineup                                      Total: 120 min

┌──────────────────────────────────────────────────────────────┐
│  1  🔥 Warm-up          15 min  [-] [+]       18.2 µg  (5%)  │
│  2  👟 Running          30 min  [-] [+]       102.1 µg (30%) │
│  3  🏏 Batting          45 min  [-] [+]       153.0 µg (45%) │
│  4  🧤 Fielding         30 min  [-] [+]       68.0 µg  (20%) │
└──────────────────────────────────────────────────────────────┘
      ↕ Drag to reorder                   Estimated contribution

[≡] Keep warm-up first
[✨] Find better order    [ Apply new order ]    [⎌ Undo]
```

**Behavior**:
- Each row: position number, icon, drill name, minutes, stepper, estimated mass, percentage
- Drag handle (≡) on left for reordering via DnD Kit
- Keyboard: Arrow + Modifier to move up/down
- "Move earlier" / "Move later" buttons for accessibility
- Live update: changing minutes updates estimate immediately
- Reordering updates estimates and percentage breakdown
- "Keep warm-up first" checkbox: locks position 1

**Optimizer integration** (`ScheduleStudio`):
- "Find better order" → runs existing optimizer
- Shows before/after comparison:
  ```
  Current order:  Warmup → Running → Batting → Fielding  |  340.3 µg
  Proposed:       Warmup → Fielding → Batting → Running  |  318.7 µg
                                                            -21.6 µg
  ```
- "Apply new order" → updates drill order
- "Undo" → reverts to previous order
- If no improvement: "No better arrangement found for this time"
- Keep drill minutes fixed during optimization

**Visual polish**:
- Lifted chip: subtle shadow (0 2px 8px rgba(6,10,14,0.2))
- Drop zone: lime dashed border
- Animate other chips into new slots (200ms, ease-out, once only)
- Selected row: lime accent border on focus

### Evidence & Export Components

#### Pitch Report Section

Group existing components:
- `Weather` - Temperature, humidity, wind
- `EnvironmentMap` - Monitor locations with actual geometry
- `EvidencePanel` - Observation times and sources
- `Alerts` - Rise notifications, stale data warnings
- `UncertaintyBand` - Scenario envelope
- `ModelCheck` - LightGBM comparison (supported dates only)
- `HowItsCalculated` - Breathing rates, methodology

**Improvements**:
- Subsection headers with single short crease wipe reveal
- Map source highlights matching evidence note (via `setMapHighlight`)
- Schematic map style with clear attribution
- "Pitch Report" header with net shadow separator
- Readable two-column layout on wide screens, stack on mobile

#### Perforated Ticket Component

**Design**:
```
╔═══════════════════════════════════════════════════╗
║  CLEAR OVER                                       ║
║  ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄ ║
║                                                   ║
║            340.3 µg                               ║
║         Estimated PM2.5                           ║
║                                                   ║
║  St. John's Grounds, Bengaluru                    ║
║  21 November 2026                                 ║
║  14:00 IST  •  120 minutes  •  Quick mode         ║
║                                                   ║
║  Recorded data from Silk Board KSPCB (1.3 km)    ║
║                                                   ║
║  ⚠ Illustrative breathing rates. Station reading ║
║     may differ from pitch conditions.             ║
║                                                   ║
║  ┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄ ║
║  #CO-2026-11-21-1400                              ║
╚═══════════════════════════════════════════════════╝
```

**Elements**:
- Double crease line border (mimics cricket pitch creases)
- Perforated separation line (CSS `border-image` or SVG)
- Hero number: Estimated mass, Barlow Condensed 800, 72px
- Metadata: Ground, date, time, duration, mode
- Source attribution: Monitor name, distance, data type
- Caveat: Short warning about limitations
- Reference code: Plan ID for sharing

**Interaction**:
- **Velocity tilt**: On pointer move, calculate smoothed velocity, tilt card ±4° max
  ```typescript
  const tilt = Math.atan2(velocityY, velocityX) * (180 / Math.PI);
  const magnitude = Math.min(Math.sqrt(vx² + vy²) / 100, 1);
  const angle = magnitude * 4; // degrees
  ```
- Reset on pointer leave, blur, tab hide
- Disabled on touch and reduced motion
- Figures remain readable throughout

**Export**:
- Preview matches download
- 1200×630 PNG via canvas or server endpoint
- Wait for web fonts to load before rendering
- Test long text, high values, offline mode
- Keep images local (no external URLs in export)

### Microinteractions

#### Toggle Squash (ModeToggle)

```typescript
// Quick ⇄ Hour-by-hour
// Compress thumb 10% along travel axis during transition
// Duration: 65–85ms squash, 220ms total travel
```

**States**:
- Off: `transform: translateX(0)`
- Squash: `transform: translateX(20px) scaleX(0.9)`
- On: `transform: translateX(40px) scaleX(1)`

**Implementation**: CSS transition with custom timing function, or GSAP timeline.

#### Hold to Confirm

Existing component for discarding edits. Keep current behavior:
- Hold for ~700ms, fill seam/crease progress indicator
- Confirm on completion
- Cancel on release, pointer exit, blur, Escape
- Provide explicit Confirm/Cancel alternative (accessibility)
- Never gate normal navigation or reversible actions

#### Magnetic Buttons

Large primary actions (optimizer, download):
- Inner face shifts 3–5px toward fine pointer
- Hit area, text bounds, focus ring remain stable
- Gentle ease in/out
- Disabled on touch, keyboard focus, reduced motion

**Implementation**:
```typescript
const handlePointerMove = (e: PointerEvent, rect: DOMRect) => {
  if (e.pointerType !== 'mouse') return;
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const deltaX = (e.clientX - centerX) / rect.width;
  const deltaY = (e.clientY - centerY) / rect.height;
  setOffset({ x: deltaX * 4, y: deltaY * 4 });
};
```

#### Seam Ring Cursor

Replace position-only tilt with seam-ring trail:
- Small white circle (outer: 24px, inner: 20px)
- Lightly trailing outer stroke with motion blur suggestion
- Expand on interactive element hover (32px)
- Suppress over text, form controls, charts, dragging
- Fixed pointer-transparent layer, update via CSS custom properties
- Max one paint per animation frame

```css
.seam-cursor {
  width: 24px;
  height: 24px;
  border: 2px solid rgba(244, 247, 242, 0.6);
  border-radius: 50%;
  pointer-events: none;
  position: fixed;
  transform: translate(var(--cursor-x), var(--cursor-y));
  transition: width 150ms, height 150ms;
}
```

#### Additional Microinteractions

**Tap pill glide** (`StartTimeControl` presets):
- Shared background slides to selected option
- Translate + resize in 180–240ms
- Fade out at custom times
- Short crossfade if presets wrap across rows

**Skeleton handoff** (shared plan loading):
- Reserve final score/plot geometry
- Faint crease lines, low-contrast light sweep
- Replace with data in 120–180ms
- Show only after brief delay (avoid flash)
- Use `aria-busy` and polite status announcement

**Button to progress** (`SaveShare`):
- "Save plan" → "Saving…" with traveling seam → "Link ready"
- Stable button width throughout
- On failure: restore action, preserve plan
- Avoid artificial delay on instant work

## Data Models

### Intro Session State

```typescript
interface IntroSessionState {
  seen: boolean;              // localStorage: 'co_intro_seen_v1'
  skipped: boolean;           // User manually skipped
  soundEnabled: boolean;      // Audio unlocked by user
  reducedMotion: boolean;     // prefers-reduced-motion
  currentState: IntroState;   // State machine position
}

type IntroState = 
  | 'checking_eligibility'
  | 'preparing'
  | 'playing'
  | 'skipped'
  | 'completed'
  | 'ready';
```

### Lighting State

```typescript
interface LightingState {
  preset: 'dawn' | 'morning' | 'afternoon' | 'floodlights';
  rimColor: string;           // Hex color for rim light
  ambientColor: string;       // Hex for ambient/fill
  skyGradient: [string, string]; // [top, bottom]
  shadowIntensity: number;    // 0–1
  hazeDirection: number;      // Wind from, degrees
  flareVisible: boolean;      // Lens flare suggestion
}

function deriveLight(startMinute: number): LightingState;
```

### Replay State

```typescript
interface ReplayState {
  active: boolean;
  currentMinute: number;      // 0–duration
  paused: boolean;
  speed: number;              // 1.0 = realtime, 2.0 = 2x
  quickCurve: TimelinePoint[];
  hourlyCurve: TimelinePoint[];
  markerPosition: { x: number; y: number }; // Screen coords
}

interface TimelinePoint {
  minute: number;
  cumulativeMass: number;     // µg
  pm25: number;               // µg/m³
  drill: 'warmup' | 'running' | 'batting' | 'fielding';
}
```

### Existing Models (Preserved)

- `Plan` - Ground, date, startMinute, minutes, order
- `Day` - Date, kind (recorded/forecast), sites
- `Site` - Ground ID, PM2.5 series, weather
- `SimulationResult` - Total mass, timeline, activity breakdown
- `ComparisonWindow` - Start, mass, delta, rank

## Error Handling

### Opening Sequence Failures

| Failure | Recovery |
|---------|----------|
| Video decode error | Fall back to Three.js realtime |
| Three.js unsupported | Use static poster |
| Asset load timeout (>2s) | Show poster, proceed to ready |
| Audio context blocked | Continue muted, offer "Enable sound" |
| Skip during load | Cancel pending loads, cleanup, proceed |
| Reduced motion detected | Skip intro, use static poster |

### 3D Rendering Issues

| Issue | Mitigation |
|-------|------------|
| WebGL unavailable | Render 2D ball marker on time rail (CSS) |
| Performance <30fps | Reduce particle count, disable parallax |
| Memory pressure | Dispose unused geometries, lower texture resolution |
| Mobile overheating | Detect via performance.now() deltas, downgrade effects |

### Data & API Errors

Preserve existing error handling:
- API unavailable → Use bundled data, show offline indicator
- Forecast refresh failure → Keep stale data, show alert
- Shared plan 404 → Clear error message, preserve user's plan
- Invalid plan parameters → Clamp to valid ranges, show warning

### User Recovery

- **Reset plan** button in header → Returns to defaults
- **Undo** in optimizer and editor → Reverts last change
- **Replay intro** in Help menu → Manual replay (once per request)
- **Clear error boundary** → App-level recovery UI

## Testing Strategy

### Unit Tests (Vitest + Testing Library)

**New test suites**:
- `AudioController.test.ts` - Unlock, sync, fade/dispose, autoplay rejection
- `lightingStates.test.ts` - `deriveLight()` and transition interpolation across all time ranges
- `ClearOver.test.tsx` - Replay timeline/interpolation, `CompareWindows`, `HoldButton`, intro eligibility
- `BallRailMarker.test.tsx` - Async initialization, post-visibility redraw, resize, settlement, context loss
- `SaveShare.test.tsx` - Export data formatting, save states, retry, velocity tilt
- `DeliveryAnimation.test.tsx` - Video playback, watchdog fallback, slow-network skip, cleanup
- `CursorEffects.test.tsx` - Fine-pointer movement, reduced-motion disable, listener cleanup
- `HeaderMotion.test.tsx` - Header persistent sound toggle & session motion override

**Enhanced existing tests**:
- `AppShell.test.tsx` - Initial stadium lighting and rail boundary behavior
- `App.test.tsx` - Offline flows, recorded replay, reset, optimizer apply/undo
- `ModeToggle.test.tsx` - Squash animation, rapid interaction, reduced-motion override
- (Note: `CompareWindows` and `StartTimeControl` behaviors are covered across `ClearOver.test.tsx`, `e2e/clear-over.spec.ts`, and `e2e/rail.spec.ts` rather than separate standalone unit files.)

**Mocking strategy**:
- Mock media elements (video, audio) with controllable state
- Mock WebGL context for 3D components
- Mock matchMedia for reduced motion
- Use fake timers for animation tests

### Integration Tests (Playwright)

**Acceptance cases**:

1. **First visit**
   - Intro plays once, skippable via button/Escape
   - Sound opt-in flow, muted by default
   - Handoff to planner, correct focus restoration
   - Return visit skips intro

2. **Default plan**
   - Reset → St. John's, 21 Nov 2026, 14:00, Quick, default drills
   - Verify estimate matches fixture: 340.3 µg

3. **Recorded rise replay**
   - Load defaults, click "Replay a recorded rise"
   - Both curves animate from origin
   - Verify 589.3 µg (hourly) vs 260.0 µg (quick)
   - Captain's brief mentions rise

4. **Time control**
   - Scrub ball marker, verify estimate updates
   - Try presets (6AM, 10AM, 2PM, 6PM)
   - Verify lighting changes with time
   - Check disabled times (past midnight; for a 120min plan 22:00 is valid and 22:05+ is disabled)

5. **Training lineup**
   - Reorder drills via drag, keyboard, Move buttons
   - Change minutes, verify estimate updates
   - Run optimizer, apply/undo proposal
   - Verify "Keep warm-up first" lock

6. **Export**
   - Save plan, copy link
   - Download PNG, verify content
   - Open shared link, verify original readings preserved
   - Test offline export (bundled data only)

7. **Responsive & accessibility**
   - Test 360×800, 390×844, 768×1024, 1280×720, 1440×900
   - Keyboard-only navigation
   - Reduced motion → static poster, no animations
   - Screen reader announces state changes
   - Touch targets ≥44px

8. **Motion & effects**
   - Toggle squash on mode switch
   - Seam cursor trail on fine pointer
   - Magnetic buttons on hover
   - Velocity tilt on ticket
   - Parallax on hero artwork
   - Respect reduced motion throughout

### Performance Tests

**Metrics to measure**:
- Initial JS bundle size (target: minimal increase)
- Video file size: desktop (~2MB), mobile (~2MB portrait crop)
- Poster image size: <200KB
- Time to first frame: <100ms
- Time to interactive: <2s
- Frame rate during intro: 24fps (video) or 60fps (realtime)
- Frame rate during scrubbing: >30fps
- Memory usage: <100MB increase on mobile

**Profiling**:
- Chrome DevTools Performance tab
- Lighthouse audit (accessibility, performance, best practices)
- Network throttling (Slow 3G, Fast 3G)
- CPU throttling (4x slowdown)

**Optimization targets**:
- Lazy load 3D libs (Three.js, R3F) with dynamic imports
- Code-split intro assets from planner
- Reuse Vite data split points
- Dispose geometries/textures on cleanup
- Render 3D on demand when at rest
- Limit particles and blur on low-end devices

### Browser Matrix

| Browser | Version | Devices | Notes |
|---------|---------|---------|-------|
| Chrome | Latest | Desktop, Android | Primary target |
| Safari | Latest | macOS, iOS | Test autoplay, audio unlock |
| Firefox | Latest | Desktop | Test WebGL compatibility |
| Edge | Latest | Desktop | Chromium-based |

**Fallback verification**:
- Video decode failure → Three.js works
- WebGL unavailable → 2D ball marker works
- Reduced motion → Static poster loads
- Blocked autoplay → Intro skips gracefully

## Performance Considerations

### Bundle Optimization

- **Code splitting**:
  - Intro assets: `OpeningSequence/` + video/audio → lazy chunk
  - Three.js (if used): dynamic import, load only when needed
  - Existing Vite splits: forecast data, components

- **Asset optimization**:
  - Video: H.264 High profile, CRF 23, 1920×1080 @ 24fps, ~2MB
  - Audio: MP3 128kbps mono (crowd), 192kbps stereo (effects), ~200KB total
  - Images: WebP primary, JPEG fallback, responsive srcset
  - Fonts: Subset to used glyphs, preload critical

### Rendering Performance

**3D scene**:
- Dispose geometries, materials, textures on unmount
- Render on demand when marker at rest
- Use `requestAnimationFrame` for position updates
- Limit ball geometry: 512 triangles max
- Reuse shader materials

**Animations**:
- Use CSS transitions for simple state changes
- Use GSAP only for complex timelines (intro, replay)
- Revert GSAP animations on cleanup
- Avoid React state updates in animation loops
- Use transform/opacity for GPU acceleration

**Particles** (HazeStage):
- Reduce count on mobile (<50 particles)
- Use instanced rendering if Three.js
- Stop offscreen effects
- Throttle during user interaction

### Memory Management

- **Intro lifecycle**: Create → Play → Cleanup → Dispose
- Cancel pending video/audio loads on skip
- Remove event listeners on unmount
- Clear timers, tweens, observers
- Dispose Three.js scene, renderer, camera on exit

## Accessibility

### Keyboard Navigation

- Intro: Escape to skip, Tab to "Skip intro" button
- Planner: Logical tab order through sections
- Time rail: Arrow keys to adjust, Home/End for min/max
- Presets: Arrow keys, Enter/Space to select
- Drill reorder: Arrow+Modifier to move, Enter to drop
- Replay: Space to pause, Arrow to scrub

### Screen Reader Support

- **Intro**: Announce "Opening sequence playing" (polite), provide Skip button with clear label
- **Hero**: "2 PM IST, 340.3 micrograms estimated PM2.5 inhalation"
- **Time rail**: `role="slider"`, `aria-valuetext="14:00 IST, 340.3 micrograms"`
- **Comparison windows**: "2 PM selected, lowest of these times, 340.3 micrograms"
- **Replay**: `aria-live="polite"` region for current state, data table as alternative
- **Charts**: Accessible data table below, axis labels with `aria-label`

### Reduced Motion

- Detect `prefers-reduced-motion: reduce` in CSS and JS
- Skip intro animation entirely
- Use static poster for hero artwork
- Instant state changes (no squash, glide, tilt)
- Disable seam cursor, parallax, particles
- Keep functional controls and data intact
- Provide "Enable motion" toggle for session override

### Color & Contrast

- Maintain 4.5:1 contrast for body text
- Maintain 3:1 contrast for large text (hero numbers)
- Never rely on color alone: combine with text, shape, icon
- Test all lighting states for readability
- Provide text labels for selected/lowest states
- Keep focus rings visible (lime accent, 2px solid)

### Touch Targets

- Minimum 44×44px for buttons, controls
- Adequate spacing between interactive elements
- Provide "Move earlier/later" buttons as drag alternative
- Stepper buttons easily tappable
- Skip intro button prominently sized

## Dependencies

### New Dependencies (Candidates)

**3D Rendering**:
- `three` ^0.170.0 (direct Three.js)
- OR `@react-three/fiber` ^8.x + `@react-three/drei` ^9.x (React wrapper, R18-compatible)
- Choose based on complexity: Direct Three.js for simple ball marker, R3F for full realtime delivery

**Animation** (if not already present):
- `gsap` ^3.12.0 - For intro timeline, complex microinteractions
- MIT license, check if already installed via skills

**Audio**:
- Native Web Audio API (no dependency)
- Fallback: HTML5 `<audio>` elements

**Video**:
- Native HTML5 `<video>` (no dependency)

### Existing Dependencies (Preserved)

- `react` ^18.3.1
- `react-dom` ^18.3.1
- `@dnd-kit/*` - Drag and drop for drill reordering
- `@fontsource/*` - Typography (Barlow Condensed, Space Grotesk, JetBrains Mono)
- `@cleanair/core`, `@cleanair/contracts`, `@cleanair/forecast` - Domain logic

### Dev Dependencies

- `vite` - Build tool, code splitting
- `typescript` - Type safety
- `vitest`, `@testing-library/react` - Unit tests
- `@playwright/test` - E2E tests (if not present, add)

## Implementation Phases

### Phase 1: Foundation (Days 1–2)

1. Create component structure:
   - `OpeningSequence/` with state machine
   - `TimeOfDayLighting/` context provider
   - Enhance `AppShell` with intro lifecycle

2. Build static poster version:
   - Composed still image: batter follow-through, ball, stadium
   - Instant load, no animation
   - Test as reduced-motion fallback

3. Implement lighting system:
   - Derive lighting from startMinute
   - Apply to hero gradient, artwork tints
   - Test time transitions

**Deliverable**: App loads with static hero, lighting changes on time scrub

### Phase 2: Opening Sequence (Days 3–5)

1. **If Blender available**:
   - Model cricket pitch, ball, bowler, batter
   - Rig and animate delivery timeline
   - Render 1920×1080 @ 24fps + mobile crop
   - Export H.264 video with separate audio stems

2. **If Blender unavailable**:
   - Implement Three.js delivery with GLB models
   - Or stylized 2D animation with layered SVG/Canvas
   - Keyframe-driven, event-based timeline

3. Build intro controller:
   - Eligibility check, session storage
   - Autoplay (muted), skip handling, watchdog timer
   - Handoff animation to time rail

4. Audio system:
   - Load stems, schedule cues to video clock
   - Opt-in flow, mute/unmute, replay
   - Cleanup on skip/unmount

**Deliverable**: Full intro sequence plays on first visit, hands off to planner

### Phase 3: Hero & Controls (Days 6–8)

1. Stadium artwork:
   - Original illustration or Blender render
   - Layered PNGs (stands, pitch, batter, lighting)
   - Responsive crops, parallax effect

2. 3D ball marker:
   - Three.js scene on time rail
   - Rotating ball with seam, rim light
   - Rotation driven by startMinute change

3. Hero layout:
   - Large fluid typography for selected time and mass
   - Hero KPI numbers (`.numbers` in `AppShell`), integrated presets
   - Responsive mobile layout

4. Comparison scorecard:
   - Restructure CompareWindows as 2×2 grid
   - Selected/lowest badges
   - Live updates on time change

**Deliverable**: Functional time control with 3D ball, lighting, comparisons

### Phase 4: Recorded Rise & Training (Days 9–11)

1. Recorded rise replay (`RecordedRiseReplay`):
   - Dual Quick/Hourly curves
   - Animated seam marker, floating readout
   - Pause/scrub/keyboard controls
   - Accessible data table

2. Training lineup (`ScheduleStudio`):
   - Unified lineup & optimizer (replaces legacy `TrainingEditor` + `ExposureByActivity`)
   - Lineup layout with live estimates
   - Drag reordering, optimizer integration

3. Evidence section:
   - Group Weather, Map, Evidence, Alerts
   - Subsection headers with reveals
   - Map source highlighting

**Deliverable**: Complete data story from time selection to drill optimization

### Phase 5: Export & Polish (Days 12–14)

1. Perforated ticket:
   - SaveShare redesign with cricket aesthetic
   - Velocity tilt interaction
   - PNG export with art-directed layout

2. Microinteractions:
   - Toggle squash, hold to confirm
   - Magnetic buttons, tap pill glide
   - Seam ring cursor

3. Performance optimization:
   - Lazy load 3D, code split intro
   - Dispose resources, render on demand
   - Optimize video/image sizes

4. Testing:
   - Run unit tests, fix regressions
   - Browser matrix testing
   - Accessibility audit
   - Performance profiling

**Deliverable**: Production-ready Clear Over experience

### Phase 6: QA & Handoff (Day 15)

1. Run full test suite:
   - `npm run typecheck`
   - `npm run build`
   - `npm test`
   - `npm run smoke`

2. Cross-browser testing:
   - Chrome, Safari, Firefox, Edge
   - Desktop and mobile devices

3. Document:
   - Update README with new features
   - Attribution for new assets
   - Known limitations

4. Capture deliverables:
   - Desktop/mobile screenshots
   - Screen recording of intro and replay
   - Performance metrics
   - Test results

**Deliverable**: Shipping-quality build with evidence of testing

## Validation & Acceptance

### Core Experience

- [x] Opening sequence plays on first eligible visit (verified in Chromium, Firefox, WebKit, Chrome, Edge E2E)
- [x] User can enable sound and replay intro (verified via intro opt-in, Header sound toggle, and Help modal replay)
- [x] Skip works at any point, recovers gracefully (verified in `clear-over.spec.ts` and `recovery.spec.ts`)
- [x] Reduced motion uses static poster, no animations (plus `"Enable motion"` session override verified in `HeaderMotion.test.tsx`)
- [x] Ball marker on time rail is interactive and responsive to time changes (verified in `rail.spec.ts`, `BallRailMarker.test.tsx`, and QA captures)
- [x] Lighting system updates with time selection (interpolated dawn/morning/afternoon/floodlights verified in `lightingStates.test.ts` and `AppShell.test.tsx`)
- [x] Comparison scorecard shows selected and lowest states correctly (verified in unit & E2E suites)

### Recorded Rise Replay

- [x] Dual curves animate from origin
- [x] Example case (St. John's, 8 Nov 2026, 18:00) shows 589.3 µg vs 260.0 µg
- [x] Commentary explains the difference
- [x] User can pause, scrub, and inspect values (desktop floating `.replay-readout` with `.marker-guide`, static accessible readout on <=767px & reduced motion)
- [x] Accessible data table available

### Training & Optimization

- [x] Drill reordering works via drag, keyboard, buttons
- [x] Minutes changes update estimates immediately
- [x] Optimizer produces valid proposals
- [x] Apply/undo works correctly
- [x] Warm-up lock prevents reordering first item

### Export & Sharing

- [x] Perforated ticket preview matches download (`SaveShare.tsx` + 1200×630 canvas export)
- [x] PNG export includes all required information (verified in E2E)
- [ ] Shared links work for 90 days (local save/reopen and 90-day TTL calculation verified in API tests/E2E; live AWS 90-day expiry undeployed)
- [x] Offline export available with bundled data

### Performance

- [x] Initial load <2s on broadband (`profile-final.json`: broadband firstPaint 1352 ms / plannerMounted 548 ms; return firstPaint 160 ms / plannerAvailable 525 ms)
- [x] Video/assets lazy loaded (dynamic chunks for `scene`, `three`, `model`, `snapshots`; 2G/save-data/slow-RTT guards skip video and WebGL)
- [x] 3D scene disposes resources on cleanup (verified in `BallRailMarker.test.tsx` & `rail.spec.ts`)
- [ ] Frame rate stable during interactions (`119–144 FPS` desktop/mobile; `slow` 0.4 Mbps + 4× CPU rail scrub improved `6.7 -> 25.1 FPS` (`p95: 70 ms`), still below 30 FPS target)
- [ ] Mobile performance acceptable on mid-range devices (physical mid-range mobile hardware untested; emulated mobile `139.3 FPS` rail, `slow` `25.1 FPS` rail)

### Accessibility

- [x] Keyboard navigation completes all flows
- [ ] Screen reader announces state changes (`role="status"`, `aria-live`, `aria-valuetext` verified in DOM/unit/E2E tests; physical **NVDA / VoiceOver** manual pass pending)
- [x] Focus visible and logical
- [x] Color contrast meets WCAG AA (`axe-core` 0 violations on desktop Chromium/Chrome/Edge and mobile `mobile-axe.json`)
- [x] Touch targets ≥44px
- [x] Reduced motion respected throughout (OS default + session-scoped `"Enable motion"` override)

### Browser Compatibility

- [ ] Chrome (latest) - Desktop, Android (`Desktop Chrome` verified; physical Android Chrome untested)
- [ ] Safari (latest) - macOS, iOS (`Playwright WebKit` desktop/mobile-viewport verified on Windows; physical macOS/iOS Safari untested)
- [x] Firefox (latest) - Desktop (verified via Playwright Firefox)
- [x] Edge (latest) - Desktop (verified via Playwright Edge channel)
- [x] Fallbacks work when features unavailable (`recovery.spec.ts`, `clear-over.spec.ts`)

## Known Limitations & Future Work

### Out of Scope

- Backend/API changes (calculation logic, storage, infrastructure)
- ML model retraining or new data sources
- Multi-language support
- Real-time collaborative planning
- Integration with external calendar/scheduling tools

### Potential Enhancements

- **Intro variations**: Alternate deliveries (spin, swing, yorker) on repeat visits
- **Audio mixing**: Spatial audio for 3D scene (ball passing left-right)
- **Advanced 3D**: Realtime shadows, post-processing effects
- **Custom presets**: User-saved favorite times
- **Share to social**: Pre-formatted tweet/post with ticket image
- **Comparison mode**: Side-by-side two full plans beyond A/B
- **Historical trends**: Week-over-week pattern visualization

### Technical Debt

- Monitor bundle size impact, may need further splitting
- Evaluate Three.js vs CSS for ball marker (complexity vs performance)
- Consider Web Workers for heavy timeline calculations
- Assess WebGPU for future 3D rendering (Safari support pending)

## Attribution & Licenses

### New Assets

All new creative assets (3D models, textures, audio, illustrations) must be:
- Locally created and owned by the project, OR
- Licensed for commercial use with proper attribution

Document in a manifest:
```json
{
  "assets": [
    {
      "file": "assets/delivery-sequence.mp4",
      "author": "[Author name]",
      "license": "Original work for Clear Over",
      "created": "2026-12-18"
    },
    {
      "file": "assets/audio/bat-crack.mp3",
      "source": "[Library name]",
      "license": "CC BY 4.0",
      "url": "[Source URL]"
    }
  ]
}
```

### Existing Attribution (Preserved)

From `docs/LICENSES_AND_ATTRIBUTION.md`:
- Air quality data: CPCB, KSPCB (India Open Data License)
- Forecasts: ECMWF CAMS (CC BY 4.0)
- Fonts: Fontsource (OFL-1.1)
- Libraries: React, Vite, DnD Kit (MIT)

### Publication Limits

Per existing docs:
- Recorded data: India Open Data License terms
- Forecasts: Attribution required for public distribution
- No warranty or medical clearance implied
- Illustrative breathing rates, not validated guidance

## Requirements Traceability

This design implements the following requirements from requirements.md:

- **Opening Sequence Component** validates Requirements 1.1-1.10 (Opening sequence playback, audio opt-in, skip handling, session tracking)
- **Time-of-Day Lighting System** validates Requirements 2.3-2.6 (Lighting states for dawn, morning, afternoon, floodlights)
- **Hero Section & Time Control** validates Requirements 2.1-2.10 (Time rail interaction, ball marker rotation, preset buttons)
- **Comparison Windows** validates Requirements 3.1-3.8 (Preset comparison display, selected/lowest badges, custom times)
- **Recorded Rise Replay Component** validates Requirements 4.1-4.12 (Dual-curve animation, marker tracking, pause/scrub controls, commentary)
- **Training Lineup Component** validates Requirements 5.1-5.13 (Drill display, reordering, optimizer, minute adjustments)
- **Perforated Ticket Component** validates Requirements 6.1-6.12 (Ticket design, velocity tilt, save/export, offline handling)
- **Microinteractions** validates Requirements 7.1-7.12 (Toggle squash, magnetic buttons, seam cursor, pill glide, hold to confirm)
- **Responsive Layout** (Architecture section) validates Requirements 8.1-8.10 (Breakpoints, mobile adaptation, sticky summary)
- **Accessibility** (dedicated section) validates Requirements 9.1-9.12 (Keyboard navigation, screen reader support, reduced motion, contrast)
- **Performance Considerations** (dedicated section) validates Requirements 10.1-10.12 (Load times, frame rates, lazy loading, memory management, fallbacks)
- **Error Handling** (dedicated section) validates Requirements 11.1-11.10 (Video/WebGL fallbacks, API unavailability, invalid parameters, error boundary)
- **Data Flow** (Architecture section) validates Requirements 12.1-12.7 (Plan storage, pinned readings, offline behavior, state restoration)

---

**Design document version**: 1.0  
**Last updated**: 2026-12-18  
**Status**: Initial draft for review
