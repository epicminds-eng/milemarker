# Mile Marker — handoff

## Status
v23 · Dec 11 · one commit on ae959ff (hash: `git log -1`), local Mac session, run from a BOARD-REVIEWED prompt (board of Dec 11). The pack catalogue reads kinds of things and stored pack labels are brought forward. No engine, Trip, Stats, Spend or CSS change; the SF pin is untouched. Earlier: v8 `a3bb833` … v21 `3109e71`, v22 `ae959ff` (`git log`). index.html 3,197 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Built (this session)
- `SF_PACK_CATALOGUE` (:2355): eighteen rows read as kinds of things (a laptop, a headset, camera bodies, two suitcases, two backup sets and so on), with no maker or model, no place and no person. The catalogue no longer carries a documents group. No id was renamed; every row left in the catalogue keeps the id it had.
- Rows already on a device stay as they are: a stored row whose id the catalogue does not carry keeps its text, its group and its tick, on every path. Such rows no longer arrive by themselves on a new device or from a paste.
- `retitlePack(t)` (:2976): on the SF trip, a stored row whose id is in the catalogue takes the catalogue's label. It writes the label and nothing else. It runs at boot (:3176, saving only when a label changed) and after a sync merge that changed something (:2237, beside seedStops). An sf-move paste already builds its rows from the catalogue.
- Tests, section (ad) (smoke.mjs :2513): a catalogue rule (unique ids, non-empty labels, no documents group); a fresh install's stored SF trip is byte-identical after a reload; a planted store with a catalogue row, a typed row and an uncatalogued row, each with marker text and a tick, checked after boot (and a second load), after a sync merge with a newer remote row, and after an sf-move paste. Fixtures carry markers only.
- Verified: `npm test` and `TZ=Pacific/Auckland npm test` (last lines in the session report); `SHOTS=1 npm test`; shots/w390- and w1194-18-pack-after-paste looked at: the reworded row reads as a kind, the kept rows hold their text and ticks, group heads unchanged. The id list matched the one captured before the edit apart from the removed group, same order. Three mutations on scratch copies, each red by name with no crash: no boot call; no call after a merge; the pass re-titling every row.

## Rough
- The sync copy keeps older label text until the next ordinary save: the boot pass saves locally and queues no push.
- The catalogue is the SF move's inventory. Nothing but an sf-move paste reads it, and `templates.base` is still empty; the base list for future trips is the pack-templates build.
- tests/make-sf-move-fixture.mjs was left alone: its strings select rows in sf-move's own screens.
- Carried: chg-022 sits on the leg into the Sun Lakes stop because of where the pin sits, not by a rule that places a charge by its day; the Left row's air is an inline style (:1368); a finished trip still offers "Leave …" for a leg with no stamp; the chip's aria-label says "tap to edit"; a sync merge re-applies the seed's stops locally but queues no push; no trip can be deleted in the app.
- Unverified on device: stored pack labels brought forward on the phone's first load of v23; the stored SF trip brought forward by v22; the Leave button and the Left chip's editor; the usual iPhone items (mail, double-tap, zoom, install, share). Headless Chromium only.

## Where things live
- Catalogue :2355, retitlePack :2976, packFromDisp :2984, Pack tab :1735–:1875; seed revision :2353, seedStops :2549, mergeRemote :2218; footer :616.
- Tests: `npm test`, `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. (ac) smoke.mjs :2367, (ad) :2513. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`.

## Next (Chad's order, Dec 11)
- v24: one stop's short label becomes its town (board-reviewed prompt exists; Chad starts it).
- Then, one build each: a finished trip draws no row for a leg with no stamp · test runner (a throw fails its own section; list the names shared across sections first) · "All trips" card · version constant + header stamp · lifetime. After that the trip side of sf-move piece by piece: strip, progress card, Up next, five-segment control, rail, Settings row, then the map work. No Move or Sort. One version number per commit.
- All trips card: counts the SF move; row is miles · days · sessions · charging $, with kWh and total spend on a line under.
- Header stamp: the Trip page's sub line; the SF pin must ignore it.
- Lifetime: the frozen 262 rows with the end date on the label; sites are counted as pins. The automatic feed never writes into the public page; later sessions arrive through private sync. Feed source not decided.
- Chad owes: the bottom-row navigation screenshot (before the Settings row), and what the Sync card says on each device.
- Next seeded trip: adoption also checks the departure date (board Dec 11, rule only, no code).
