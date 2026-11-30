# Mile Marker — handoff

## Status
v16 · Nov 29 (footer date as Chad set it) · one commit on 4c33671 (hash: `git log -1`), cloud session. Data only: one more receipt on the Carmel trip (Flaherty's, Nov 29). One line in the seed list; no engine or UI change. Earlier: v8 `a3bb833`, v9 `95bb969`, v10 `e541cd5`, v11 `a4851b0`, v12 `94d6811`, v13 `958fcec`, v14 `3dd169c`, v15 `25f16ab`. index.html 3,129 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Board waiver
v16 ran under Chad's trip waiver ("Data-only update under Chad's trip waiver … No engine or UI changes; if the data alone reads wrong, stop and report"). No BOARD-REVIEWED line. The data read right on its own, so nothing else changed. Earlier waivers: v10, v11 + v12, v13, v14, v15. The Board room rule in CLAUDE.md stands for anything a waiver does not name.

## Built (this session)
- `CARMEL_EXPENSES` :2646 gains its fourth line: `exp-carmel-flahertys-1129`, Food, $105.86 ($89.48 + $16.38 tip, so final), "Flaherty's · oysters and lunch", 2026-11-29. syncCarmelExpenses :2765 (every boot, :3113) delivers it to the trip already on the phone, once.
- It lands on Day 2, the rest day, under Carmel. Day 2 totals $190.27 (84.41 + 105.86); Day 1 is still $962.92; so far $1,153.19.
- Verified: `npm test` (z): exactly one Flaherty's receipt and one row after two loads, on the Day 2 card labelled Carmel; Day 2 total 190.27; the apostrophe renders intact; fresh install the same; shots/w390- and w1194-13-carmel-receipts-spend.png and -receipts-day1.png looked at. sf-2026 pin unchanged.
- Day-total assertions for earlier receipts now follow the list (`listed(date)`), so only the newest build's typed total (190.27) needs touching when another Nov 29 receipt arrives. 501 assertions (default TZ and Pacific/Auckland). Mutation, red then restored bit-identical: the Flaherty's line carrying the pre-tip total.

## Rough
- TWO PENDING CHARGES remain: the dinner ($174.49) and the breakfast ($84.41) may change when tips post. Change the amount on the line in `CARMEL_EXPENSES`; the sync carries it to the phone, once. Flaherty's is final.
- All receipt rows read 12:00 AM (no time on a receipt).
- The projection extrapolates Food from the running daily average ($182/day on Day 2, $1,408 projected; $122/day and $1,226 on Day 3); the existing estimate, labelled as one, not touched.
- Carried: live tracking can still flip between the two legs; the line under the map is arrival-based; SF pin sits in the water at the Carmel zoom (3c); adopted phone trip keeps its own id; no trip can be deleted in the app; nothing run on a real iPhone or iPad.

## Where things live
- Carmel seed lists (charges :2638, receipts :2646), seed :2654, patches and syncs :2700–:2796; boot :3101–:3127; locate / chargeLoc :857–:895; trip map :930–:1320; footer :616.
- Tests: `npm test` (a–z + sf pin), `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. (y) smoke.mjs :1859, (z) :1956. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`. The "milemarker" cloud environment allows epicminds-eng.github.io for the live-footer check.

## Next
- More Carmel sessions and receipts are coming: one line each in `CARMEL_CHARGES` / `CARMEL_EXPENSES`, one assertion for the new row, footer bump, the gates, push.
- Otherwise ON HOLD: do not start or offer another build until Chad reopens it. 3b board asks unchanged; 3c = base-map detail; later privacy build for IMPORT_SF.
