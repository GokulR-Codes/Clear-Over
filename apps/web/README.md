# Clear Over web planner

Run Node 24 and `npm ci` from the root. For the bundled snapshots in PowerShell, set `$env:REFRESH_FORECAST='off'` before `npm run dev`. Visit [the planner](http://127.0.0.1:5173). Vite forwards /api to the loopback API on port 8787. Both processes are needed for saved links.

## Interface

- First visit plays a muted 4.6-second delivery. Skip intro or Escape goes straight to the planner. Help replays the opening with optional sound. The versioned completion flag uses local and session storage. Reduced motion shows a still, suppresses pointer effects and leaves the chart at its final values.
- Arrow keys change the start by five minutes. Home and End select the limits. The native slider stays interactive with the CSS ball when WebGL is missing, lost or too slow. End time can equal midnight.
- Quick holds the starting concentration. Hour by hour follows the interpolated curve. The headline, captain’s brief, lineup, four preset cards and ticket follow the active mode. Preset percentages use the displayed selected mass as denominator. Missing or zero references omit the percentage. Equal displayed minima share a label.
- **Replay a recorded rise** restores the standard lineup at St. John’s, 8 November at 18:00 IST. The chart uses both engine timelines. The table lists every engine sample. The marker interpolates between five-minute cumulative totals and reports the hourly concentration at each inspected minute. Space pauses and arrows step one minute. The replay explains differences without assigning a cause.
- Move drills by handle, Alt + Up/Down, keyboard pickup and drop, or the movement buttons. The warm-up lock also constrains optimizer results. Apply and undo preserve minutes. The optimizer, Plan A/B comparison, sensitivity scenarios and historical LightGBM check always use hourly estimates. Only CAMS supplies the forward forecast.
- The shared snapshot stays separate from current data. After an edit, the local copy uses the current catalogue. When no revision is available for a saved date, choose a different date to edit. A failed load retains the session plan. Save links last 90 days on the same API. The ticket preview and download use the same canvas.

## Verification

Run `npm test -w @cleanair/web`, `npm run build -w @cleanair/web` and the [QA sequence](../../docs/QA_CHECKLIST.md). For production preview run `npm run preview -w @cleanair/web -- --host 127.0.0.1 --strictPort` with the API still running. Set `PLANNER_URL=http://127.0.0.1:4173` for the Playwright suite. The optional capture and profiling scripts default to this URL and use installed Chrome. Their outputs go to ignored `.local/clear-qa/`. See the [media manifest](../../docs/CLEAR_OVER_ASSETS.md).
