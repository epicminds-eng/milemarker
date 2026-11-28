# Mile Marker — handoff

## Status
v10 · Nov 28 · one commit on 791df65 (hash: `git log -1`), cloud session. Display-only change to the stop cards: Rolling on the stop you leave, Arrived on the stop you reach. Earlier today: v8 engine `a3bb833`, v9 Carmel seed `95bb969`, merged as `791df65`. index.html 2,964 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`). SF seed still sf-move v118 `a0489f4`.

## Board waiver (v10 only)
Chad waived the board for this ONE UI change on Nov 28: he was on the road, /board is Mac-only, and he wanted it the same day. There is no BOARD-REVIEWED line for v10. The waiver covers v10 and nothing after it; the Board room rule in CLAUDE.md stands.

## Built (this session)
- Stop cards, renderTripStops :1277 and stampRow :1335. The Rolling button and the Rolled pill for the leg from stop i to stop i+1 draw on card i. The start card has Wheels up and that first leg's Rolling / Rolled, and no Arrived row or Arrived time. Middle cards have Arrived, the Arrived time, then Rolling / Rolled for the leg out. The last card has Arrived and its time only. Verified: `npm test` (v); shots/w390-9-rolling-carmel.png and w1194-9-rolling-carmel.png looked at.
- Display only. Stamps are stored exactly as before: `log.rolled[<stop the leg reaches>]`, `log.arrived` and `log.arrivedAt[<stop reached>]`. tripStatus, stats and auto-arrive are untouched, so a stamp made before v10 shows on the card being left with no migration. Verified: (v) a pre-set `log.rolled.carmel` reads "Rolled 12:57 PM" on the start card and still feeds Day 1's stats; Rolling tapped on the Carmel card writes `log.rolled["home-return"]`; the pill's Save and Clear hit the same keys.
- sf-2026 pin re-pinned for the two Trip parts only (`SF_PIN` smoke.mjs :154). Checked against the v7 capture line by line: the stored JSON, Stats and Spend text are identical; the Trip text differs by the six Rolling buttons each sitting one card earlier and by the start card's Arrived row being gone, nothing else. `SF_V7_PARTS` :156 keeps the unchanged parts pinned to v7.
- 400 assertions (default TZ and Pacific/Auckland). Mutations, each red then restored bit-identical: Rolling back on the destination card; start shows an Arrived row; start shows a stored Arrived time; last card shows Rolling; Arrived time after the Rolled pill; middle stops lose Arrived; Rolling writes the card's own stop; the pill edits the card's own stop; start's Rolling writes a start key; stats read the stamp from the stop left; Arrived stamps the stop before; a tilde on Rolling; a console error; Stats text changed.

## Rough
- The start stop can still carry stored Arrived data (auto-arrive sets it on a fix at home); it is simply not drawn. A start card that was ticked Arrived before v10 can no longer be unticked in the UI.
- (v) taps Rolling at the real clock, so its stamps read whatever time the suite runs; assertions match the shape, not the time.
- Carried from v9: miles are 120 est. each way (OSRM blocked in the cloud box); the hotel row reads 12:00 AM; the adopted phone trip keeps its own id (two Carmels if Gist sync ever wakes); the map draws Carmel as a speck; no trip can be deleted in the app; nothing run on a real iPhone or iPad.

## Where things live
- Stop cards :1277–:1355; day ↔ stop :874–:900; day figures :1361–:1415; onFix :1614; currentDay :1833; Carmel seed :2553–:2625; boot :2942–:2960; footer :616.
- Tests: `npm test` (a–v + sf pin), `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. (t) smoke.mjs :1339, (u) :1458, (v) :1599. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`. The "milemarker" cloud environment allows epicminds-eng.github.io for the live-footer check.

## Next
- ON HOLD again after v10. Do not start or offer the next build until Chad reopens it.
- Charges for Carmel get baked in later from Tesla history (no charge form until Build 6).
- 3b board asks (unchanged): Sync and App data behind one closed "Settings" row on Trips; no manual import steps; five-segment bottom-row control, port #11, header version stamp, sub-tab persisted. 3c = map auto-fit. Later privacy build: the street address, Expedia number and Mom's coordinates in IMPORT_SF.
