# Mile Marker — handoff

## Status
v18 · Nov 30 · one commit on a966ce9 (hash: `git log -1`), cloud session. Display only: each stop card says which day its departure belongs to. Earlier: v8 `a3bb833`, v9 `95bb969`, v10 `e541cd5`, v11 `a4851b0`, v12 `94d6811`, v13 `958fcec`, v14 `3dd169c`, v15 `25f16ab`, v16 `658b8a6`, v17 `e9413d9`. index.html 3,142 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Board waiver (v18 only)
Chad waived the board for this ONE UI change on Nov 30: on the road, /board is Mac-only. No BOARD-REVIEWED line. The waiver covers v18 and nothing after it. Earlier waivers: v10, v11 + v12, and the trip (data) waiver for v13 to v17. The Board room rule in CLAUDE.md stands for anything a waiver does not name.

## Built (this session)
- Leave caption, renderTripStops :1375 and leaveCaption :1392: on every card except the start and the last, a small caption sits directly above the Rolling button or Rolled pill: "Leave <stop short name> · <weekday> <month> <day> · Day <n>". The date and day are those of the leg that leaves, from the existing OFF math (the day the next stop is reached). Carmel reads "Leave Carmel · Mon Nov 30 · Day 3" while its header still reads Day 1 · Sat Nov 28.
- The Arrived checkbox and Arrived time pill stay under the header's arrival day. A middle card now stacks: Arrived row, Arrived time, caption, Rolling / Rolled (the two pills used to share one row). Start card unchanged; last card unchanged.
- Style: the caption reuses `.sc` (the card's 13px secondary label) plus one new rule, `.tripstop .leavecap{padding-bottom:var(--s1)}` :221, a scale token and no loose pixel value.
- Display only: stamps, keys, tripStatus, stats, auto-arrive and the button labels are untouched. Verified: `npm test` (aa): the caption on the Carmel card above Rolling and, after a tap, above the Rolled pill; the tap writes `log.rolled["home-return"]` as before; none on the start or last card; sf-2026's one-night stops show the next day; shots/w390- and w1194-14-leave-caption-carmel.png and -sf.png looked at.
- sf-2026 pin re-pinned for the two Trip parts only (`SF_PIN` smoke.mjs :155). Checked line by line against the v10 pin: every old line kept in order; five lines added, one caption per stop that is left. Stored JSON, Stats and Spend are still v7's.
- 522 assertions (default TZ and Pacific/Auckland). Mutations, each red then restored bit-identical: the caption uses the day the stop was reached; the start card gets a caption; the caption drawn below the Rolling row.

## Rough
- A stop that is reached and left the same day (not overnight) shows its own day in the caption, which repeats the header. No trip has one yet.
- At 390 the Amarillo header on the SF trip wraps to two lines; that was already so before v18.
- Carried: two pending Carmel charges (Nov 28 dinner $174.49, breakfast $84.41) may change when tips post; receipt rows read 12:00 AM; live tracking can still flip between the two legs; the line under the map is arrival-based; SF pin sits in the water at the Carmel zoom (3c); no trip can be deleted in the app; nothing run on a real iPhone or iPad.

## Where things live
- Stop cards :1331–:1425 (caption :1375, :1392; stamps :1399); Carmel seed lists :2650–:2665; patches and syncs :2710–:2810; boot :3114–:3140; locate / chargeLoc :857–:895; trip map :930–:1330; footer :616.
- Tests: `npm test` (a–z, aa + sf pin), `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. (z) smoke.mjs :1956, (aa) :2118. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`. The "milemarker" cloud environment allows epicminds-eng.github.io for the live-footer check. GitHub here is `gh api` (REST) only; the GitHub MCP tools are gone.

## Next
- More Carmel sessions and receipts are coming on the drive home: one line each in `CARMEL_CHARGES` / `CARMEL_EXPENSES`, one assertion for the new row, footer bump, the gates, push.
- Otherwise ON HOLD: do not start or offer another build until Chad reopens it. 3b board asks unchanged; 3c = base-map detail; later privacy build for IMPORT_SF.
