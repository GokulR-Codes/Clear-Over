# Clear Over | Gemini Omni production prompt

## Before pasting

Use the full five-minute version for the feature walkthrough. The repository specifies a demo sequence but gives no submission runtime. The optional short edit below targets 2:50. Both are editorial choices. The short edit condenses secondary controls.

Attach the [desktop delivery](../apps/web/public/video/delivery-desktop.mp4), [cricket effects](../apps/web/public/audio/delivery.mp3), and genuine screen captures matching the scenes below. The effects contain no narrator. For an actual human voice, record a consenting male speaker reading the quoted lines and supply that recording as the final voice track. The companion SRT is a timing guide. Align it to the finished performance. If a reference for accent and tone is available, listen for cadence, pronunciation and energy before recording.

For repeatable captures, set `$env:REFRESH_FORECAST='off'` before `npm run dev` in PowerShell. Open http://127.0.0.1:5173 with both services running. Use the bundled dates for the historical scenes. Keep the API running to save and reopen links. Capture offline behaviour separately. Use the visible forecast date and source in the final demonstration.

## Paste from here

Create a cinematic, captioned product documentary in English called **Clear Over**, the cricket practice planner from Clean Air Window. Follow one Bengaluru cricket captain deciding when and how to train. The audience includes cricket players and technical judges. Make the decision understandable before introducing the maths. Let the viewer watch each action cause a visible change.

### Direction

- Master in 16:9 landscape, 1920 × 1080 or higher, 24 fps, five minutes. Use the fifteen scenes in order. If generation length is limited, split each scene at sentence boundaries into supported clip lengths. Keep one continuous narration track and assemble the clips on the timeline below. Never rush speech to fit a clip.
- Keep about 80% of screen time on the working product. Composite original screen recordings at native clarity. Preserve all labels, dates, units, charts, cursor actions and credits. Generate only the cricket cutaways and editorial transitions. If a capture is missing, identify the required shot for the editor. Never fabricate a functioning interface, reading, alert or result.
- Follow one adult local club captain in a navy training shirt with a lime seam, white pads and a scuffed willow bat. Keep the same nets, teammates, red leather ball and wardrobe. Use morning sidelight, worn turf, close seam detail and grounded camera movement. Keep real cricket mechanics. Use the app’s deep dark colours, white type and lime selection accents. Match the ball seam to the time rail and the net lines to the graph. Use clean cuts during calculations. No unrelated skylines, celebrity likenesses or disaster imagery.
- Narrator is a male club captain speaking to teammates. Preserve the supplied human take with its real accent, breaths and pauses. If only synthetic narration is possible, label it as synthetic in the production notes and leave a music-and-effects mix for human replacement. Default casting direction is a Bengaluru speaker in his thirties, natural conversational Indian English with a light Kannada influence, warm lower middle register, clear consonants and relaxed confidence. No exaggerated accent, imitation, stadium shouting or sales pitch. Begin with genuine curiosity, soften on the replay, stay matter-of-fact about model errors and finish with quiet conviction.
- Aim for 125–140 spoken words a minute, allowing extra time for decimals. Let the question rise slightly on “afternoon”. Pause after “260 micrograms”. Land gently on “more than double”. Say PM2.5 as “P M two point five”, CAMS as “cams”, LightGBM as “Light G B M”, and µg/m³ as “micrograms per cubic metre”. Read each decimal digit separately after the point. Never read stage directions.
- Open with boots on turf, distant teammates, ball release and one clean bat crack. Add understated original percussion and warm strings. Keep music well beneath speech. Drop the beat as the replay lines separate. Bring the nets back under the closing line. No vocals beneath narration. Target −14 LUFS integrated and peaks below −1 dBTP.
- Burn in accurate English captions and retain a separate UTF-8 SRT. Use the exact narration below, split into natural phrases, maximum two lines of 42 characters each. Use white semibold type on a dark translucent backing, inside safe margins. Move captions above controls when necessary. Keep numbers with units, and keep source credits visible. Add meaningful sound cues where space permits. Use an editor for final text if generated lettering is unreliable.
- Keep all times in IST. Concentration uses µg/m³. Estimated inhaled mass uses µg. Preserve the distinction between a station proxy, a regional forecast and the historical model test. Describe the breathing rates as illustrative. Never imply personal measurement, medical clearance, proven pollution causes or a live AWS deployment.

### Shot list and locked narration

#### 00:00–00:20 | The captain’s question

Start with the supplied delivery clip. Let the bat strike land. Match the ball to the time rail. Cut to an adult captain tightening a pad beside Bengaluru practice nets, then reveal the real headline and product name.

> Two hours in the nets. Six in the morning, or two in the afternoon? Most of us would pick the cooler start. But when would we breathe in less fine dust? That’s the question behind Clear Over.

#### 00:20–00:40 | Set the session

Show intro skip and sound controls briefly if present. Open Help, dismiss it and use Reset plan. Select Recorded, St. John’s Grounds, 21 Nov 2026, Quick. Frame the lineup with its total. Keep 120 min visible across the next cut.

> Let’s plan a practice at St. John’s Grounds in Bengaluru. We’ll use recorded readings from November twenty-first, twenty twenty-six. Fifteen minutes warming up, thirty running, forty-five batting and thirty fielding. That’s two hours. We’ll keep every one of those minutes.

#### 00:40–01:00 | Make the decision visible

Show the four presets at 6 AM, 10 AM, 2 PM and 6 PM IST. Select 6 AM, then 2 PM. Preserve the selected badge, percentage changes and lowest marker. Scrub the ball briefly and return to 2 PM. Hold each quoted total for three seconds.

> At six in the morning, Quick estimates 676.6 micrograms of fine particles inhaled. Move the start to two in the afternoon. Now it’s 340.3 micrograms. Nearly half, just by changing the time. But Quick makes one big assumption.

#### 01:00–01:20 | Explain the estimate

Open How it’s calculated. Show the actual activity assumptions. Animate a restrained editorial formula outside the UI. PM2.5 (µg/m³) × breathing rate (L/min) × minutes ÷ 1,000 → estimated µg. Show the captain’s brief as the mode changes.

> Quick assumes the air stays exactly as it was at the start. We multiply particle concentration by the volume of air a player breathes. Running and batting use different assumed breathing rates. What happens when the air changes halfway through practice?

#### 01:20–01:40 | The recorded rise

Click Replay a recorded rise. Establish St. John’s, 8 Nov 2026, 6–8 PM IST. Show Silk Board, 1.313 km away. Use the hourly profile to mark 18:00 → 50.25, 19:00 → 91, 20:00 → 225.5 µg/m³. No source speculation or fabricated smog.

> On November eighth, the Silk Board monitor recorded a sharp rise. At six in the evening, it measured 50.25 micrograms per cubic metre. At seven, 91. By eight, 225.5. That’s the concentration in the air near the monitor.

#### 01:40–02:00 | One session, two answers

Follow the actual Session replay. Pause, scrub, resume and reveal View replay data. Dashed Quick and solid hourly show cumulative mass. Hold 260.0 µg vs 589.3 µg and +329.3 µg. Let music fall away at the split.

> Watch the two lines separate. Quick holds that first reading steady and gives us 260 micrograms. Hour by hour estimates the changes between readings, minute by minute. It reaches 589.3 micrograms. More than double for the very same drills.

#### 02:00–02:20 | Edit the lineup

Stay in hourly mode. Add five minutes, remove them, then pin the warm-up and move running with the drag handle. Show Earlier, Later and Alt + arrow controls, drill mass and share. Brief insert showing the latest valid two-hour start of 10 PM. Return to 6 PM.

> We can change each drill in five-minute steps. The lineup shows how much each activity contributes. Keep the warm-up first and move running later. When the air is getting worse, doing the hardest work later can raise the total.

#### 02:20–02:40 | Find a better order

Select Find better order with time fixed. Preview the current and recommended rows. Enable Include other start times and search again. Show Apply new order, verify all four durations, then Undo. Use a captured improving case. If none exists, retain the actual no-improvement message.

> If the pitch is booked, we can search just the drill orders. If the booking is flexible, we can check other start times too. Compare the hourly totals before applying a change. Every drill keeps its minutes, and we can undo the move.

#### 02:40–03:00 | Compare two plans

Show Compare two plans. Match Plan B to A to demonstrate equality. Change only B’s ground, then demonstrate the start and drill selectors separately. Hold the actual difference in µg and percent. Restore the intended plan in A before saving.

> What if another ground is available? Start with two identical plans. Now change only the ground for Plan B. The difference appears in micrograms and as a percentage. We can also test a different start or drill order, using hourly estimates throughout.

#### 03:00–03:20 | Give the team the plan

Save through the API. Copy and reopen the actual link in a narrow phone viewport. Match date, mode, source and total. Download PNG and show the full card. Cut to an offline capture showing local controls still working. Avoid displaying a usable private link.

> Save the plan and open it on a phone. Anyone with the link can see the original readings for ninety days. Saving needs the server. With the planner loaded, we can still compare stored data offline and download a share card.

#### 03:20–03:40 | Read the pitch report

Reset to 21 Nov, 2 PM, Hour by hour. Open Pitch report. Select a map feature and show its evidence note, monitor distance and timestamp. Show temperature, humidity, pressure, rain, wind and boundary layer. Expand the dated NASA FIRMS list including an empty result if applicable.

> How close is the evidence to our pitch? The map shows where the reading comes from. A nearby monitor can differ from conditions at the crease. Wind, modelled weather and satellite heat detections provide context. They can’t tell us what caused that rise.

#### 03:40–04:00 | Test the assumptions

Show 319.4 µg for the restored default hourly session. Open the hourly table, then frame Illustrative scenarios with the actual range. Label 0.8× and 1.3×. Keep separate from the historical model interval.

> Back on November twenty-first, the two o’clock session comes to 319.4 micrograms using the recorded curve. What if concentrations at the pitch were twenty percent lower, or thirty percent higher? These scenarios show how the answer changes. They don’t tell us the odds.

#### 04:00–04:20 | Check the model honestly

Show How close was the model? and the available historical checks on 17 and 21 Nov. Use a separate editorial card headed Held-out mean absolute error, µg/m³. Columns LightGBM and Last reading. All hours 11.70 vs 13.14. Highest 10% 45.87 vs 30.00. Lower is better.

> We tested a separate model called LightGBM against readings it hadn’t seen. On average, it beat simply carrying the last reading forward. But in the most polluted tenth of hours, it did worse. That matters when a team is trying to avoid peaks.

#### 04:20–04:40 | Plan ahead

Switch explicitly to Forecast and show the actual available dates, grid source, freshness and modelled weather. Keep the forecast badge visible. Show an authentic change alert only if captured. Otherwise use an editorial note about updates. Never pass a cached date off as today.

> For upcoming practice, Clear Over uses regional forecasts from CAMS. Check the date and when the forecast was fetched. A new forecast can trigger an alert if the estimate shifts enough, or if the best start moves. Recheck before heading out.

#### 04:40–05:00 | Return to the nets

Return to the recorded 21 Nov comparison in Quick, clearly dated. Show the captain pointing at 2 PM, then a wide shot of the same team walking out to practise. Finish with the real title and tagline. Hold the final frame for three seconds.

> For that November practice, I’d take the afternoon slot. Same ground, same drills, all two hours. These are estimates. They can’t measure what an individual breathes or guarantee safe conditions. Clear Over. Same training. Cleaner hour.

### Credits and finishing

Place source credits beside the relevant footage, away from subtitles. Credit CPCB and KSPCB via OpenAQ on the replay, © OpenStreetMap contributors on the map, NASA LANCE FIRMS / NOAA-20 VIIRS on heat detections, and CAMS Global via Open-Meteo plus Open-Meteo weather (CC BY 4.0) on forecast footage. Retain the in-app footer. In the closing hold show “Clear Over” and “Same training. Cleaner hour.” Keep the estimate caveat legible.

Check every number against the captures frame by frame. The two Quick presets compare start times. The replay compares methods at one time. The hourly model check uses a different date from the replay. Keep these comparisons separate. Deliver the captioned film, clean master, aligned subtitles and separate audio stems where supported. Identify any remaining assembly steps honestly.

### Optional short edit only if requested

Use the same direction and the following replacement narration for a 2:50 edit. Cut the corresponding shots to the timestamps. Keep the historical values, caveat and source credits. Generate fresh captions for this edit.

| Time | Picture | Narration |
| --- | --- | --- |
| 0:00–0:20 | Delivery, title, setup and lineup | We’ve got two hours at St. John’s Grounds in Bengaluru. Should we book six in the morning or two in the afternoon? With Clear Over, we can compare both without losing a minute of training. |
| 0:20–0:40 | Quick presets, 21 Nov 2026 | On November twenty-first, Quick estimates 676.6 micrograms inhaled at six. At two, it’s 340.3. Same warm-up, running, batting and fielding. But Quick assumes the air stays as it was at the start. |
| 0:40–1:05 | Recorded rise and replay | Watch November eighth. Between six and eight in the evening, the Silk Board monitor rose from 50.25 to 225.5 micrograms per cubic metre. Quick gives 260 micrograms inhaled. Following the changing air minute by minute gives 589.3. More than double. |
| 1:05–1:30 | Drill controls, optimizer, Plan B | Different drills use different assumed breathing rates. Pin the warm-up, move running, and see the total change. Search for a better order, or include other start times. Preview it, apply it or undo it. Compare another ground in Plan B. Every drill keeps its minutes. |
| 1:30–1:50 | Save, reopen, PNG, evidence | A saved link keeps the original readings for ninety days. We can also download a card offline. The pitch report shows the nearby monitor, weather and satellite detections. Those clues can’t establish what caused the rise. |
| 1:50–2:15 | Reset, hourly result, scenarios and model check | Back on November twenty-first at two, the recorded curve gives 319.4 micrograms. The scenario range shows how sensitive that is to local conditions. We also tested LightGBM on historical readings. It beat the last reading on average, but did worse during the most polluted hours. |
| 2:15–2:35 | Forecast date, freshness and update behaviour | To plan ahead, we use regional forecasts from CAMS. Check when the forecast was updated. If the estimate changes enough or the best start moves, the planner can flag it for the captain. |
| 2:35–2:50 | Recorded comparison, nets, closing title | For that November session, I’d book the afternoon. These estimates can’t guarantee safe conditions or measure anyone’s personal exposure. Clear Over. Same training. Cleaner hour. |

## End of prompt

Project references for the editor include the [recorded walkthrough](DEMO_RUNBOOK.md), [submission summary](SUBMISSION.md), [QA checks](QA_CHECKLIST.md), [model evaluation](../ml/README.md) and [publication limits](LICENSES_AND_ATTRIBUTION.md). The repository does not establish rights to republish the underlying archive. Use approved footage and retain attribution.
