# Mile Marker — handoff

## Status
v28 · Dec 12 · one commit on c131f6c (hash: `git log -1`), local Mac session. Second of five builds run as one batch from the board of Dec 12 (five BOARD-REVIEWED prompts; Chad's order: build all, one push at the end, he checks them together). Not pushed yet. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Built (v28, the list bar)
- One `<nav>` with two sets of items. On the list pages it shows Trips and Info (`.list-item`); inside a trip it shows the trip's own four (`.trip-item`), as before.
- Info (`#page-info`): the launch-style header (Mile Marker / Info / "Sync and app data"), then the Sync card and the App data card, moved untouched. The Trips page keeps the trip list, the restore link and New trip.
- Page switching: `listPages` is the one list of top-level pages; `showList(name)` shows exactly one of them and clears every other page; `showTrips()` calls it. A cold start still reopens the last trip. An sf-move paste is made on Info and stays there; a Mile Marker paste reloads as before.
- The list's scroll area and toasts now sit above the bar, as they do inside a trip.
- Tests: section (ag); `toInfo()` and `toTrips()` in setup carry every test that uses the data card. "(a) tab bar hidden" retired by ruling. The SF pin passed untouched.
- Verified: `npm test` and `TZ=Pacific/Auckland npm test` green; four mutations red by name on scratch copies; shots at 390 and 1194 looked at (Trips with the bar, Info).
- v27 (c131f6c): a missing leg or arrival time offers "Add time", dated to its own day, written only on Save (section (af)).

## Rough
- Two items sit at the quarter points of a 390 screen until Stats makes three (next build).
- The Sync card's note still says "Dormant until the sync build"; its copy was not touched.
- A late tick of Arrived still stamps today's date; Add time only shows while no time is stored. Times entered out of order can make a day's driving figures read oddly. A finished trip's times can be changed but not removed.
- After a throw, a test section that leans on the one before may fail too; the footer check is a literal until the version-constant build.
- Carried: the "Sun Lakes" map label overlaps "AZ"; the sync copy keeps older label text until the next ordinary save; `templates.base` is empty; the Left row's air is an inline style; the chip's aria-label says "tap to edit"; no trip can be deleted in the app; Wheels up is editable on a finished trip.
- Unverified on device: everything since v25 (Chad checks the batch at the end), above all the bar's safe-area padding and the cold start; the usual iPhone items (mail, double-tap, zoom, install, share). Headless Chromium only.

## Where things live
- App: `listPages`, `showList`, `activate`, `openTrip`; `#page-trips`, `#page-info`, `<nav>`; stamps in renderTripStops (addDay) and stampRow (chip, addLink); footer `#appVer`.
- Tests: `npm test`, `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. Runner and shared helpers in setup; SF pin near the top; sections (v), (ae), (af), (ag). Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`.

## Next (this batch, then later)
- This batch, in order: Stats page, all trips combined, the bar's third item · the trip card's end date · version constant + header stamp. Then one push.
- Later, each with its own board pass: lifetime and its map on Stats, with the stop-label rule · Ideas (waits for Chad) · the trip side of sf-move piece by piece. No Move or Sort.
- Stats row: counts the SF move; miles · days · sessions · charging $, with kWh and total spend on a line under.
- Lifetime: the frozen 262 rows with the end date on the label; the automatic feed never writes into the public page. Feed source not decided.
- Sync: Chad's phone reads Not connected (Dec 12); other devices not reported.
- Next seeded trip: adoption also checks the departure date (rule only, no code).
