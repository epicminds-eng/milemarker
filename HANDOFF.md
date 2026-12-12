# Mile Marker — handoff

## Status
v24 · Dec 11 · one commit on fac7639 (hash: `git log -1`), local Mac session, run from a BOARD-REVIEWED prompt (board of Dec 11). One stop's short label is its town, and Trip, Stats, Spend and the stored JSON were re-pinned by that ruling. No engine, layout or CSS change. Earlier: v8 `a3bb833` … v22 `ae959ff`, v23 `fac7639` (`git log`). index.html 3,198 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Built (this session)
- The SF trip's Sun Lakes stop (:2421) has the short label "Sun Lakes". Its id is unchanged. The label is drawn on the next card's miles line and Leave button, on the map, on the progress strip, in Stats day rows and in Spend day heads.
- The seed revision is "sf-move v118 a0489f4 r3" (:2354), so a stored trip is rewritten from the seed on its next load, as on every revision; a sync merge re-applies the seed's stops (v22).
- Also edited: two code comments, six lines of tests/smoke.mjs (fixtures, comments, one test name), one mockup row, one doc cell.
- Tests: section (ac) plants a marker short on its seed stops and asserts every live stop's short is the seed's own after boot; a second planted trip, stored at the previous revision, must be brought forward too.
- SF pin, re-pinned by ruling (smoke.mjs :165): SF_PIN and the Trip, Stats, Spend and json parts at both widths. Before the re-pin every changed line of Trip, Stats and Spend differed by that label alone, every number in them was identical, and the stored JSON matched once the revision and that stop's short were masked. It was the first time Stats and Spend moved since v7, so the separate "still v7's" check and its list were retired with the ruling.
- Verified: `npm test` and `TZ=Pacific/Auckland npm test` (last lines in the session report). Shots at 390 and 1194 looked at: the card after that stop, the map, the progress strip, Stats day rows, a Spend day head; no horizontal scroll at 390. One mutation on a scratch copy, red by name: the revision left unchanged.

## Rough
- **On the map the "Sun Lakes" label overlaps the "AZ" state label at both widths** (the stop label stays readable; the state label is partly covered). Accepted by Chad for v24. The fix is its own small build, placed with the map work: stop labels also avoid state labels, using the placement pass the map already has (`placeLabels` :945).
- The sync copy keeps older label text until the next ordinary save; a sync merge re-applies the seed locally but queues no push.
- The catalogue is the SF move's inventory; `templates.base` is still empty and the base list for future trips is the pack-templates build.
- Carried: chg-022 sits on the leg into the Sun Lakes stop because of where the pin sits, not by a rule that places a charge by its day; the Left row's air is an inline style (:1368); a finished trip still offers "Leave …" for a leg with no stamp; the chip's aria-label says "tap to edit"; no trip can be deleted in the app.
- Unverified on device: the stored trip brought forward on the phone's first load of v24; the map label on a real screen; the Leave button and the Left chip's editor; the usual iPhone items (mail, double-tap, zoom, install, share). Headless Chromium only.

## Where things live
- Seed revision :2354, IMPORT_SF stops :2416–:2440, seedStops :2550, mergeRemote :2218, map label placement :936–:966; catalogue :2356, retitlePack :2977; footer :616.
- Tests: `npm test`, `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. SF pin smoke.mjs :148–:166, (ac) :2370, (ad) :2525. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`.

## Next (Chad's order, Dec 11)
- One build each: a finished trip draws no row for a leg with no stamp · test runner (a throw fails its own section; list the names shared across sections first) · "All trips" card · version constant + header stamp · lifetime.
- Then the trip side of sf-move piece by piece: strip, progress card, Up next, five-segment control, rail, Settings row, then the map work, which carries the label rule above. No Move or Sort. One version number per commit.
- All trips card: counts the SF move; row is miles · days · sessions · charging $, with kWh and total spend on a line under.
- Header stamp: the Trip page's sub line; the SF pin must ignore it.
- Lifetime: the frozen 262 rows with the end date on the label; sites are counted as pins. The automatic feed never writes into the public page; later sessions arrive through private sync. Feed source not decided.
- Chad owes: the bottom-row navigation screenshot (before the Settings row), and what the Sync card says on each device.
- Next seeded trip: adoption also checks the departure date (board Dec 11, rule only, no code).
