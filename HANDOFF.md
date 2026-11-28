# Mile Marker — handoff

## Status
v9 · Nov 28 · two commits on 2ef588a, cloud session, BOARD-REVIEWED prompt: v8 engine `a3bb833` (rest days, round-trip auto-arrive) then v9 seed (this commit; hash: `git log -1`). The Carmel trip (Nov 28–30) is baked in and adopts the trip Chad made on the phone. index.html 2,954 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`). SF seed still sf-move v118 `a0489f4`.

## Built (this session)
- v8 engine (a3bb833): a day that reaches no stop belongs to the stay (stopClosingDay :878, stopForDay :887); a rest day drives nothing (isRestDay :895, dayStats :1351, dayProg :1395); Now follows the calendar inside a multi-night stay (currentDay :1823); a stop that revisits an earlier one auto-arrives only in its turn (onFix :1604). Verified: `npm test` (t); shots w390/w1194-7-restday-miles and -spend looked at.
- v9 IMPORT_CARMEL :2550: id carmel-2026, home → carmel (2 nights, Carmel River Inn & Cottages, Apple Maps by address) → home-return, all America/Los_Angeles. Both home stops are city-level (37.77, -122.42): no address, detail or maps link. One receipt `exp-carmel-hotel`, $768.52, Nov 28. No confirmation or itinerary number. Verified: (u); shots w390/w1194-8-carmel-trips, -trip, -stops, -spend, -spend-day1 looked at (three stop cards, est. badges, one hotel row on Day 1, Day 2 · Carmel).
- v9 boot, seedCarmel :2588, called at :2938 after the SF pair and before the first route build. Once per install (`state.meta.carmelSeededV1`): (a) seed already here by id or `seed` marker: nothing; (b) a trip named "carmel" (trimmed, any case) with no stops and no stamps is adopted, keeping its id, name, vehicle and spend rows; (c) else carmel-2026 is created. A hand-typed hotel row dismisses the seeded receipt. Never changes the active trip. Verified: (u) fresh install, adoption (" Carmel " with a row), hand-typed hotel, a "carmel" with stops untouched, removed stays gone.
- sf-2026 pin (`SF_PIN`, smoke.mjs :152): stored JSON plus rendered Trip, Stats and Spend at 390 and 1194, captured from unmodified v7 before any edit, recaptured every run. Unchanged after both commits.
- 382 assertions (default TZ and Pacific/Auckland). v9 mutations, each restored bit-identical: (b)/(c) swapped, marker write dropped, flag check dropped, boot block above the SF pair, has-stops check dropped, no-stamps check dropped, hotel dismissal dropped, flag never set, seed data scrambled, adoption overwrites the phone's fields, create makes it active, (a) ignores the marker, receipt seeded twice, console error, (c) creates nothing. Every (u) assertion went red under at least one.

## Rough
- Miles are 120 each way with the amber est. badge: OSRM (router.project-osrm.org) is blocked from the cloud box. Nothing edits miles on the phone yet (Stops sheet is Build 4).
- The hotel row reads 12:00 AM: the receipt has no time, by Chad's ruling.
- The phone's adopted trip keeps its own id; any other device creates carmel-2026. If Gist sync ever wakes, that is two Carmel trips. Sync is dormant.
- "Flag check dropped" and "boot block above the SF pair" abort the suite in (a) and (f) before (u) runs; red, but by the older tests.
- The board's v8 rule 1 mutation (`<=` to `<`) is an equivalent mutant; "fallback removed" stands in. Chromium 158 spells computed flex-end "flow-end"; the stat-row assertion accepts both.
- The map still uses sf-move's fixed US projection: Carmel draws as a speck with Home and SF labels on one point (3c). No trip can be deleted in the app. The fixture determinism test skips unless /tmp/sf-move is cloned. Nothing run on a real iPhone or iPad.

## Where things live
- Day ↔ stop :874–:900; day figures :1351–:1405; currentDay :1823; onFix :1604; SF seed :2260–:2540; Carmel seed :2543–:2615; boot :2932–:2950; footer :616.
- Tests: `npm test` (a–u + sf pin), `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. REST fixture smoke.mjs :128; (t) :1336; (u) :1455. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`.

## Next
- ON HOLD again after v9. Do not start or offer the next build until Chad reopens it.
- Charges for Carmel get baked in later from Tesla history (no charge form until Build 6).
- 3b board asks (unchanged): Sync and App data behind one closed "Settings" row on Trips; no manual import steps; five-segment bottom-row control, port #11, header version stamp, sub-tab persisted. 3c = map auto-fit. Later privacy build: the street address, Expedia number and Mom's coordinates in IMPORT_SF.
