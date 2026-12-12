# Mile Marker — handoff

## Status
v30 · Dec 12 · one commit on f71b48b (hash: `git log -1`), local Mac session. Fourth of five builds run as one batch from the board of Dec 12 (five BOARD-REVIEWED prompts; Chad's order: build all, one push at the end, he checks them together). Not pushed yet. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Built (v30, the trip card's end date)
- `tripDates(t)`: a finished trip with no end date ends on the day of its last arrival, when that day is on or after the depart date (`lastArrivalDay`). The day is the first ten characters of the stored local time, never an instant, so it reads the same in every zone. Anything else still draws "…". A trip with an end date keeps it.
- Display only: nothing is stored and the day count is untouched. The seeded SF trip's card now reads "Sept 6 – Sept 11, 2026".
- Tests: section (ai); the SF card's check in (f) was rewritten by the ruling, its expected text built from the stored trip. The SF pin passed untouched.
- Verified: `npm test` and `TZ=Pacific/Auckland npm test` green; three mutations red by name on scratch copies (the instant-parse one in both zones); shots at 390 and 1194 looked at.
- Earlier in this batch: v27 `c131f6c` Add time (af); v28 `ed2e93f` the list bar with Trips and Info (ag); v29 `f71b48b` Stats, all trips combined (ah): `tripFigures`, `renderAllStats`, CSS under `.allstats`.

## Rough
- A last stop ticked days late carries that late date onto the card. The restore link sits tight under the last trip card (it did before this batch).
- On Stats, days is a plain sum, so trips that overlap count those days twice. A trip in progress adds its planned miles. A charging row removed in Spend leaves total spend but stays in charging $.
- The row's dollar figures are whole dollars; each trip's own Stats shows cents.
- The Sync card's note still says "Dormant until the sync build"; its copy was not touched.
- A late tick of Arrived still stamps today's date; Add time only shows while no time is stored. A finished trip's times can be changed but not removed.
- After a throw, a test section that leans on the one before may fail too; the footer check is a literal until the version-constant build.
- Carried: the "Sun Lakes" map label overlaps "AZ"; the sync copy keeps older label text until the next ordinary save; `templates.base` is empty; the Left row's air is an inline style; the chip's aria-label says "tap to edit"; no trip can be deleted in the app; Wheels up is editable on a finished trip.
- Unverified on device: everything since v25 (Chad checks the batch at the end), above all the bar's safe-area padding and the cold start; the usual iPhone items (mail, double-tap, zoom, install, share). Headless Chromium only.

## Where things live
- App: `listPages`, `showList`, `tripFigures`, `renderAllStats`, `tripSummary`, `tripDates`, `lastArrivalDay`; `#page-trips`, `#page-stats`, `#page-info`, `<nav>`; stamps in renderTripStops (addDay) and stampRow (chip, addLink); footer `#appVer`.
- Tests: `npm test`, `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. Runner and shared helpers in setup; SF pin near the top; sections (v), (ae), (af), (ag), (ah), (ai). Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`.

## Next (this batch, then later)
- This batch: version constant + header stamp. Then one push.
- Later, each with its own board pass: lifetime and its map on Stats, with the stop-label rule · Ideas (waits for Chad) · the trip side of sf-move piece by piece. No Move or Sort.
- Lifetime: the frozen 262 rows with the end date on the label; the automatic feed never writes into the public page. Feed source not decided. "All trips" and lifetime are different totals and are labelled apart.
- Sync: Chad's phone reads Not connected (Dec 12); other devices not reported.
- Next seeded trip: adoption also checks the departure date (rule only, no code).
