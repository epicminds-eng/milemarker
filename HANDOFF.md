# Mile Marker — handoff

## Status
v20 · Nov 30 (footer date as Chad set it) · one commit on 6b9718b (hash: `git log -1`), cloud session. Data only: the Carmel trip's two drive-home charging sessions and its drive-home times. The trip now reads Done. No engine or UI change. Earlier: v8 `a3bb833` … v17 `e9413d9`, v18 `914ca82`, v19 `795fb67` (`git log`). index.html 3,173 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## OPEN DECISION FOR CHAD: the v18 leave caption
Still open from v19: the "Leave Carmel · Mon Nov 30 · Day 3" caption (v18, `914ca82`) is live. Chad's v19 note said it was "never run" and "parked for 3b". It was left as it is. Chad to rule: keep it, or remove it until 3b (one small build).

## Board waiver
v20 ran under Chad's trip waiver ("Data-only update … No engine or UI changes; if the data alone reads wrong, stop and report"). No BOARD-REVIEWED line. The data read sensibly on its own, so nothing else changed. The Board room rule in CLAUDE.md stands for anything a waiver does not name.

## Built (this session)
- `CARMEL_CHARGES` :2649 gains `chg-002` Seaside, CA – Fremont Blvd (Nov 30 14:58, 23.66 kWh at $0.53, $12.54, 13 min) and `chg-003` East Palo Alto, CA – East Bayshore Rd (Nov 30 16:47, 34.09 kWh at $0.49, $16.70, 21 min). Coordinates approximate, from the addresses. No invoice or card number. The charge sync delivers them once.
- `CARMEL_HOME_LEG` :2657: Rolled 2026-11-30T15:11 (Seaside start 14:58 + 13 min, Chad's instruction), Arrived 2026-11-30T18:20, final stop arrived. IMPORT_CARMEL :2674 seeds them; patchCarmelHomeLeg :2815 (boot :3157, once, `state.meta.carmelHomeLegV1`) sets them on the seeded trip already on the phone, OVERWRITING a stamp already there for that leg, then never runs again so a later hand edit sticks. No other stamp is written; applyComplete then ticks any earlier stop not yet ticked, as it does on every load of a finished trip.
- How it reads (checked, engine untouched): Done, 246 of 246 mi. Charging 3 stops · 98.39 kWh · $49.15. Day 3 door to door 3h 09m; 34 min at chargers; 18% charging; 155 min driving. Gilroy sits on the way down at 78 mi; Seaside (0.2 mi off the line) and East Palo Alto on the way home at 130 and 215 mi. Day 3 spend $99.14 (lunch 69.90 + 12.54 + 16.70); Days 1 and 2 unchanged.
- Verified: `npm test` (ab) on a phone-shaped trip and a fresh install; shots/w390- and w1194-15-carmel-home-trip, -stats, -stops and -spend-day3.png looked at. sf-2026 pin unchanged. 549 assertions (default TZ and Pacific/Auckland). Mutations, each red then restored bit-identical: flag check dropped; fill-only instead of overwrite; Day 1 stamp rewritten; seed-marker check dropped; departure set to 14:58.

## Rough
- Day 3's charging share is a little high: the Seaside session (14:58–15:11) ended at the Rolled time, yet the engine counts every Day 3 session inside door to door. Counting only East Palo Alto would read 21 min, 11%, 168 min driving. Reported to Chad, not changed.
- Earlier test sections (v, w, y, z, aa) now reset the Carmel trip to its pre-drive-home state, and their fixtures carry `carmelHomeLegV1`, because they describe the trip before Nov 30.
- Carried: two pending charges (Nov 28 dinner $174.49, breakfast $84.41) may change when tips post; receipt rows read 12:00 AM; live tracking can flip between the two legs; SF pin in the water at the Carmel zoom (3c); no trip can be deleted in the app; nothing run on a real iPhone or iPad.

## Where things live
- Carmel seed lists :2649–:2672, seed :2674, patches and syncs :2730–:2835; boot :3143–:3171; stop cards :1331–:1425; locate / chargeLoc :857–:895; footer :617.
- Tests: `npm test` (a–z, aa, ab + sf pin), `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. (y) smoke.mjs :1860, (z) :1958, (ab) :2185. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`. "milemarker" cloud environment allows epicminds-eng.github.io. GitHub here is `gh api` (REST) only.

## Next
- Chad's ruling on the v18 caption. Any late Carmel receipts: one line in `CARMEL_EXPENSES`.
- Otherwise ON HOLD until Chad reopens it. 3b board asks unchanged; 3c = base-map detail; later privacy build for IMPORT_SF.
