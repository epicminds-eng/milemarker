# Mile Marker — handoff

## Status
v31 · Dec 12 · one commit on d359802 (hash: `git log -1`), local Mac session. Last of five builds (v27–v31) run as one batch from the board of Dec 12 (five BOARD-REVIEWED prompts; Chad's order: build all, one push at the end, he checks them together on the phone). State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Built (this batch)
- v31, the version: one constant at the top of the script, `APP={v, build}`. The footer is filled from it at boot (the element is empty in the source). The stamp "vN" is last on the grey sub line of the launch header, the Trip page and Info: an attribute set at boot and drawn by CSS, so re-rendering a line cannot wipe it and the page's text is unchanged. The launch sub line reads "N trips". To bump a build: change `APP` and nothing else; the (s) check reads the page's own constant.
- v30 `d359802`: a finished trip with no end date shows the day of its last arrival on its card (`lastArrivalDay`, `tripDates`); display only. Section (ai).
- v29 `f71b48b`: Stats, the list bar's third item. A total and a row per trip: mi · days · sessions · charging, with kWh and total spend under (`tripFigures`, `renderAllStats`, CSS under `.allstats`). Section (ah).
- v28 `ed2e93f`: the list bar, Trips and Info; Sync and App data moved untouched to `#page-info`; `listPages` + `showList(name)` show exactly one list page. Section (ag).
- v27 `c131f6c`: Add time. A leg or arrival with no stored time offers a quiet link; the editor opens empty and writes `<own day>T<hh:mm>` only on Save (`addDay`, `addLink`). Section (af). The SF pin's two Trip parts were re-pinned by ruling in this build only; v28–v31 left the pin untouched.
- Verified for every build: `npm test` and `TZ=Pacific/Auckland npm test` green, mutations red by name on scratch copies, shots at 390 and 1194 looked at. v31 also: the constant bumped alone on a scratch copy keeps every check green.

## Rough
- Add time: a late tick of Arrived still stamps today's date, and Add time only shows while no time is stored. Times entered out of order can make a day's driving figures read oddly. A finished trip's times can be changed but not removed.
- Trip card: a last stop ticked days late carries that late date onto the card. The restore link sits tight under the last trip card (it did before this batch).
- Stats: days is a plain sum, so overlapping trips count those days twice; a trip in progress adds its planned miles; a charging row removed in Spend leaves total spend but stays in charging $; the row shows whole dollars where a trip's own Stats shows cents.
- Info: the Sync card's note still says "Dormant until the sync build"; its copy was not touched.
- The repo's CLAUDE.md still says to bump the footer in index.html; since v31 that means the `APP` constant.
- Tests: after a throw, a section that leans on the one before may fail too.
- Carried: the "Sun Lakes" map label overlaps "AZ"; the sync copy keeps older label text until the next ordinary save; `templates.base` is empty; the Left row's air is an inline style; the chip's aria-label says "tap to edit"; no trip can be deleted in the app; Wheels up is editable on a finished trip.
- Unverified on device: everything since v25, above all the bar's safe-area padding, the cold start, the time editor and the stamp's look on the phone; the usual iPhone items (mail, double-tap, zoom, install, share). Headless Chromium only.

## Where things live
- App: `APP` (top of the script); `listPages`, `showList`, `activate`, `openTrip`; `tripFigures`, `renderAllStats`, `tripSummary`, `tripDates`, `lastArrivalDay`; renderTripStops (addDay), stampRow (chip, addLink); `#page-trips`, `#page-stats`, `#page-info`, `<nav>`, footer `#appVer`.
- Tests: `npm test`, `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. Runner and shared helpers in setup (`toInfo`, `toTrips`, `bootWith`, …); SF pin near the top; sections (v), (ae), (af), (ag), (ah), (ai), (s). Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`.

## Next (each with its own board pass)
- Whatever Chad finds when he checks v27–v31 on the phone comes first.
- Lifetime and its map on Stats, with the stop-label rule · Ideas (waits for Chad to say what it holds) · the trip side of sf-move piece by piece. No Move or Sort.
- Lifetime: the frozen 262 rows with the end date on the label; the automatic feed never writes into the public page. Feed source not decided. "All trips" and lifetime are different totals and are labelled apart.
- Sync: Chad's phone reads Not connected (Dec 12); other devices not reported.
- Next seeded trip: adoption also checks the departure date (rule only, no code).
