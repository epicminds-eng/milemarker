# Mile Marker — handoff

## Status
v26 · Dec 12 · one commit on 29b97e1 (hash: `git log -1`), local Mac session, run from a BOARD-REVIEWED prompt (board of Dec 12). Test-only: the test runner changed; the app changed by its footer line and nothing else. Earlier: v8 `a3bb833` … v24 `66c6a61`, v25 `29b97e1` (`git log`). index.html 3,210 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Built (this session)
- tests/smoke.mjs: every block that prints a heading is a section. `section(heading, fn)` registers it; `runSections()` runs them all in file order from one awaited loop (smoke.mjs :236–:252, called at :2805), so none can be left out or left un-awaited.
- A throw fails its own section by name ("FAIL <heading> threw — <error>; the rest of it did not run", stack under it, on stdout) and the rest still run. Then only the viewport (390) and the dialog answer (dismiss) are put back.
- An un-awaited rejection is recorded as one failure and the run goes on. The tail always runs. A red run prints a "threw:" line above the summary; the last line keeps its shape and the exit code is non-zero.
- Helpers that more than one section calls live in setup (noTilde, onDay, lsState, bootWith, stopCards, storedTrip, tapIn, setStamp, legPlacement); each needs only `page`. Four values one section sets and a later one reads are declared in setup and assigned where they always were. Section bodies kept their indent; no check was renamed, added or removed.
- Verified: `npm test` and `TZ=Pacific/Auckland npm test` (last lines in the session report); in each zone the whole output is byte-identical to the run before the change. The SF pin passes with no re-pin. Footer looked at in one shot at 390 and one at 1194.
- Proof, on scratch copies of the committed files plus one line each: a throw mid-(v), a throw inside a 1194 loop, a rejected wait in (g), and a throw in the SF pin block. Each named its own section, every heading still printed in order, no check failed outside the planted section, and the run exited non-zero. An un-awaited rejection was recorded the same way. The repo file never carried a plant.

## Rough
- After a throw, a section that leans on what the one before left behind may fail too (Chad's decision, Dec 12). Sections that do not start from their own boot: (c) (e) (g) (h) (q) (w) (y) (z) (ab) (ac) (s).
- A dead page still costs each later wait its full 30 s timeout; the fixture-generator call has no timeout; a throw in setup or in the tail still ends the run (it says so by name and prints the last line).
- The footer check is a literal string until the version-constant build.
- From v25: a finished trip has no way to add a leg time (next build); the final leg's button goes the moment the last stop is arrived; un-ticking the last Arrived removes that stop's arrival time and the pill still reads Done; Wheels up is still editable on a finished trip.
- Carried: the "Sun Lakes" map label overlaps the "AZ" state label (fix rides the map work, `placeLabels` :952); the sync copy keeps older label text until the next ordinary save; `templates.base` is empty; chg-022's leg follows from where the pin sits; the Left row's air is an inline style (:1378); the chip's aria-label says "tap to edit"; no trip can be deleted in the app.
- Unverified on device: Chad's stored trips on v25 and later; the chip editor on the phone; the usual iPhone items (mail, double-tap, zoom, install, share). Headless Chromium only.

## Where things live
- App: tripFinished :769, renderTripStops :1337, stampRow :1408, seed revision :2366, seedStops :2562, mergeRemote :2230, retitlePack :2989, footer :617.
- Tests: `npm test`, `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. Runner :236, SF pin :172, (v) :1711, (ae) :1854, (ac) :2549, (ad) :2705. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`.

## Next (board, Dec 12; one build and one board pass each; only the next build is numbered)
- Add time (v27). Chad, Dec 12: both legs and arrivals, and it works before the trip is finished. The editor is dated to that leg's or stop's own day and writes only on Save. Never a one-tap stamp. His Nov 28 words: "If I forget to say I arrived I need to be able to add the time late." If that is too much for one verified build, the board splits it and says which half ships first. Its board pass also rules what the SF pin guards, since the Trip text moves again.
- Then: a bottom bar on the launch page with Trips and Info (Sync and App data move to Info; the restore link stays on Trips) · Stats page, all trips combined, the bar's third item · the trip card's end date, display only · version constant + header stamp on the launch header, the Trip sub line and Info · lifetime and its map on Stats, with the stop-label rule · Ideas waits for Chad to say what it holds.
- The Stats page replaces the "All trips" card; Info replaces the Settings row. Stats row: counts the SF move; miles · days · sessions · charging $, with kWh and total spend on a line under. Header stamp: the SF pin must ignore it.
- For the bar's board pass: a cold start reopens the last trip, not the launch page; page switching assumes one top-level page; the launch page's scroll and toast offsets assume no bar.
- Lifetime: the frozen 262 rows with the end date on the label; the automatic feed never writes into the public page; later sessions arrive through private sync. Feed source not decided.
- Then the trip side of sf-move piece by piece (strip, progress card, Up next, five-segment control, rail, map work). No Move or Sort.
- Sync: Chad's phone reads Not connected (Dec 12); other devices not reported.
- Next seeded trip: adoption also checks the departure date (board Dec 11, rule only, no code).
