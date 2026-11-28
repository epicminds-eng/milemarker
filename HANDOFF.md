# Mile Marker — handoff

## Status
v8 · Nov 28 · Build v8 = engine commit 1 of 2 on 2ef588a (hash: `git log`), cloud session, BOARD-REVIEWED prompt. Rest days and round-trip auto-arrive; no data, no UI, no CSS. v9 (Carmel seed) is the next commit of the same session. index.html 2,882 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`). Seed still sf-move v118 `a0489f4`.

## Built (this session)
- Rule 1, rest-day lookup: stopClosingDay :878 and stopForDay :887 return the stop being slept at when no stop is reached that day. Verified: (t) labels in the Spend day card and both pickers; shots/w390-7-restday-spend.png and w1194-7-restday-spend.png looked at.
- Rule 2, a rest day drives nothing: isRestDay :895; dayProg :1395 gives 0 planned and 0 so far; dayStats :1351 gives no stamps, no door-to-door, no stints, and is null unless a charge is dated that day. Verified: (t) per-day miles 120 / 0 / 120 sum to 240; shots/w390-7-restday-miles.png and w1194-7-restday-miles.png looked at (Day 2 · Stay, 0, dashes).
- Rule 3, Now inside a multi-night stay: currentDay :1823 clamps the calendar day to the stay, ahead of the live-fix branch. Verified: (t) Now is Day 2 on day 2 (also with a fix at the stay), Day 3 on day 3, Day 1 on day 1.
- Rule 4, ordered auto-arrive: onFix :1604 arrives a stop that revisits an earlier one only after the stop before it. Verified: (t) a fix at the start no longer finishes a round trip; a one-way trip still auto-arrives past an un-arrived middle stop.
- sf-2026 pin: STEP 0 captured sf-2026's stored JSON and the rendered Trip, Stats and Spend text at 390 and 1194 from unmodified v7, twice, identical (sha256 f0d1fc1c…240d). The suite now recaptures it every run and compares (`SF_PIN`, smoke.mjs :152). Unchanged after the edit, default TZ and Pacific/Auckland.
- 348 assertions pass (default TZ and Pacific/Auckland). Mutations, each restored bit-identical: rule 1 fallback removed, rule 2 check removed, rule 2 always null, rule 3 below the fix branch, rule 3 removed, rule 3 clamp → upper bound, rule 4 guard removed / widened to every stop / start never arrives / revisit never arrives, exact-day match off by one (sf pin), a tilde in the day labels, a console error on the rest-day branch. Every (t) assertion and the pin went red under at least one.

## Rough
- The board's rule 1 mutation (`<=` to `<`) is an equivalent mutant: the exact-match loop above it already takes equality, so the suite stays green. "Fallback removed" stands in for it.
- This box's Chromium (158) reports computed justify-content as "flow-end"; four stat-row assertions failed on untouched v7 for that alone. The assertion now accepts both spellings.
- A rest day's dayProg.done turns true once the stay is arrived and the calendar reaches the day (or a later stop is arrived). That flag rule is this build's choice, not the board's.
- Past the final stop's day (an endDate longer than the route) every extra day still resolves to the last stop and repeats its leg miles. Not touched: sf-2026 has no such day.
- The fixture determinism test still skips unless /tmp/sf-move is cloned at a0489f4. Map is sf-move's fixed projection; wide layout is Build 1's single column; Gist adapter dormant; nothing run on a real iPhone or iPad. `origin/claude/sf-trip-import-dg11z0` still needs deleting by hand.

## Where things live
- Day ↔ stop: :874–:900. Day figures: :1351–:1405. currentDay :1823. onFix :1604. Footer :616. Seed :2260–:2530.
- Tests: `npm test` (a–t + sf pin), `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. REST fixture smoke.mjs :128; (t) :1329. In this cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`.
- Ledger: docs/milemarker-ports-from-sf-move.md (18 rows).

## Next
- Commit 2 of this session: v9, IMPORT_CARMEL seed + adoption, then one PR to main.
- After v9 the hold returns: do not start or offer the next build until Chad reopens it.
- 3b board asks (unchanged): Sync and App data cards behind one closed "Settings" row on Trips; no manual import steps; five-segment bottom-row control, port #11, header version stamp, sub-tab persisted. 3c = map auto-fit. Later privacy build: the street address, Expedia number and Mom's coordinates in IMPORT_SF.
