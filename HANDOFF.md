# Mile Marker — handoff

## Status
v13 · Nov 28 · one commit on 368fae1 (hash: `git log -1`), cloud session. The Carmel trip's first charging session (Gilroy), a boot sync that delivers seeded sessions to a trip already on the phone, and one engine fix the data needed. Earlier today: v8 `a3bb833`, v9 `95bb969`, v10 `e541cd5`, v11 `a4851b0`, v12 `94d6811`. index.html 3,087 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Board waiver
v13 ran under Chad's trip waiver, as his Nov 28 message put it: "Data-only update under Chad's trip waiver". No BOARD-REVIEWED line. Earlier waivers the same day: v10 (one UI change), v11 + v12 (road line, map fit). The Board room rule in CLAUDE.md stands for anything not named by a waiver. NOTE: v13 is not purely data. See "Engine fix" below; Chad was told in the session report.

## Built (this session)
- `CARMEL_CHARGES` :2638: ONE LINE PER SESSION, in the shape and id convention of IMPORT_SF's charges. First line: `chg-001` Gilroy, CA – Arroyo Cir, 2026-11-28 14:49, 40.64 kWh at $0.49, $19.91, 23 min; coordinates approximate, from the address. IMPORT_CARMEL :2643 takes its charges from the list. To add the next session: add a line with the next id (`chg-002`, …); never reuse or renumber an id.
- syncCarmelCharges :2733, called every boot at :3071 after the seed and the route patch: a trip with id or seed marker carmel-2026 gains any listed session whose id it does not hold. Idempotent by id; a row already there (edited, retired, dismissed from Spend) is never replaced. Only `trip.charges` is written. No spend row is added: Spend and Stats pick the session up the way they pick up every charge. Verified: `npm test` (y): exactly one Gilroy charge after two loads; Day 1 Stats 1 stop, 23 min, $19.91; one Spend row on Day 1 at Carmel ($788 with the hotel); fresh install the same; shots/w390- and w1194-12-carmel-charge.png and -charge-spend.png looked at.
- Engine fix, chargeLoc :884 (and `locate(p, onlyLeg)` :857): with the data alone the Gilroy session snapped to the DRIVE HOME, because both legs share that road: Trip progress read "168 mi · 68%" and Day 1's longest stint 168 mi. A dated session now belongs to the leg its day drives, when that leg passes about as close to the charger as the nearest point AND the two answers lie further apart along the route than their distances from the charger explain (a doubled road). routePos :1567 and the day stints use it. Verified: (y) Day 1 reads 78 mi · 32%; the same charger dated Day 3 resolves to 168; no sf-2026 session moves (Chandler by Mom's, the near miss, stays put); sf-2026 pin unchanged.
- 472 assertions (default TZ and Pacific/Auckland). Mutations, each red then restored bit-identical: idempotency check dropped; seed-marker check dropped; day rule removed; day rule always wins; sync also writes a spend row.

## Rough
- The line under the map still reads "0 of 246 mi" until a stop is ticked Arrived (it is arrival-based) while Trip progress reads 78 mi from the charger. Same behaviour as the SF trip had; not touched.
- If a charging row for this session was typed into Spend by hand, Spend now shows both; delete the hand-typed one.
- LIVE TRACKING on the doubled road is still unfixed: a fix is undated, so locate() can still flip between the way down and the way home.
- Carried: SF pin sits in the water at the Carmel zoom (3c); hotel row reads 12:00 AM; adopted phone trip keeps its own id; no trip can be deleted in the app; nothing run on a real iPhone or iPad.

## Where things live
- locate / chargeLoc :857–:895; trip map and fit :930–:1320; routePos :1567; Carmel seed, charges, patches :2586–:2750; boot :3062–:3085; footer :616.
- Tests: `npm test` (a–y + sf pin), `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. (y) smoke.mjs :1859. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`. The "milemarker" cloud environment allows epicminds-eng.github.io for the live-footer check.

## Next
- More Carmel sessions are coming on the drive home: one line each in `CARMEL_CHARGES`, footer bump, the gates, push.
- Otherwise ON HOLD: do not start or offer another build until Chad reopens it. 3b board asks unchanged; 3c = base-map detail; later privacy build for IMPORT_SF.
