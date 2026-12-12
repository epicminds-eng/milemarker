# Mile Marker — handoff

## Status
v22 · Dec 11 · one commit on 3109e71 (hash: `git log -1`), local Mac session, run from a BOARD-REVIEWED prompt (board of Dec 11). The SF trip's seed now follows the Carmel rule, and the stored JSON changed on purpose, by that ruling. No engine, Stats, Spend, Pack or CSS change. Earlier: v8 `a3bb833` … v20 `d2ac3f3`, v21 `3109e71` (`git log`). index.html 3,192 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Built (this session)
- The Carmel rule on both seeds: a stop with no hotel is city-level, with no detail line, no note and no maps link. The SF trip's home stop sits on the Carmel trip's home point; its start and its Sun Lakes stop are at one decimal. A card whose stop has no maps link draws no maps button, so those two cards no longer show one. Hotel cards are unchanged.
- Stored trips are brought forward: the seed revision is now "sf-move v118 a0489f4 r2" (:2353; a Mile Marker-side revision, the sf-move commit is the same), so the next load rewrites the stored SF trip's stops from the seed, as every revision does.
- `seedStops(t,seed)` (:2557) is applySeed's stop pass lifted out. A stop is one sync leaf, so a merge that takes a stop from another device takes all of it; `mergeRemote` (:2218) now calls seedStops on the SF trip after any merge that changed something. A stop the seed has dropped is retired as before and now also loses its detail, note and maps link, with coordinates at one decimal.
- Tests, section (ac) (smoke.mjs :2367): the rule on both seeds and on every stored trip; fixtures carry marker strings and impossible coordinates, never a real value. No marker survives a boot with an older stored trip (and a second load changes no byte), an older Mile Marker export pasted through Import, a sync merge with no stamps, with equal stamps and with newer remote stops, an sf-move paste, or Restore. The three literal revision strings are gone; tests read `IMPORT_SF.rev`. One older Carmel check ("never share the SF trip's coordinates") was retired by the ruling and replaced by "the two home stops are the same point".
- SF pin, re-pinned by ruling: SF_PIN, the two json parts and the two Trip parts (smoke.mjs :161). Before the re-pin: Stats and Spend parts unchanged; Trip text differed by the two maps-button lines only; the stored JSON was identical once the ruled fields were masked. SF_V7_PARTS now holds active, Stats and Spend.
- Also edited: fixture stops in tests/smoke.mjs (coarse coordinates, one label), three text rows in two design mockups, one line in the ports ledger.
- Verified: `npm test` and `TZ=Pacific/Auckland npm test` (last lines in the session report); `SHOTS=1 npm test`; shots/w390- and w1194-17-moms-card, -17-sf-card and -17-sf-map looked at. Five mutations on scratch copies, each red by name with no crash: revision unchanged; the merge call removed; retired stops skipped; a maps link back on the SF home stop; a fine latitude on the start stop.

## Rough
- chg-022 (Chandler) now sits on the leg into Mom's instead of the leg out, accepted by Chad. Its leg follows from where the pin sits, not from a rule that places a charge by its day; a later build can make that a rule. Three other charges moved 1 to 2 rounded miles. No rendered text changed.
- The Sun Lakes card ends on its Arrived row and the SF card on a lone Supercharger button. No CSS was added for either.
- A sync merge re-applies the seed locally but queues no push of its own; the store is rewritten at the next ordinary save.
- Carried from v21: the Left row's air is an inline style (:1368); a finished trip still offers "Leave …" for a leg with no stamp; the chip's aria-label says "tap to edit". Carried from before: Day 3 of Carmel reads a little high on charging share; two pending Carmel charges; receipt rows read 12:00 AM; no trip can be deleted in the app.
- Unverified on device: the phone's stored trip is brought forward on its first load of v22; the Leave button and the Left chip's editor; the usual iPhone items (mail, double-tap, zoom, install, share). Headless Chromium only.

## Where things live
- Seed revision :2353, IMPORT_SF :2401, seedStops :2557, applySeed :2582, IMPORT_CARMEL :2693; mergeRemote :2218; stop cards :1330–:1420; footer :616.
- Tests: `npm test`, `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. (v) smoke.mjs :1612, (ab) :2270, (ac) :2367. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`.

## Next (Chad's order, Dec 11)
- sf-move takes the same seed rule in its own session, the same day.
- Then, one build each: the pack list and one stop label · a finished trip draws no row for a leg with no stamp · test runner (a throw fails its own section; list the names shared across sections first) · "All trips" card · version constant + header stamp · lifetime. After that the trip side of sf-move piece by piece: strip, progress card, Up next, five-segment control, rail, Settings row, then the map work. No Move or Sort. One version number per commit.
- All trips card: counts the SF move; row is miles · days · sessions · charging $, with kWh and total spend on a line under.
- Header stamp: the Trip page's sub line; the SF pin must ignore it.
- Lifetime: the frozen 262 rows with the end date on the label; sites are counted as pins. The automatic feed never writes into the public page; later sessions arrive through private sync. Feed source not decided.
- Chad owes: the bottom-row navigation screenshot (before the Settings row), and what the Sync card says on each device.
- Next seeded trip: adoption also checks the departure date (board Dec 11, rule only, no code).
