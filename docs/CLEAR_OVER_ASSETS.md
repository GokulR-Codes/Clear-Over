# Clear Over media manifest

Created locally for Clear Over by Codex on 19 December 2026. The cricket art, motion and sound are original procedural work for this project. The illustration depicts a fictional ground and players. No footage, team marks, recorded voices, stock samples or downloaded player models were used. No public licence is granted by this manifest.

Paths below the web public directory are served from the site root.

| Local paths | Origin and credit | Format and use |
| --- | --- | --- |
| `apps/web/public/video/delivery-desktop.mp4`, `delivery-portrait.mp4` in the same folder | Codex, [art and motion source](../scripts/cricket-scene.mjs) and [encoder](../scripts/render-cricket.mjs) | H.264 High, 24 fps, 111 frames. Desktop 1920×1080 and separately framed portrait 1080×1920. No audio track. |
| `apps/web/public/images/intro/poster-{desktop,portrait}.{webp,jpg}` | Same original scene, posed follow-through and SIX lettering | Reduced motion and fallback. WebP with JPEG alternative. The earlier local SVG remains untouched. |
| `apps/web/public/images/ground.webp`, `player.webp` | Same original scene, stands and batter rendered separately with alpha | The underlying sky, rim and depth shifts are CSS in StadiumArtwork. The phone layout crops to the bat and upper body. |
| `apps/web/public/audio/delivery.mp3` | Codex, deterministic synthesis in the encoder | Mono 48 kHz, 128 kbit/s. Filtered crowd bed, footsteps, rush, bounce, bat strike, cheer, clack and detent mixed to video time. Opt-in only. |
| `apps/web/src/components/BallRailMarker/BallRailMarker.tsx` | Codex, procedural Three.js sphere, canvas leather and stitched texture | 480 triangles. No model or external texture file. Three.js retains its upstream licence. |
| `apps/web/src/components/OpeningSequence/OpeningSequence.css`, `apps/web/src/lib/shareCard.ts` | Codex, CSS seam and original canvas ticket | The 1200×630 ticket uses the app's local fonts and current evidence. |
| Fontsource Barlow Condensed, Space Grotesk and JetBrains Mono | Existing font packages and their bundled licence notices | Latin subsets served locally. Fallback to system fonts on ticket if font loading fails. |

Rebuild the generated media from the repository root with Node 24, Playwright Chromium and FFmpeg with libx264, WebP and MP3 support. Run `node scripts/render-cricket.mjs` on a machine with the Impact font available for the SIX title. The command overwrites the generated files listed above. Runtime playback requires neither FFmpeg nor a rendering service.

See [dataset credits and open distribution questions](LICENSES_AND_ATTRIBUTION.md). The sample tickets and recordings include derived station data and should remain local.
