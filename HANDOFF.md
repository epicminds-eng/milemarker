# Mile Marker — handoff

## Status
v12 · Nov 28 · two commits on 62ac41b, cloud session: v11 data `a4851b0` (Carmel road line and road miles) then v12 UI (this commit; hash: `git log -1`): the trip map opens zoomed to the route. Earlier today: v8 `a3bb833`, v9 `95bb969`, v10 `e541cd5`. index.html 3,039 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`). SF seed still sf-move v118 `a0489f4`.

## Board waiver (v11 and v12 only)
Chad waived the board for these two changes on Nov 28: on the road, /board is Mac-only. There is no BOARD-REVIEWED line. For v11 he also overrode the board's v9 ruling "the seed carries no route arrays". The waiver covers v11 and v12 and nothing after; the Board room rule in CLAUDE.md stands. (v10 ran on its own one-change waiver.)

## Built (this session)
- v11 (a4851b0): IMPORT_CARMEL :2614 carries `CARMEL_ROUTE_DOWN` / `_BACK` (:2596, 32 points a leg), 123 mi each way, miSrc "osrm"; patchCarmelRoute :2684 (boot :3023, once, `state.meta.carmelRouteV1`) gives a trip seeded earlier the route where a stop has none and road miles only where miSrc is still "est". Verified: `npm test` (w).
- v12 fit, fitView :1163: the opening view (`HOME`) is the bounding box of every stop and route point fitted inside the visible box with 30 / 26 map units of room for pins and labels; fewer than two stops keeps the whole map. It is a scale + translate on the existing zoom layer: proj(), the route model and stored data are untouched. syncHome :1175 snaps to it for a new trip or when the view was still on it, so a re-render or resize never undoes a pinch. Verified: (x) at 390 and 1194; shots/w390- and w1194-11-map-carmel.png, -carmel-live.png and -map-sf.png looked at.
- v12 Reset, resetMapZoom :1238: returns to `HOME`, not the whole-US view. The Reset button and one-finger panning now key off "away from the opening view" (in or out) instead of "above 1×"; on the opening view one finger still scrolls the page. Pinch reaches 5× past the opening view (`ZMAX`) and back out to the whole map.
- v12 scaling fix (the first fitted screenshot showed a blob: at 16× the road drew 40 units wide and state borders 11): applyZoom :1200 now keeps the three route strokes and the state borders at their 1× weight on screen (`ZSTROKE` :1162, inline stroke-width ÷ zoom), and the state abbreviations are counter-scaled like the pins. No CSS rule changed. This also applies when pinching the SF trip: its line no longer thickens with zoom.
- sf-2026 pin unchanged from v10 (stored JSON, Stats, Spend still v7's; Trip text as v10). 449 assertions (default TZ and Pacific/Auckland). v12 mutations, each red then restored bit-identical: fit returns the whole map; Reset goes to whole-US; fit ignores route points; two-stop guard dropped; one finger pans at home; Reset shows above 1×; strokes scale again; labels scale again; re-render always snaps; no refit on a new trip; no padding; zoom ceiling left at 5×.

## Rough
- Both Carmel legs follow the same road, so live tracking can still flip between them (locate() takes the nearest point on the whole line).
- The base map is still sf-move's coarse outline: at the Carmel zoom the San Francisco pin sits in the water and the coast is a few straight edges. That is 3c.
- v12 mutations covered the fit, Reset and ten neighbours, not every (x) assertion: the pan-distance, Reset-shows-after-pinch and gate assertions have no mutation of their own.
- Pinch and pan were tested with synthetic pointer events in Chromium, not fingers; nothing run on a real iPhone or iPad.
- Carried: the road lines end on the highway (0.8 mi from the SF pin, 2.4 mi from the Carmel pin); miles are OSRM's, fetched outside this box; hotel row reads 12:00 AM; adopted phone trip keeps its own id; no trip can be deleted in the app.

## Where things live
- Trip map :912–:1300 (fit and zoom :1150–:1300); Carmel seed and patch :2586–:2705; boot :3016–:3035; stop cards :1310–:1390; footer :616.
- Tests: `npm test` (a–x + sf pin), `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. (w) smoke.mjs :1664, (x) :1738. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`. The "milemarker" cloud environment allows epicminds-eng.github.io for the live-footer check.

## Next
- ON HOLD again after v12. Do not start or offer the next build until Chad reopens it.
- 3b board asks (unchanged); 3c = base-map detail. Later privacy build: the street address, Expedia number and Mom's coordinates in IMPORT_SF.
