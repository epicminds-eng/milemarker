# Mile Marker — handoff

## Status
v27 · Dec 12 · one commit on 2ded3c7 (hash: `git log -1`), local Mac session. First of five builds run as one batch from the board of Dec 12 (five BOARD-REVIEWED prompts; Chad's order: build all, one push at the end, he checks them together). Not pushed yet. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Built (v27, Add time)
- A leg or an arrival with no stored time offers a quiet "Add time" link (`.addtime`, text weight, no pill). Its own text is always "Add time"; the grey prefix (Rolled, Left <stop>, Arrived) is drawn by CSS from `data-l`.
- It opens the time editor empty, with Save and Cancel and no Clear. Nothing is written on the tap, on Cancel, or on a Save with no time.
- Save writes `<own day>T<hh:mm>`: the day in the header of the card of the stop the leg reaches (for an arrival, that stop's card), never the clock's date. A leg writes `log.rolled[<stop reached>]`; an arrival writes `log.arrivedAt[id]` and ticks the stop. Both refresh the stored status.
- A finished trip offers the link for every missing time (it still draws no Rolling or Leave). A trip that is not finished offers it beside the live button, and only once that leg's or stop's day is today or earlier (`addDay` in `renderTripStops`, `addLink` in `stampRow`).
- Tests: section (af); the stamp helpers in setup leave the link out of their lists. One v25 check retired by ruling (the Start card's closing air: that card now ends on its Add time row).
- SF pin, re-pinned by ruling: the two Trip parts only. Before the re-pin the Trip text with every "Add time" line deleted was byte-identical to v26's, and the number deleted (11) was the number of missing times in the stored trip.
- Verified: `npm test` and `TZ=Pacific/Auckland npm test` green; six mutations red by name on scratch copies; shots at 390 and 1194 looked at (SF cards, the open editor, a Carmel in progress).

## Rough
- A late tick of Arrived still stamps today's date; the chip's editor changes only the clock. Add time is the way to get the right day, and it only shows while no time is stored.
- Times entered out of order can make a day's driving figures read oddly.
- A finished trip's times can be changed but not removed (v25).
- From v26: after a throw, a test section that leans on the one before may fail too; the footer check is a literal until the version-constant build.
- Carried: the "Sun Lakes" map label overlaps "AZ"; the sync copy keeps older label text until the next ordinary save; `templates.base` is empty; the Left row's air is an inline style; the chip's aria-label says "tap to edit"; no trip can be deleted in the app; Wheels up is editable on a finished trip.
- Unverified on device: everything since v25 (Chad checks the batch at the end); the usual iPhone items (mail, double-tap, zoom, install, share). Headless Chromium only.

## Where things live
- App: tripFinished, renderTripStops (addDay), stampRow (chip, addLink), `.addtime` CSS, footer `#appVer`.
- Tests: `npm test`, `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. Runner and shared helpers in setup; SF pin near the top; sections (v), (ae), (af). Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`.

## Next (this batch, then later)
- This batch, in order: a bottom bar on the launch page with Trips and Info (Sync and App data move to Info; the restore link stays on Trips) · Stats page, all trips combined, the bar's third item · the trip card's end date · version constant + header stamp. Then one push.
- Later, each with its own board pass: lifetime and its map on Stats, with the stop-label rule · Ideas (waits for Chad) · the trip side of sf-move piece by piece. No Move or Sort.
- Stats row: counts the SF move; miles · days · sessions · charging $, with kWh and total spend on a line under.
- Lifetime: the frozen 262 rows with the end date on the label; the automatic feed never writes into the public page. Feed source not decided.
- Sync: Chad's phone reads Not connected (Dec 12); other devices not reported.
- Next seeded trip: adoption also checks the departure date (rule only, no code).
