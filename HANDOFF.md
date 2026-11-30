# Mile Marker — handoff

## Status
v17 · Nov 29 (footer date as Chad set it) · one commit on 089f9a8 (hash: `git log -1`), cloud session. Data only: two more receipts on the Carmel trip (Anton & Michel dinner, Safeway), both Nov 29. Two lines in the seed list; no engine or UI change. Earlier: v8 `a3bb833`, v9 `95bb969`, v10 `e541cd5`, v11 `a4851b0`, v12 `94d6811`, v13 `958fcec`, v14 `3dd169c`, v15 `25f16ab`, v16 `658b8a6`. index.html 3,131 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Board waiver
v17 ran under Chad's trip waiver ("Data-only update under Chad's trip waiver … No engine or UI changes; if the data alone reads wrong, stop and report"). No BOARD-REVIEWED line. Chad's message carried two requests (Anton & Michel alone as v17, then both receipts); his rule was "if v17 never started, ship both together as v17", and it had not started. The data read right on its own, so nothing else changed. Earlier waivers: v10, v11 + v12, v13 to v16. The Board room rule in CLAUDE.md stands for anything a waiver does not name.

## Built (this session)
- `CARMEL_EXPENSES` :2646 gains two lines: `exp-carmel-antonmichel-1129`, Food, $223.54 ($183.54 + $40.00 tip, final), "Anton & Michel · dinner"; and `exp-carmel-safeway-1129`, Groceries, $27.56 (final), "Safeway · Carmel". Both 2026-11-29. No card or auth number. syncCarmelExpenses :2767 (every boot, :3115) delivers them to the trip already on the phone, once each.
- Both land on Day 2, the rest day, under Carmel. Day 2 totals $441.37 (84.41 + 105.86 + 223.54 + 27.56); Day 1 is still $962.92; so far $1,404.29. Groceries reads $27.56; Food $588.30.
- Verified: `npm test` (z): exactly one receipt and one row for each after two loads, on the Day 2 card labelled Carmel; Day 2 total 441.37; the ampersand renders intact; Safeway counts under Groceries, not Food; fresh install the same; shots/w390- and w1194-13-carmel-receipts-spend.png and -receipts-day1.png looked at. sf-2026 pin unchanged.
- 510 assertions (default TZ and Pacific/Auckland). Mutation, red then restored bit-identical: Safeway filed under Food and Anton & Michel without its tip.

## Rough
- TWO PENDING CHARGES remain: the Nov 28 dinner ($174.49) and the breakfast ($84.41) may change when tips post. Change the amount on the line in `CARMEL_EXPENSES`; the sync carries it to the phone, once. Flaherty's, Anton & Michel and Safeway are final.
- All receipt rows read 12:00 AM (no time on a seeded receipt), so Day 2's rows sit in list order, not clock order.
- The projection extrapolates Food from the running daily average ($308/day on Day 2, $1,785 projected; $205/day and $1,477 on Day 3); the existing estimate, labelled as one, not touched.
- Carried: live tracking can still flip between the two legs; the line under the map is arrival-based; SF pin sits in the water at the Carmel zoom (3c); adopted phone trip keeps its own id; no trip can be deleted in the app; nothing run on a real iPhone or iPad.

## Where things live
- Carmel seed lists (charges :2638, receipts :2646), seed :2656, patches and syncs :2700–:2798; boot :3103–:3129; locate / chargeLoc :857–:895; trip map :930–:1320; footer :616.
- Tests: `npm test` (a–z + sf pin), `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. (y) smoke.mjs :1859, (z) :1956. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`. The "milemarker" cloud environment allows epicminds-eng.github.io for the live-footer check.

## Next
- More Carmel sessions and receipts are coming (the drive home is Nov 30): one line each in `CARMEL_CHARGES` / `CARMEL_EXPENSES`, one assertion for the new row, footer bump, the gates, push.
- Otherwise ON HOLD: do not start or offer another build until Chad reopens it. 3b board asks unchanged; 3c = base-map detail; later privacy build for IMPORT_SF.
