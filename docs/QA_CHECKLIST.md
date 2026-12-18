# Verification

Use the checked-in snapshots and Node.js 24. Run `npm ci`, `npm run typecheck`, `npm run build` and `npm test`. Start `npm run dev` and in a second terminal run `npm run smoke`.

## Checks to repeat when data changes

1. Select St. John's Grounds on 8 November 2026 at 18:00 IST with the default 120 minutes. Verify 260.0 µg in Quick and 589.3 µg in Hour by hour. The captain’s brief must follow the active mode.
2. Reset to St. John's Grounds, latest recorded day, 14:00, Quick. Verify 15 minutes warming up, 30 running, 45 batting and 30 fielding.
3. On 21 November 2026 verify that the model check is separate from the recorded curve. On a CAMS day check the forecast label, empty observation timestamp and forecast weather.
4. Try the drag handle, keyboard and move buttons. Check minutes before and after. Set all minutes to zero. Check the empty state. Prevent a 120-minute practice from starting after 22:00.
5. Set Plan B to the same site, start and order as A. Confirm equality. Change the site or order. Both estimates remain hourly.
6. Save a link, open it at a narrow width and compare estimates. Check the reset button at the top during scrolling. Download the PNG and confirm the unit, date and data source.
7. Stop only the API, reload the web app and check the offline notice. Recorded hours, cached forecasts, model checks and local comparisons should still work. Saving needs the server.
8. On AWS, check deep links and JSON 404s with the deployed smoke command. Verify EventBridge invokes refresh, failures preserve the prior snapshot and cost alerts are configured.

The automated suites cover engine regressions, input validation, real data completeness, parity with native LightGBM, forecast failure handling, plan storage, browser components and CDK synthesis. Device-specific drag and keyboard behavior and live AWS operations require separate testing.
