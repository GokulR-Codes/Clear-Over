# Clear Over media manifest

Created locally for Clear Over by Codex on 19 December 2026. The cricket art, motion and sound are original procedural work for this project. The illustration depicts a fictional ground and players. No footage, team marks, recorded voices, stock samples or downloaded player models were used. No public licence is granted by this manifest.

The planner serves the images and video in `apps/web/public` from the site root. The opening plays without sound.

| Local paths | Origin and credit | Format and use |
| --- | --- | --- |
| `apps/web/public/video/delivery-{desktop,portrait}.{mp4,webm}` | Codex, [art and motion source](../scripts/cricket-scene.mjs) and [MP4 encoder](../scripts/render-cricket.mjs) | Desktop and portrait versions, with WebM for browsers without H.264 playback. |
| `apps/web/public/images/intro/poster-{desktop,portrait}.{webp,jpg}` | Same original scene, posed follow-through and SIX lettering | Reduced motion and fallback. WebP with JPEG alternative. |
| `apps/web/src/components/BallRailMarker/BallRailMarker.tsx` | Codex, procedural Three.js sphere, canvas leather and stitched texture | 480 triangles. No model or external texture file. Three.js retains its upstream licence. |
| `apps/web/src/components/OpeningSequence/OpeningSequence.css`, `apps/web/src/lib/shareCard.ts` | Codex, CSS seam and original canvas ticket | The 1200×630 ticket uses the app's local fonts and current evidence. |
| Fontsource Barlow Condensed, Space Grotesk and JetBrains Mono | Existing font packages and their bundled licence notices | Latin subsets served locally. Fallback to system fonts on ticket if font loading fails. |

Run `node scripts/render-cricket.mjs` from the repository root to rebuild the MP4 videos and poster images. The script uses Node 24, Playwright Chromium, FFmpeg with libx264 and WebP support, and the Impact font for the SIX title. It leaves the WebM files unchanged.

See [dataset credits and open distribution questions](LICENSES_AND_ATTRIBUTION.md). The sample tickets and recordings include derived station data and should remain local.
