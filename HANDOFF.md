# Mile Marker — handoff

## Status
v19 · Nov 30 · one commit on b974273 (hash: `git log -1`), cloud session. Data only: one more receipt on the Carmel trip (Wave Street Cafe, Nov 30). One line in the seed list; no engine or UI change. Earlier: v8 `a3bb833`, v9 `95bb969`, v10 `e541cd5`, v11 `a4851b0`, v12 `94d6811`, v13 `958fcec`, v14 `3dd169c`, v15 `25f16ab`, v16 `658b8a6`, v17 `e9413d9`, v18 `914ca82`. index.html 3,143 lines. State in localStorage `mileMarker_v1` (+ `mileMarkerActive`, `mileMarkerSync`).

## OPEN DECISION FOR CHAD: the v18 leave caption
- Chad's v19 request said "main is at v17" and that the "Leave Carmel" caption change "was never run … it is parked for 3b", and asked for this receipt as v18. That premise was wrong: the caption build DID run earlier on Nov 30 under his one-change waiver. It is `914ca82`, merged as PR 9, live as v18.
- So this receipt shipped as v19, on top of the caption, and the caption was left exactly as it is. Nothing was reverted: undoing a merged UI change was not asked for.
- Chad to rule: keep the caption, or remove it until 3b. Removing it is one small build (revert the three caption hunks in index.html, the (aa) tests and the SF pin's two Trip parts).

## Board waiver
v19 ran under Chad's trip waiver ("Data-only update … No engine or UI changes; if the data alone reads wrong, stop and report"). No BOARD-REVIEWED line. The data read right on its own. Earlier waivers: v10, v11 + v12, v18 (one UI change each or as named), and the trip (data) waiver for v13 to v17. The Board room rule in CLAUDE.md stands for anything a waiver does not name.

## Built (this session)
- `CARMEL_EXPENSES` :2657 gains one line: `exp-carmel-wavestreet-1130`, Food, $69.90 ($54.90 + $15.00 tip, final), "Wave Street Cafe · lunch, Monterey", 2026-11-30. No card or receipt reference number. syncCarmelExpenses :2779 (every boot, :3127) delivers it to the trip already on the phone, once.
- It lands on Day 3, the drive home, on the card labelled Home (the stop that closes Day 3). Day 3 totals $69.90; Day 1 $962.92 and Day 2 $441.37 are unchanged; so far $1,474.19.
- Verified: `npm test` (z): exactly one Wave Street receipt and one row after two loads, on Day 3; Day 3 total 69.90; Days 1 and 2 unchanged; fresh install the same; shots/w390- and w1194-13-carmel-receipts-day3.png looked at. sf-2026 pin unchanged from v18.
- 528 assertions (default TZ and Pacific/Auckland). Mutation, red then restored bit-identical: Wave Street dated Nov 29 and without its tip.

## Rough
- Two pending Carmel charges remain: the Nov 28 dinner ($174.49) and the breakfast ($84.41) may change when tips post. Change the amount on the line; the sync carries it, once.
- Receipt rows read 12:00 AM and sit in list order. A Monterey lunch files under "Home" because Day 3's closing stop is Home.
- Carried: live tracking can still flip between the two legs; the line under the map is arrival-based; SF pin sits in the water at the Carmel zoom (3c); no trip can be deleted in the app; nothing run on a real iPhone or iPad.

## Where things live
- Carmel seed lists (charges :2649, receipts :2657), seed :2668, syncs :2750–:2810; boot :3115–:3141; stop cards and leave caption :1331–:1425; locate / chargeLoc :857–:895; footer :616.
- Tests: `npm test` (a–z, aa + sf pin), `TZ=Pacific/Auckland npm test`, `SHOTS=1 npm test`. (z) smoke.mjs :1957, (aa) :2128. Cloud box: `mkdir -p node_modules && ln -s /opt/node22/lib/node_modules/playwright node_modules/playwright`. The "milemarker" cloud environment allows epicminds-eng.github.io. GitHub here is `gh api` (REST) only.

## Next
- Chad's ruling on the v18 caption (above). More Carmel sessions and receipts: one line each in `CARMEL_CHARGES` / `CARMEL_EXPENSES`, one assertion, footer bump, gates, push.
- Otherwise ON HOLD until Chad reopens it. 3b board asks unchanged; 3c = base-map detail; later privacy build for IMPORT_SF.
