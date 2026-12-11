# Mile Marker — handoff

## Status
v21 · Dec 11 · one commit on 36b5e83 (hash: `git log -1`), local Mac session, run from a BOARD-REVIEWED prompt (board of Dec 11). Display only: Rolled / Left moved to the card of the stop each leg reaches, and the v18 leave caption is gone. No stored data, Stats, Spend, Pack or map change. Earlier: v8 `a3bb833` … v19 `795fb67`, v20 `d2ac3f3` (`git log`). index.html 3,173 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## Built (this session)
- Stop cards (renderTripStops :1330, stampRow :1398): the start card is unchanged (Rolling, or Rolled <time>, no Arrived). Every later leg now draws on the card of the stop it REACHES, in its own row above that card's Arrived row: a "Leave <stop left>" button until tapped, then a "Left <stop left> <time>" chip that edits as before. The card for the first stop reached shows Arrived only. Placement is by leg position, never by a stamp's date. Storage is what v20 wrote: `log.rolled[<stop reached>]`; nothing is written or moved on load.
- Removed: the caption append, `leaveCaption()` and the `.leavecap` rule. This closes the old "OPEN DECISION: the v18 leave caption".
- On the phone: Carmel's last card (Day 3 · Mon Nov 30) reads Left Carmel 3:11 PM, Arrived, Arrived 6:20 PM. sf-2026 loses its five captions and gains five "Leave …" buttons, one card down.
- Tests: (v) rewritten, (aa) replaced by "no leave caption", (ab)'s card line rewritten; the old placement assertions were retired by the board ruling, not re-pinned. The rule is checked by stop id from the DOM (`legPlacement` / `checkLegs`, smoke.mjs :1637) on Carmel in progress, stamped, finished and as seeded, and on sf-2026 as seeded and with every leg stamped in the page then put back. Taps go through `tapIn`, so a missing control prints FAIL instead of timing out.
- SF pin: the diff listed w390.trip and w1194.trip only, then SF_PIN and those two parts were re-captured (smoke.mjs :158). SF_V7_PARTS (stored JSON, Stats, Spend) is untouched and green.
- Verified: `npm test` 591 passed, 0 failed; `TZ=Pacific/Auckland npm test` 591 passed; `SHOTS=1 npm test` 590 passed. shots/w390- and w1194-15-carmel-home-stops, -16-left-carmel-in-progress, -16-left-sf-stamped looked at, plus sf as seeded at 390. Five mutations on scratch copies, each red by name with no crash: leg drawn on the card it leaves; Arrived row on the start card; caption restored; button writes the stop left; chip reads "Leave". The repo file's sha256 was the same before and after.

## Rough
- The new row's air is an inline style (`padding: var(--s2) var(--s4) 0`, :1368) because the prompt said add no CSS rule. Tokens only, but it is not in the stylesheet.
- A finished trip still offers "Leave …" for a leg with no stamp (sf-2026 has five); a stray tap would write today's time. The first leg is split across the Start and Day 1 cards. The chip's aria-label still says "tap to edit".
- The first time a trip is opened its Spend rows are seeded (v20 did the same); the reload test opens both trips before its whole-trip capture.
- Carried: Day 3's charging share reads a little high (Seaside ended at the Rolled time); two pending Carmel charges may change when tips post; receipt rows read 12:00 AM; live tracking can flip between the two legs; SF pin in the water at the Carmel zoom; no trip can be deleted in the app.
- Unverified on device: the Leave button, the Left chip's editor, and the usual iPhone items (mail, double-tap, zoom, install, share). Headless Chromium only.

## Where things live
- Stop cards :1330–:1420; footer :616; IMPORT_SF :2393; Carmel seed lists :2649–:2672, seed :2674; locate / chargeLoc :857–:895.
- Tests: `npm test`, `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. (v) smoke.mjs :1607, (aa) :2253, (ab) :2265. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`.

## Next (reopened Dec 11; Chad's decisions of that day)
- Order: privacy scrub → test runner (a throw fails its own section; list names shared across sections first) → "All trips" card → version constant + header stamp → lifetime. Then the trip side of sf-move piece by piece: strip, progress card, Up next, five-segment control, rail, Settings row, then the map work. No Move or Sort. One version number per commit.
- Scrub (next build): the SF stop's street address (detail and mapsUrl), both "Expedia" lines, Mom's stop ("moms", :2420, house-level coordinates), and the coordinates of every home-type stop (SF, the South Barrington start): city-level, as IMPORT_CARMEL does. It changes stored JSON, so it needs a one-time phone patch and a ruled re-pin of the json parts. sf-move gets the same in its own session.
- All trips card: counts the SF move; row is miles · days · sessions · charging $, with kWh and total spend on a line under. Needs no lifetime data.
- Header stamp: the Trip page's sub line; the SF pin must ignore it.
- Lifetime: the frozen 262 rows go in the public page with the end date on the label ("Jan 2024 to Sep 9, 2026"); sites are counted as pins (sf-move counts names). The automatic feed never writes charging data into the public page; later sessions arrive through private sync. Feed source not decided.
- Chad owes the bottom-row navigation screenshot before the Settings row.
- Next seeded trip: adoption also checks the departure date (board Dec 11, rule only, no code).
