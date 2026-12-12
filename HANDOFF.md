# Mile Marker — handoff

## Status
v25 · Dec 12 · one commit on 66c6a61 (hash: `git log -1`), local Mac session, run from a BOARD-REVIEWED prompt (board of Dec 11, Chad's decisions of Dec 12). A finished trip draws only the stamps it has. Display only: no stored field, seed, seed revision or stamp changed. Earlier: v8 `a3bb833` … v23 `fac7639`, v24 `66c6a61` (`git log`). index.html 3,210 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Built (this session)
- `tripFinished(t)` (:769): more than one live stop and the last live stop arrived. Read from the stops and the log every time, never from the stored status. `tripStatus` calls it.
- On a finished trip a leg with no stored time draws no row, on the Start card too; the row is skipped, never appended empty. A leg with a stored time draws its chip as before ("Rolled <time>" on the Start card, "Left <stop> <time>" above Arrived elsewhere). A trip that is not finished draws every leg (`renderTripStops` :1337).
- On a finished trip a stamp's editor (Rolled, Left, Arrived) offers Save and no Clear; a trip that is not finished keeps Clear (`stampRow` :1408).
- One CSS rule (:344): a Start card that ends on its Wheels up row closes with `--s3` of air.
- Tests: section (v)'s `checkLegs` has a finished branch; new section (ae) covers the fresh SF trip, the seeded Carmel, a marker time planted on one leg (chip, Save-only editor, same key and date), a tick then un-tick of the last Arrived (stored status still "done", buttons back), Clear on a trip in progress, and no stamp written by opening either trip. Its fixture checks fail by name.
- SF pin, re-pinned by ruling (smoke.mjs :169): SF_PIN and the two Trip parts only. Before the re-pin the Trip text at each width differed only by removed lines, one "Rolling" and five "Leave <stop>"; Stats, Spend, the stored JSON and the active part were byte-identical.
- Verified: `npm test` and `TZ=Pacific/Auckland npm test` (last lines in the session report). Five mutations on scratch copies, each red by name with no crash. Shots at 390 and 1194 looked at: SF Start card before and after, SF middle and last cards, seeded Carmel Start and last cards, the planted chip's editor, a Carmel in progress; no horizontal scroll at 390.

## Rough
- A finished trip has no way to add a leg time. Queued as its own build (see Next).
- The final leg's button goes the moment the last stop is arrived, by tap or by location. Accepted by Chad, Dec 12.
- Un-ticking the last Arrived removes that stop's arrival time, and the pill still reads Done afterwards.
- The Wheels up date is still editable on a finished trip.
- Carried: on the map the "Sun Lakes" label overlaps the "AZ" state label (fix rides the map work, `placeLabels` :952); the sync copy keeps older label text until the next ordinary save; `templates.base` is empty; chg-022's leg follows from where the pin sits; the Left row's air is an inline style (:1378); the chip's aria-label says "tap to edit"; no trip can be deleted in the app.
- Unverified on device: Chad's stored trips on v25 (which legs carry times is not known here); the chip editor on the phone; the usual iPhone items (mail, double-tap, zoom, install, share). Headless Chromium only.

## Where things live
- tripFinished :769, renderTripStops :1337, stampRow :1408, seed revision :2366, seedStops :2562, mergeRemote :2230, retitlePack :2989, footer :617.
- Tests: `npm test`, `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. SF pin smoke.mjs :169, (v) :1619, (ae) :1805, (ac) :2493, (ad) :2648. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`.

## Next (board, Dec 11; one build and one board pass each)
- Test runner: a throw fails its own section (v26) · a bottom bar on the launch page with Trips and Info; Sync and App data move to Info; the restore link stays on Trips (v27) · Stats page, all trips combined, the bar's third item (v28) · the trip card's end date, display only (v29) · version constant + header stamp on the launch header, the Trip sub line and Info (v30) · lifetime and its map on Stats, with the stop-label rule · Ideas waits for Chad to say what it holds.
- The Stats page replaces the "All trips" card; Info replaces the Settings row. The bar grows into four: two items at v27, three at v28.
- Queued by Chad, Dec 12, its own small build; the board places it at its own pass: add a time to a finished trip's leg. His Nov 28 words: "If I forget to say I arrived I need to be able to add the time late." A leg with no time offers a quiet "Add time" that opens the time editor, dated to that leg's own day, and writes only on Save. Never a one-tap stamp.
- For the bar's board pass: a cold start reopens the last trip, not the launch page; page switching assumes one top-level page; the launch page's scroll and toast offsets assume no bar.
- Stats row: counts the SF move; miles · days · sessions · charging $, with kWh and total spend on a line under. Header stamp: the SF pin must ignore it.
- Lifetime: the frozen 262 rows with the end date on the label; the automatic feed never writes into the public page; later sessions arrive through private sync. Feed source not decided.
- Then the trip side of sf-move piece by piece (strip, progress card, Up next, five-segment control, rail, map work). No Move or Sort.
- Chad owes: what the Sync card says on each device. The navigation input is received.
- Next seeded trip: adoption also checks the departure date (board Dec 11, rule only, no code).
