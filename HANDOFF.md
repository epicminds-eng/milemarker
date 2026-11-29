# Mile Marker — handoff

## Status
v15 · Nov 29 · one commit on 3e0eed8 (hash: `git log -1`), cloud session. Data only: one more receipt on the Carmel trip (breakfast, Nov 29). One line in the seed list; no engine or UI change. Earlier: v8 `a3bb833`, v9 `95bb969`, v10 `e541cd5`, v11 `a4851b0`, v12 `94d6811`, v13 `958fcec`, v14 `3dd169c`. index.html 3,128 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Board waiver
v15 ran under Chad's trip waiver ("Data-only update under Chad's trip waiver … No engine or UI changes; if the data alone reads wrong, stop and report"). No BOARD-REVIEWED line. The data read right on its own, so nothing else changed. Earlier waivers: v10, v11 + v12, v13, v14. The Board room rule in CLAUDE.md stands for anything a waiver does not name.

## Built (this session)
- `CARMEL_EXPENSES` :2646 gains its third line: `exp-carmel-breakfast-1129`, Food, $84.41, "From Scratch · breakfast", 2026-11-29. No card number. syncCarmelExpenses :2764 (every boot, :3112) delivers it to the trip already on the phone, once.
- It lands on Day 2, the rest day, under Carmel (the v8 rest-day rule). Day 2 totals $84.41; Day 1 is still $962.92; so far $1,047.33. A receipt does not turn the rest day into a driven day (dayStats(2) stays null).
- Verified: `npm test` (z): exactly one breakfast receipt and one breakfast row after two loads, on the Day 2 card labelled Carmel; Day 2 total 84.41; fresh install the same; shots/w390- and w1194-13-carmel-receipts-spend.png and -receipts-day1.png looked at. sf-2026 pin unchanged.
- Tests reworked so the next line moves nothing: (z) and three assertions in (u) and (y) now name the receipt they are about instead of listing every Spend row. 496 assertions (default TZ and Pacific/Auckland). Mutations, each red then restored bit-identical: the breakfast dated a day early; the idempotency check dropped.

## Rough
- TWO PENDING CHARGES: the dinner ($174.49) and the breakfast ($84.41) may both change when tips post. Change the amount on the line in `CARMEL_EXPENSES`; the sync carries it to the phone, once.
- Both rows read 12:00 AM (no time on a receipt).
- The projection extrapolates Food from the running daily average ($129/day on Day 2, $1,249 projected); the existing estimate, labelled as one, not touched.
- Carried: live tracking can still flip between the two legs; the line under the map is arrival-based; SF pin sits in the water at the Carmel zoom (3c); adopted phone trip keeps its own id; no trip can be deleted in the app; nothing run on a real iPhone or iPad.

## Where things live
- Carmel seed lists (charges :2638, receipts :2646), seed :2653, patches and syncs :2700–:2795; boot :3100–:3126; locate / chargeLoc :857–:895; trip map :930–:1320; footer :616.
- Tests: `npm test` (a–z + sf pin), `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. (y) smoke.mjs :1859, (z) :1956. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`. The "milemarker" cloud environment allows epicminds-eng.github.io for the live-footer check.

## Next
- More Carmel sessions and receipts are coming: one line each in `CARMEL_CHARGES` / `CARMEL_EXPENSES`, one assertion for the new row, footer bump, the gates, push.
- Otherwise ON HOLD: do not start or offer another build until Chad reopens it. 3b board asks unchanged; 3c = base-map detail; later privacy build for IMPORT_SF.
