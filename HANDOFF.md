# Mile Marker — handoff

## Status
v14 · Nov 28 (footer date as Chad set it) · one commit on 8103f3f (hash: `git log -1`), cloud session. Data only: the Carmel trip's dinner receipt and a boot sync that delivers seeded receipts to a trip already on the phone. No engine or UI change. Earlier: v8 `a3bb833`, v9 `95bb969`, v10 `e541cd5`, v11 `a4851b0`, v12 `94d6811`, v13 `958fcec`. index.html 3,127 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Board waiver
v14 ran under Chad's trip waiver ("Data-only update under Chad's trip waiver", with "No engine or UI changes; if the data alone reads wrong, stop and report"). No BOARD-REVIEWED line. The data read right on its own, so nothing else was changed. Earlier waivers: v10, v11 + v12, v13. The Board room rule in CLAUDE.md stands for anything a waiver does not name.

## Built (this session)
- `CARMEL_EXPENSES` :2646: ONE LINE PER RECEIPT, in the shape of IMPORT_SF's expenses. Two lines: the hotel (moved here from IMPORT_CARMEL, unchanged) and `exp-carmel-dinner-1128`, Food, $174.49, "Nicolas · dinner", 2026-11-28. No card number. IMPORT_CARMEL :2652 takes its expenses from the list. To add the next receipt: add a line with a new id; never reuse an id.
- syncCarmelExpenses :2763, called every boot at :3111 after the charge sync: a trip with id or seed marker carmel-2026 gains any listed receipt whose id it does not hold. Idempotent by id. Also: (1) a receipt whose listed amount has changed takes the new amount, on the receipt and on its Spend row, unless that Spend row was hand-edited (`auto === false`); (2) a missing receipt already covered by a hand-typed Spend row (same category, amount and trip day, not planned, not seeded) is added dismissed, so Spend never shows it twice; (3) a receipt deleted from Spend stays deleted. Nothing else is written.
- Verified: `npm test` (z): exactly one dinner receipt and one dinner row after two loads; Day 1 rises by exactly 174.49 to 962.92 ($963); a changed list amount updates the row once; a hand-typed 174.49 Food row on Day 1 is not doubled; near misses (other amount, day, category) do not block it; a fresh install shows the same; shots/w390- and w1194-13-carmel-dinner-day1.png and -dinner-spend.png looked at. sf-2026 pin unchanged.
- 489 assertions (default TZ and Pacific/Auckland). Mutations, each red then restored bit-identical: idempotency check dropped; re-price not carried; re-price overwrites a hand-edited row; hand-typed check dropped; hand-typed check ignores the amount; seed-marker check dropped.

## Rough
- THE DINNER IS PENDING: $174.49 may change when the tip posts. When it does, change the amount on its line in `CARMEL_EXPENSES`; the sync carries it to the phone.
- The dinner row reads 12:00 AM (no time on the receipt, like the hotel row).
- The projection extrapolates Food from the running daily average, so one $174 dinner reads as "$174/day" on Day 1 ($1,384 projected) and "$87/day" on Day 2 ($1,123). That is the existing estimate, labelled as one; not touched.
- If the hand-typed row matched and the listed amount later changes, the hand-typed row keeps its old amount (the seeded one stays dismissed).
- Mutations did not cover every (z) assertion individually (the data-shape and gate ones have none).
- Carried: live tracking can still flip between the two legs; the line under the map is arrival-based; SF pin sits in the water at the Carmel zoom (3c); adopted phone trip keeps its own id; no trip can be deleted in the app; nothing run on a real iPhone or iPad.

## Where things live
- Carmel seed lists (charges :2638, receipts :2646), seed :2652, patches and syncs :2700–:2790; boot :3100–:3125; locate / chargeLoc :857–:895; trip map :930–:1320; footer :616.
- Tests: `npm test` (a–z + sf pin), `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. (y) smoke.mjs :1859, (z) :1955. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`. The "milemarker" cloud environment allows epicminds-eng.github.io for the live-footer check.

## Next
- More Carmel sessions and receipts are coming: one line each in `CARMEL_CHARGES` / `CARMEL_EXPENSES`, footer bump, the gates, push.
- Otherwise ON HOLD: do not start or offer another build until Chad reopens it. 3b board asks unchanged; 3c = base-map detail; later privacy build for IMPORT_SF.
