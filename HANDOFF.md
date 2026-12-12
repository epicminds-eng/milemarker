# Mile Marker — handoff

## Status
v29 · Dec 12 · one commit on ed2e93f (hash: `git log -1`), local Mac session. Third of five builds run as one batch from the board of Dec 12 (five BOARD-REVIEWED prompts; Chad's order: build all, one push at the end, he checks them together). Not pushed yet. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Built (v29, Stats)
- The list bar's third item: Trips · Stats · Info. `#page-stats` (All trips / Stats / "Every trip in the app, added up.") is one more entry in `listPages`.
- The total first in its own card, then one card with a row per trip in the Trips list's order. A row: the name; mi · days · sessions · charging, value over label; a line under with kWh and total spend. Rows are not tappable.
- `tripFigures(t)` reads one trip from the trip itself, never from the active-trip model: miles, days and total spend are `tripSummary(t)`, the trip card's own numbers; sessions, kWh and charging $ are the trip's live charges that are not planned and have kWh, the rule each trip's own Stats uses. `renderAllStats()` adds raw figures, then formats.
- No trips: "No trips to add up yet." and no total. CSS is scoped under `.allstats`, spacing from the scale.
- Tests: section (ah). A trip never opened reads the same as after it is opened; looking at Stats writes nothing. The SF pin passed untouched.
- Verified: `npm test` and `TZ=Pacific/Auckland npm test` green; five mutations red by name on scratch copies; shots at 390 and 1194 looked at.
- Earlier in this batch: v27 `c131f6c` Add time (section (af)); v28 `ed2e93f` the list bar with Trips and Info (section (ag)).

## Rough
- Days is a plain sum, so trips that overlap count those days twice. A trip in progress adds its planned miles. A charging row removed in Spend leaves total spend but stays in charging $.
- The row's dollar figures are whole dollars; each trip's own Stats shows cents.
- The Sync card's note still says "Dormant until the sync build"; its copy was not touched.
- A late tick of Arrived still stamps today's date; Add time only shows while no time is stored. A finished trip's times can be changed but not removed.
- After a throw, a test section that leans on the one before may fail too; the footer check is a literal until the version-constant build.
- Carried: the "Sun Lakes" map label overlaps "AZ"; the sync copy keeps older label text until the next ordinary save; `templates.base` is empty; the Left row's air is an inline style; the chip's aria-label says "tap to edit"; no trip can be deleted in the app; Wheels up is editable on a finished trip.
- Unverified on device: everything since v25 (Chad checks the batch at the end), above all the bar's safe-area padding and the cold start; the usual iPhone items (mail, double-tap, zoom, install, share). Headless Chromium only.

## Where things live
- App: `listPages`, `showList`, `tripFigures`, `renderAllStats`, `tripSummary`; `#page-trips`, `#page-stats`, `#page-info`, `<nav>`; stamps in renderTripStops (addDay) and stampRow (chip, addLink); footer `#appVer`.
- Tests: `npm test`, `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. Runner and shared helpers in setup; SF pin near the top; sections (v), (ae), (af), (ag), (ah). Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`.

## Next (this batch, then later)
- This batch, in order: the trip card's end date · version constant + header stamp. Then one push.
- Later, each with its own board pass: lifetime and its map on Stats, with the stop-label rule · Ideas (waits for Chad) · the trip side of sf-move piece by piece. No Move or Sort.
- Lifetime: the frozen 262 rows with the end date on the label; the automatic feed never writes into the public page. Feed source not decided. "All trips" and lifetime are different totals and are labelled apart.
- Sync: Chad's phone reads Not connected (Dec 12); other devices not reported.
- Next seeded trip: adoption also checks the departure date (rule only, no code).
