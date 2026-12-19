# Clear Over | Running the Opus prompt and choosing plugins

## 1. Start with the prompt

The [full implementation prompt](CLEAR_OVER_OPUS_PROMPT.md) is ready to paste. It assumes Claude can read and edit this repository. For the shortest workflow, open Claude Code in `D:\Clean Air`, select Opus and invoke the included project skill. Enter the two commands separately.

```text
/model opus
/clear-over
```

The [project skill](../.claude/skills/clear-over/SKILL.md) reads the prompt when you invoke it. Running it asks Claude to **implement and test the redesign**. It is manual-only. You can narrow the assignment, for example with `/clear-over Review the 3D asset plan only. Make no edits.` See [Claude Code project skills](https://code.claude.com/docs/en/skills) and [model selection](https://code.claude.com/docs/en/model-config).

If the command is unavailable, start a new Claude Code session in the project or paste this instruction into a coding session with repository access.

> Read `docs/CLEAR_OVER_OPUS_PROMPT.md` from start to finish. Use it as the implementation brief for this repository. Build and test the redesign in `apps/web`. Start by checking the existing planner and available 3D assets. Continue through the visual review and verification steps. Keep the work local.

For a chat interface without repository access, paste the full prompt and provide the relevant project files through an environment you trust. The slash commands below are for Claude Code. Keep the repository and its data private as described in [the project’s attribution notes](LICENSES_AND_ATTRIBUTION.md).

## 2. Plugins I would use

Start with the first three. The other two serve specific troubleshooting needs. You can run the prompt without any of them. Install the ones you want **before** starting the implementation.

| Priority | Claude Code plugin | What to ask it to do here |
| --- | --- | --- |
| 1 | [Frontend Design](https://claude.com/marketplace/plugins/frontend-design) | Design the first usable frame and the scorecard. Review the screenshots for repeated panels, weak contrast, bad crops and generic styling. |
| 2 | [GreenSock’s official GSAP Skills](https://github.com/greensock/gsap-skills) | Use the timeline, React, ScrollTrigger and performance skills for the six, the seam-to-slider transition, scroll depth and effect cleanup. |
| 3 | [Playwright](https://claude.com/marketplace/plugins/playwright) | Open the app, operate the time slider and drill controls, verify both calculation modes, capture desktop and phone screenshots and check reduced motion. |
| Optional | [Context7](https://claude.com/marketplace/plugins/context7) | Check APIs and compatibility for the exact installed library versions. Limit lookups to public documentation. |
| Optional | [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) | Trace frame drops, large transfers, duplicate media loads and work that continues after the intro. Use a local test profile. Review its data collection settings before profiling private URLs. |

### Install inside Claude Code

Run the following one line at a time. The GreenSock marketplace command registers the source. The following command installs its skills. Skip the registration if that marketplace is already present.

```text
/plugin install frontend-design@claude-plugins-official
/plugin marketplace add greensock/gsap-skills
/plugin install gsap-skills@gsap-skills
/plugin install playwright@claude-plugins-official
```

For version lookup or profiling, add the relevant optional plugin.

```text
/plugin install context7@claude-plugins-official
/plugin install chrome-devtools-mcp@claude-plugins-official
```

Check the Installed section of `/plugin`. If needed, run `/reload-plugins` or start a new session. If a plugin is unavailable through your account or organization, skip it and use the fallback in the brief. Check the publisher and requested access when installing. The plugin names are listed in [Anthropic’s marketplace manifest](https://github.com/anthropics/claude-plugins-official/blob/main/.claude-plugin/marketplace.json) and [GreenSock’s manifest](https://github.com/greensock/gsap-skills/blob/main/.claude-plugin/marketplace.json). See [Anthropic’s installation guide](https://code.claude.com/docs/en/plugins/install) for installation scope and management.

## 3. What actually produces the visuals and audio

The plugins guide Claude and let it inspect results. The six still needs a modeled player, a convincing delivery, animation, lighting and sound. At review time I found no tracked player rigs, cricket film or effects recordings in this project. Prioritize getting the contact frame right before buying or installing anything else.

| Tool | Where it belongs | Recommendation |
| --- | --- | --- |
| [Blender](https://www.blender.org/features/animation/) | Art production | My first choice for the fixed opening. Rig two original players, keyframe the delivery, inspect the bat contact, render the film and extract matching poster frames. Keep the scene editable. |
| [Three.js and GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) | App runtime | Render a stitched ball and interactive depth in the planner. Can also render the full delivery when using real-time rigs. Load on demand. |
| [React Three Fiber](https://r3f.docs.pmnd.rs/getting-started/introduction) | Optional React integration | This app uses React 18. If Claude chooses Fiber, use its v8 line and check all peer dependencies. Direct Three.js is also suitable. |
| [GSAP React](https://github.com/greensock/react) and [ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) | App runtime | Coordinate the handoff, section reveals and art depth. The GSAP skills above teach Claude how to use these libraries. Add the runtime only for effects that benefit from it. |
| [glTF Transform](https://gltf-transform.dev/cli) | Optional asset preparation | Inspect and optimize heavy GLB assets. Recheck skinning, bat contact, textures and playback after compression. |
| [Web Audio and browser media](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay) | Browser runtime | Use a user gesture for sound and offer a full replay. Avoid relying on sound autoplay. A synchronized film mix or local audio cues can handle the opening. |
| [ElevenLabs Sound Effects](https://elevenlabs.io/sound-effects) | Optional sound production | Generate isolated effects if you lack clean recordings. Check usage rights for the intended release and the chosen plan. Store accepted clips locally. No generation service or API key is needed in the browser. |

Keep native CSS transitions, SVG charts, DnD Kit and the existing fonts. Let Opus select the smallest compatible package set after it inspects the project. Avoid adding several animation libraries for the same controls.

### Four ready-to-use sound prompts

Generate individual clips and trim silence before syncing. Keep the crowd separate so the impact stays clear. These prompts describe audio only.

**Run-up and plant**

> Low sideline microphone at a cricket pitch. Two fast, distinct spiked cricket shoes striking firm dry turf, then a short gritty front-foot plant at the crease. Tight natural transients, about one second. Isolated footsteps, no music, speech or crowd.

**Pitch bounce**

> One hard stitched leather cricket ball pitching on compact dry clay, a short earthy tick with a tiny dusty tail, close microphone, under half a second. Single impact only. No bat, crowd, cartoon bounce or echo.

**Bat contact**

> A single clean sweet-spot strike of a leather cricket ball against an English willow cricket bat. Crisp dry woody crack with a warm short body and a faint outdoor reflection. Close broadcast effects mic, under one second. No crowd, metal ping, gunshot, extra hits or commentary.

**Six over long-on**

> Wide open-air night cricket stadium, restrained crowd anticipation rising into a spontaneous warm roar as a lofted shot clears the rope, a few distant claps, natural short decay, about three seconds. No intelligible words, horns, music or bat sound.

### A quick way to judge the result

Watch once muted. Can you see the release, bounce, strike and clearance without the word SIX? Then replay with sound and check that the wooden crack lands on contact. Finally, drag the marker between 6 AM and 2 PM and check that the estimate changes while 120 minutes stays fixed. If any of these fail, spend the next iteration there.

## 4. Follow-up prompts for a second pass

**Cinematic polish**

> Capture the release, bounce, three consecutive frames around contact, boundary clearance and final time-marker handoff at desktop and phone widths. Inspect the grip, front foot, contact point, outgoing arc, rope and sound timing. Fix any discontinuities. Show the corrected frames. Leave calculation behavior unchanged.

**Design critique**

> Inspect the planner at 390 × 844 and 1280 × 720 with motion paused. Show me where the eye lands first, where I change time, and where I see the active method and source. Fix the three most distracting problems. Check that the recorded replay and final ticket feel like the same broadcast as the opening.

**Performance and accessibility**

> Profile first entry, skip, replay, slider scrubbing, drill dragging and a backgrounded tab. Compare cold and repeat visits. Remove unnecessary media requests and idle animation loops. Test keyboard-only, touch, reduced-motion, API-unavailable and failed-media paths. Run the repository checks and report only measured results.
