# Mile Marker — handoff

## Status
v11 · Nov 28 · commit 1 of 2 on 62ac41b (hash: `git log`), cloud session. Data only: the Carmel trip's road line and road miles. v12 (trip map opens zoomed to the route) is the next commit of the same session. Earlier today: v8 `a3bb833`, v9 `95bb969`, v10 `e541cd5`. index.html 3,006 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`). SF seed still sf-move v118 `a0489f4`.

## Board waiver (v11 and v12 only)
Chad waived the board for these two changes on Nov 28: on the road, /board is Mac-only. There is no BOARD-REVIEWED line. For v11 he also overrode the board's v9 ruling "the seed carries no route arrays": he wants the highway drawn. The waiver covers v11 and v12 and nothing after; the Board room rule in CLAUDE.md stands. (v10 ran on its own one-change waiver.)

## Built (this session)
- IMPORT_CARMEL :2581: the carmel stop carries `CARMEL_ROUTE_DOWN` and the home-return stop `CARMEL_ROUTE_BACK` (:2563, 32 points each, [lat,lng]), both 123 mi with miSrc "osrm" (the "road" badge). Source: OSRM, fetched by Claude chat on 2026-11-28 and simplified; US-101 → CA-156 → CA-1 via Gilroy. Total 246. Verified: `npm test` (w), (u); shots/w390-10-carmel-road.png and w1194-10-carmel-road.png looked at (246 mi; the line is still a speck at US scale until v12).
- patchCarmelRoute :2651, called at :2990 right after seedCarmel. Once per install (`state.meta.carmelRouteV1`): on the trip with id or seed marker carmel-2026, the carmel and home-return stops get the route when they have none, and 123 / "osrm" only when miSrc is still "est". A hand-edited mile value and an existing route are kept. Nothing else is touched: stamps, log, spend, expenses, dates, active trip. Verified: (w) a pre-v11 adopted trip with a rolled stamp gains both routes and 246 and keeps the stamp; second load changes nothing; hand edit survives; flag stops a second run; a trip without the marker is left alone; fresh install shows 246 with a road line of more than two points a leg.
- sf-2026 pin unchanged from v10 (stored JSON, Stats, Spend still v7's).
- 416 assertions (default TZ and Pacific/Auckland). Mutations, each red then restored bit-identical: flag check dropped; est-only rule dropped; route-absent rule dropped; marker check dropped; flag never set; patch clears stamps; patch drops a stop field; patch re-runs and appends; lines swapped and 124 mi; shared points; line cut to two ends; tilde on the road badge; console error.

## Rough
- Both legs follow the same road, so live tracking can still flip between them: locate() takes the nearest point on the whole line, and the way down and the way back lie on top of each other.
- The road lines start and end on the highway, about 0.8 mi from the city-level San Francisco pin and about 2.4 mi from the Carmel pin; the map joins each pin to the line with a straight segment.
- The miles are OSRM's, fetched outside this box (router.project-osrm.org is blocked here); they were not re-measured in the build.
- Carried: the hotel row reads 12:00 AM; the adopted phone trip keeps its own id (two Carmels if Gist sync ever wakes); no trip can be deleted in the app; a start card ticked Arrived before v10 cannot be unticked; nothing run on a real iPhone or iPad.

## Where things live
- Carmel seed :2553–:2670; boot :2983–:3002; stop cards :1277–:1355; day ↔ stop :874–:900; trip map :903–:1230; footer :616.
- Tests: `npm test` (a–w + sf pin), `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. (u) smoke.mjs :1458, (v) :1599, (w) :1664. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`. The "milemarker" cloud environment allows epicminds-eng.github.io for the live-footer check.

## Next
- Commit 2 of this session: v12, the trip map opens fitted to the route; then one PR to main.
- After v12 the hold returns: do not start or offer the next build until Chad reopens it.
- 3b board asks (unchanged); 3c = base-map detail. Later privacy build: the street address, Expedia number and Mom's coordinates in IMPORT_SF.
