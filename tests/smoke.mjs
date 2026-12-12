/* Mile Marker — re-runnable smoke test.
   node tests/smoke.mjs   (after `npm install`)
   Headless Chromium, 390x844, iPhone UA. Writes screenshots to shots/ (gitignored). */
import { chromium } from "playwright";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { mkdirSync, mkdtempSync, existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const APP = pathToFileURL(join(ROOT, "index.html")).href;
const SHOTS = join(ROOT, "shots");
const IPHONE_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const SF_EXPORT = join(ROOT, "tests", "fixtures", "sf-move-export.json");
const FIXTURE_GEN = join(ROOT, "tests", "make-sf-move-fixture.mjs");
const SF_MOVE_SRC = "/tmp/sf-move/index.html";   /* the generator's read-only source; the determinism check runs only when it is cloned */
/* this box ships Chromium outside the Playwright cache and blocks the download; on a Mac the default wins */
const PW_FALLBACK = "/opt/pw-browsers/chromium";
const launchChromium = async () => {
  try { return await chromium.launch(); }
  catch (e) { if (!existsSync(PW_FALLBACK)) throw e; return chromium.launch({ executablePath: PW_FALLBACK }); }
};

/* Port #13: verify shots are written only with SHOTS=1. A routine `npm test` writes nothing
   outside shots/ — which is gitignored — and the run ends by proving the tree is still clean. */
const SHOTS_ON = !!process.env.SHOTS;
let shotCount = 0;

let pass = 0, fail = 0;
const ok = (name, cond, detail = "") => {
  if (cond) { pass++; console.log(`  ok   ${name}`); }
  else { fail++; console.log(`  FAIL ${name}${detail ? " — " + detail : ""}`); }
};
const eq = (name, actual, expected) => ok(name, actual === expected, `got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
/* how a throw is printed: its first line on the FAIL line, its stack indented under it, all on stdout */
const firstLine = e => String((e && e.message) || e).split("\n")[0];
const stackOf = e => String((e && e.stack) || "").split("\n").slice(1).map(l => "         " + l.trim()).join("\n");

/* Chicago → St. Louis (overnight, Test Inn) → Kansas City; hand miles 300 + 250;
   one charge 30 kWh @ $0.37 = $11.10, 21 min, at St. Louis. */
const FIXTURE = {
  id: "t-fixture",
  name: "Fixture Run",
  status: "live",
  departDate: "2026-09-07",
  endDate: "",
  vehicle: { id: "v-my", type: "ev", name: "Model Y", kwhPerMi: 0.27, epaWhMi: 270 },
  types: [],
  stops: [
    { id: "s-chi", name: "Chicago, IL", short: "Chicago", lat: 41.9, lng: -87.6, mi: 0, miSrc: "manual" },
    { id: "s-stl", name: "St. Louis, MO", short: "St. Louis", lat: 38.627, lng: -90.1994, mi: 300, miSrc: "manual",
      overnight: true, nights: 1, hotel: "Test Inn" },
    { id: "s-kc", name: "Kansas City, MO", short: "Kansas City", lat: 39.1, lng: -94.6, mi: 250, miSrc: "manual" }
  ],
  waypts: [],
  charges: [
    { id: "c-1", name: "St. Louis, MO", addr: "St. Louis, MO", lat: 38.627, lng: -90.1994,
      date: "2026-09-07", time: "12:30", kwh: 30, rate: 0.37, cost: 11.10, min: 21, stopId: "s-stl" }
  ],
  expenses: [],
  spend: { entries: [], dismissed: {} },
  pack: { items: [], packed: {}, beforeLeave: [], collapsed: {} },
  log: { arrived: {}, arrivedAt: {}, rolled: {} },
  ui: {},
  stats: {}
};

/* A trip as Build 2 left it: sf-move v55 stops (abq and la, which v107 dropped), an Arrived stamp
   on abq, 7 charges plus one logged on the phone, the old planned rows — one of them confirmed by
   hand — and no seedRev. Boot must bring it forward without losing any of that. */
const buildTwoShapedState = () => ({
  settings: { units: "mi", currency: "USD", mapMode: "offline",
    vehicles: [{ id: "v-my", name: "Model Y", type: "ev", kwhPerMi: 0.27, epaWhMi: 270 }], defaultVehicleId: "v-my" },
  templates: { base: [], byType: {} },
  trips: {
    "sf-2026": {
      id: "sf-2026", name: "Chicago → San Francisco", status: "live",
      departDate: "2026-09-06", endDate: "",
      vehicle: { id: "v-my", type: "ev", name: "Model Y", kwhPerMi: 0.27, epaWhMi: 270 },
      types: ["kane"],
      stops: [
        { id: "start", name: "South Barrington, IL", short: "Start", lat: 42.1, lng: -88.2, mi: 0, miSrc: "manual" },
        { id: "strobert", name: "Springfield, MO", short: "Springfield", lat: 37.2, lng: -93.3, mi: 505, miSrc: "manual", overnight: true, nights: 1 },
        { id: "amarillo", name: "Amarillo, TX", short: "Amarillo", lat: 35.222, lng: -101.8313, mi: 545, miSrc: "manual", overnight: true, nights: 1, hotel: "Hotel TBD" },
        { id: "abq", name: "Albuquerque, NM", short: "Albuquerque", lat: 35.1, lng: -106.6, mi: 289, miSrc: "manual", overnight: true, nights: 1 },
        { id: "moms", name: "Sun Lakes, AZ", short: "Sun Lakes", lat: 33.2, lng: -111.9, mi: 465, miSrc: "manual", overnight: true, nights: 1, home: true },
        { id: "la", name: "Los Angeles, CA", short: "LA", lat: 34.1, lng: -118.4, mi: 380, miSrc: "manual", overnight: true, nights: 1, home: true },
        { id: "sf", name: "San Francisco, CA", short: "SF", lat: 37.8, lng: -122.4, mi: 385, miSrc: "manual", home: true }
      ],
      waypts: [],
      charges: [
        ...["001,Normal,40.5327,-88.9918,10:27,10.43", "002,Springfield IL,39.7755,-89.6089,11:41,15.76",
            "003,Fenton,38.5093,-90.4527,13:45,16.10", "004,Rolla,37.9448,-91.7967,15:23,13.19",
            "005,Springfield MO,37.2683,-93.2340,17:14,16.88"].map(r => {
          const [n, name, lat, lng, time, cost] = r.split(",");
          return { id: `chg-${n}`, name, addr: name, lat: +lat, lng: +lng, date: "2026-09-06", time, kwh: 30, rate: 0.4, cost: +cost, min: 20 };
        }),
        { id: "chg-006", name: "Joplin, MO", addr: "Joplin", lat: 37.0392, lng: -94.5487, date: "2026-09-07", time: "09:35", kwh: 36.29, rate: 0.37, cost: 13.42, min: 23 },
        { id: "chg-007", name: "Tulsa, OK", addr: "Tulsa", lat: 36.1006, lng: -95.885, date: "2026-09-07", time: "11:46", kwh: 48.25, rate: 0.4, cost: 19.3, min: 33 },
        { id: "chg-local", name: "Logged on the phone", addr: "Somewhere", lat: 36.0, lng: -96.0, date: "2026-09-07", time: "12:30", kwh: 10, rate: 0.4, cost: 4, min: 8 },
        { id: "chg-oasis", planned: true, name: "Tesla Oasis – Lost Hills, CA", addr: "22422 Highway 46, Lost Hills, CA 93249", lat: 35.6175, lng: -119.6945, leg: "Sun Lakes → Coalinga" }
      ],
      expenses: [{ id: "exp-001", cat: "groceries", amount: 10.65, note: "County Market · Springfield IL", date: "2026-09-06", time: "11:48" }],
      spend: {
        entries: [
          { id: "seed-p2", amount: 50, cat: "kane", note: "Pet fee", day: 2, stopId: "amarillo", ts: 1, planned: true, billsLater: false },
          { id: "seed-p3", amount: 42, cat: "kane", note: "Pet fee · confirmed by hand", day: 3, stopId: "abq", ts: 1, planned: false, billsLater: false },
          { id: "seed-m0", amount: 240, cat: "misc", note: "Ship Sticks · 3 pieces", day: 0, stopId: null, ts: 1, planned: true, billsLater: false }
        ], dismissed: {}
      },
      pack: { items: [], packed: {}, beforeLeave: [], collapsed: {}, blSeeded: true },
      log: { arrived: { strobert: true, abq: true }, arrivedAt: { strobert: "2026-09-06T17:49", abq: "2026-09-08T16:30" }, rolled: { strobert: "2026-09-06T08:30" } },
      ui: {}, stats: {}
    }
  },
  meta: { touched: {}, stamped: true, sfSeededV1: true, carmelSeededV1: true }
});

const seed = () => ({
  settings: { units: "mi", currency: "USD", mapMode: "offline",
    vehicles: [{ id: "v-my", name: "Model Y", type: "ev", kwhPerMi: 0.27, epaWhMi: 270 }], defaultVehicleId: "v-my" },
  templates: { base: [], byType: {} },
  trips: { "t-fixture": FIXTURE },
  meta: { touched: {}, stamped: true, carmelSeededV1: true }
});

/* A round trip with a two-night stay: Start → Stay (nights 2) → Back, 120-mile legs, the way home
   ending on the start's own coordinates. OFF is [0,0,2]: Day 2 reaches no stop — a rest day. */
const REST = {
  id: "t-rest", name: "Rest Run", status: "planning", departDate: "2026-11-28", endDate: "2026-11-30",
  vehicle: { id: "v-my", type: "ev", name: "Model Y", kwhPerMi: 0.27, epaWhMi: 270 },
  types: [],
  stops: [
    { id: "r-home", name: "Start Town", short: "Start", lat: 37.8, lng: -122.4, mi: 0, miSrc: "manual" },
    { id: "r-stay", name: "Stay Town", short: "Stay", lat: 36.54, lng: -121.91, mi: 120, miSrc: "manual",
      overnight: true, nights: 2, hotel: "Test Inn" },
    { id: "r-back", name: "Start Town", short: "Back", lat: 37.8, lng: -122.4, mi: 120, miSrc: "manual" }
  ],
  waypts: [], charges: [], expenses: [],
  spend: { entries: [], dismissed: {} },
  pack: { items: [], packed: {}, beforeLeave: [], collapsed: {}, blSeeded: true },
  log: { arrived: {}, arrivedAt: {}, rolled: {} },
  ui: {}, stats: {}
};

/* sf-2026 pin. The finished SF trip is the app's reference data: an engine or seed change that is not
   ABOUT sf-2026 must leave it exactly as it was. captureSf opens a true fresh install at 390 and 1194
   with the page clock pinned and the page zone UTC, and collects the stored trip JSON plus the rendered
   text of Trip, Stats and Spend. SF_PIN is the sha256 of that capture taken from the unmodified v7 app
   (2ef588a) before Build v8 touched anything. Re-pin only in a build that MEANS to change what sf-2026
   stores or shows, and say so in HANDOFF.
   v10 re-pinned the two Trip parts only (Rolling moved to the card being left; the start card lost its
   Arrived row). v18 re-pinned them again: five "Leave … · Day n" captions, one per stop that is left, and
   nothing else. v21 re-pinned them a third time, by board ruling (Dec 11 2026: each later leg sits on the card
   of the stop it reaches): the five captions and their Rolling buttons are gone, and each of those five legs is
   a "Leave <stop>" button one card down. The diff before the re-pin listed w390.trip and w1194.trip only.
   v22 re-pinned the stored JSON for the first time, with the two Trip parts, by board ruling (Dec 11 2026: the
   SF seed follows the Carmel rule). Before the re-pin the stored JSON matched the v21 capture once the fields the
   ruling names were masked, and the Trip text differed by two button lines and nothing else.
   v24 re-pinned Trip, Stats, Spend and the stored JSON, by board ruling (Dec 11 2026: one stop's short label is its
   town). It was the first time Stats and Spend moved since v7, so the separate "still v7's" check and its
   SF_V7_PARTS list were retired with that ruling: nothing was left for them to guard. Before the re-pin every
   changed line of Trip, Stats and Spend differed by that label alone, every number in them was identical, and the
   stored JSON matched once the revision and that stop's short were masked.
   v25 re-pinned the two Trip parts only, by board ruling (Dec 11 2026: a finished trip draws no row for a leg with
   no stamp). Before the re-pin the Trip text at each width differed from the v24 capture only by removed lines,
   one "Rolling" and one "Leave <stop>" per later leg; Stats, Spend, the stored JSON and the active part were
   byte-identical.
   v27 re-pinned the two Trip parts only, by board ruling (Dec 12 2026: a missing time offers an "Add time" link).
   Before the re-pin the Trip text at each width, with every line equal to "Add time" deleted, was byte-identical
   to the v26 capture, and the number deleted was the number of missing times in the stored trip; Stats, Spend,
   the stored JSON and the active part were byte-identical. */
const SF_PIN_CLOCK = 1790256636339;   /* the fixture generator's CLOCK */
const SF_PIN = "7d62b2b81e3c7cbd7681a29f1ed5fbc7d63aaf63055a53c449a9cfde5fbc7b22";
const SF_PIN_PARTS = {"w390.active": "7219c6240efb", "w390.trip": "69901e9f076d", "w390.stats": "c671ee848406", "w390.spend": "6893244d4c1a", "w390.json": "1fa571ddbc43", "w1194.active": "7219c6240efb", "w1194.trip": "ddde7edf5283", "w1194.stats": "c671ee848406", "w1194.spend": "6893244d4c1a", "w1194.json": "1fa571ddbc43"};
const sha256 = v => createHash("sha256").update(v).digest("hex");
const captureSf = async browser => {
  const out = {};
  for (const w of [390, 1194]) {
    const c = await browser.newContext({ viewport: { width: w, height: w === 390 ? 844 : 834 }, userAgent: IPHONE_UA,
      deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: "UTC" });
    const p = await c.newPage();
    await p.clock.setFixedTime(SF_PIN_CLOCK);
    await p.goto(APP);
    await p.evaluate(() => localStorage.clear());
    await p.reload();
    await p.waitForSelector("#page-trip.active");
    await p.waitForTimeout(500);
    const active = await p.evaluate(() => localStorage.getItem("mileMarkerActive"));
    const trip = await p.evaluate(() => document.getElementById("page-trip").innerText);
    const stats = await p.evaluate(() => document.getElementById("tripStats").innerText);
    await p.locator("#nav-spend").click();
    await p.waitForSelector("#page-spend.active");
    await p.waitForTimeout(300);
    const spend = await p.evaluate(() => document.getElementById("page-spend").innerText);
    const json = await p.evaluate(() => JSON.stringify(state.trips["sf-2026"]));
    out["w" + w] = { active, trip, stats, spend, json };
    await c.close();
  }
  return JSON.stringify(out);
};

const gitState = () => {
  try {
    return execFileSync("git", ["status", "--porcelain"], { cwd: ROOT, encoding: "utf8" })
      .split("\n").filter(l => l.trim() && !/(^|\/)shots\//.test(l)).sort().join("\n");
  } catch (e) { return null; }   /* not a checkout — skip the check rather than fail it */
};

const run = async () => {
  const gitBefore = gitState();
  if (SHOTS_ON) mkdirSync(SHOTS, { recursive: true });
  const shot = async (page, name, opts) => {
    if (!SHOTS_ON) return;
    await page.screenshot({ path: join(SHOTS, name), ...(opts || {}) });
    shotCount++;
  };
  const browser = await launchChromium();
  /* since v9 a fresh install lists Carmel (Planning) above the finished SF trip — name the SF card, never "the first" */
  const sfCardLoc = () => page.locator(".trcard").filter({ hasText: "Chicago → San Francisco" });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, userAgent: IPHONE_UA,
    deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push(String(e)));
  page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
  /* one dialog handler for the whole run — `dialogAction` decides, `dialogs` records what was asked */
  const dialogs = [];
  let dialogAction = "dismiss";
  page.on("dialog", async d => { dialogs.push(d.message()); await (dialogAction === "accept" ? d.accept() : d.dismiss()); });

  const num2 = (row, i) => +row.cells.split(" | ")[i].split(" ")[0].replace(/[^0-9.]/g, "");   /* the number in cell i of a Stats row */
  /* v28: Sync and App data live on Info. toInfo() gets there from wherever the app is; toTrips() gets back to the trip list. */
  const toInfo = async () => {
    await page.evaluate(() => { if (!document.body.classList.contains("listview")) document.getElementById("nav-back").click(); document.getElementById("nav-info").click(); });
    await page.waitForSelector("#page-info.active");
  };
  const toTrips = async () => {
    await page.evaluate(() => { if (!document.body.classList.contains("listview")) document.getElementById("nav-back").click(); else document.getElementById("nav-trips").click(); });
    await page.waitForSelector("#page-trips.active");
  };

  /* ---- the runner (v26) ----
     Every block that prints a heading is a section. section() only registers it; runSections() below runs them
     all, in file order, from ONE awaited loop, so none can be left out or left un-awaited. A throw fails its own
     section by name and the rest still run. After a throw only the viewport and the dialog answer are put back:
     a later section that leans on what the one before left behind may fail too. */
  const sections = [], threw = [];
  const section = (heading, body) => { sections.push([heading, body]); };
  process.on("unhandledRejection", e => { fail++; console.log(`  FAIL unhandled rejection — ${firstLine(e)}`); });
  const runSections = async () => {
    for (const [heading, body] of sections) {
      console.log("\n" + heading);
      try { await body(); }
      catch (e) {
        fail++; threw.push(heading);
        console.log(`  FAIL ${heading} threw — ${firstLine(e)}; the rest of it did not run`);
        const st = stackOf(e); if (st) console.log(st);
        try { await page.setViewportSize({ width: 390, height: 844 }); } catch (e2) { /* a dead page: the next section says so itself */ }
        dialogAction = "dismiss";
      }
    }
  };
  /* values one section sets and a later one reads: assigned where they always were */
  let sfExport, fixture, sc, ALL_FLAGS;
  /* helpers more than one section calls. They live here, not inside the section that first needed them, so a
     throw in that section cannot leave them undefined for the rest. Each needs nothing but `page`. */
  /* gate 2: no "~" anywhere a user can read it */
  const noTilde = async label => {
    const txt = await page.evaluate(() => document.body.innerText);
    const i = txt.indexOf("~");
    ok(`no "~" rendered — ${label}`, i < 0, i < 0 ? "" : JSON.stringify(txt.slice(Math.max(0, i - 40), i + 40)));
  };
  /* run fn in the page with the clock at noon on trip day n; Date is stubbed for the call and put back */
  const onDay = (n, fn) => page.evaluate(({ n, src }) => {
    const RealDate = Date, FIXED = addDays(departDate(), n - 1).getTime() + 12 * 3600000;
    window.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(FIXED); } static now() { return FIXED; } };
    try { return (0, eval)("(" + src + ")")(); } finally { window.Date = RealDate; }
  }, { n, src: fn.toString() });
  const lsState = () => page.evaluate(() => JSON.parse(localStorage.getItem("mileMarker_v1")));
  const bootWith = async (st, active) => {
    await page.evaluate(({ st, active }) => {
      localStorage.clear();
      if (st) localStorage.setItem("mileMarker_v1", JSON.stringify(st));
      if (active) localStorage.setItem("mileMarkerActive", active);
    }, { st, active });
    await page.reload();
    await page.waitForSelector("#page-trip.active, #page-trips.active");
  };
  const stopCards = () => page.evaluate(() => [...document.querySelectorAll("#page-trip .tripstop")].map(c => ({
    stop: c.getAttribute("data-stop"), arrivedRow: c.querySelectorAll(".check").length, wheels: c.querySelectorAll(".daterow").length,
    rows: [...c.querySelectorAll(".rollrow")].filter(r => r.querySelector(":scope > :not(.addtime)")).length, stamps: [...c.querySelectorAll(".rollrow > :not(.addtime)")].map(e => e.textContent.trim()).join(" | "),
    order: [...c.children].filter(e => e.classList.contains("check") || (e.classList.contains("rollrow") && e.querySelector(":scope > :not(.addtime)")))
      .map(e => e.classList.contains("check") ? "arrived-row" : [...e.children].filter(x => !x.classList.contains("addtime")).map(x => x.textContent.trim().replace(/ \d+:\d\d [AP]M$/, " <time>")).join("+")).join(" > ") })));
  const storedTrip = () => page.evaluate(() => JSON.parse(localStorage.getItem("mileMarker_v1")).trips[T().id]);
  /* tap a control inside one stop's card; false when it is not there (so the caller prints a FAIL by name) */
  const tapIn = async (id, sel, text) => {
    const hit = await page.evaluate(([id, sel, text]) => {
      const c = document.querySelector('#page-trip .tripstop[data-stop="' + id + '"]');
      const b = c && [...c.querySelectorAll(sel)].find(e => !text || e.textContent.trim().indexOf(text) === 0);
      if (!b) return false;
      b.click(); return true;
    }, [id, sel, text || ""]);
    await page.waitForTimeout(50);
    return hit;
  };
  const setStamp = (id, hhmm) => page.evaluate(([id, hhmm]) => {
    const c = document.querySelector('#page-trip .tripstop[data-stop="' + id + '"]'), ed = c && c.querySelector(".stampEd");
    if (!ed) return false;
    ed.querySelector("input").value = hhmm; ed.querySelector(".btn.go").click(); return true;
  }, [id, hhmm]);
  /* THE RULE, read from whatever trip is open. One entry per leg after the first: what the leg must read
     ("Leave <stop left>", or "Left <stop left> <time>" once stamped) and what the card of the stop it reaches
     actually draws apart from its own Arrived time. v25: on a finished trip (more than one stop, the last one
     arrived; read here from the stops and the log, not from the app's own helper) a leg with no stored time
     must draw no stamp and no button, on the start card too. v27: what it draws instead is the Add time link,
     which these helpers leave out of their lists; section (af) checks the link itself. */
  const legPlacement = () => page.evaluate(() => {
    const t = T(), stops = RT.stops, card = id => document.querySelector('#page-trip .tripstop[data-stop="' + id + '"]');
    const legText = c => !c ? ["(no card)"] : [...c.children].filter(e => e.classList.contains("rollrow")).flatMap(e => [...e.children]).filter(e => !e.classList.contains("addtime"))
      .map(e => e.textContent.trim()).filter(x => !/^Arrived\b/.test(x));
    const finished = stops.length > 1 && !!t.log.arrived[stops[stops.length - 1].id], legs = [];
    for (let i = 2; i < stops.length; i++) {
      const from = stops[i - 1], to = stops[i], nm = from.short || from.name, iso = t.log.rolled[to.id];
      const want = iso ? "Left " + nm + " " + fmtTime(parseLocalISO(iso)) : (finished ? "" : "Leave " + nm);
      const reach = card(to.id), kids = reach ? [...reach.children] : [];
      const rowIdx = kids.findIndex(e => e.classList.contains("rollrow") && [...e.children].some(x => x.textContent.trim() === want));
      const checkIdx = kids.findIndex(e => e.classList.contains("check"));
      legs.push({ leg: from.id + ">" + to.id, want, got: legText(reach).join(","), above: rowIdx >= 0 && checkIdx >= 0 && rowIdx < checkIdx, stamped: !!iso });
    }
    const startCard = card(stops[0].id), first = stops[1] ? card(stops[1].id) : null, firstIso = stops[1] ? t.log.rolled[stops[1].id] : null;
    return { legs, finished, startWant: firstIso ? "Rolled " + fmtTime(parseLocalISO(firstIso)) : "", start: legText(startCard).join(","), first: first ? legText(first).join(",") : "",
      startArrived: startCard ? startCard.querySelectorAll(".check").length + [...startCard.querySelectorAll(".rollrow > *")].filter(e => /^Arrived\b/.test(e.textContent.trim())).length : -1 };
  });

  /* ---- (a) fresh load: Trips empty state, under the list's own bar (v28 retired "tab bar hidden" by ruling) ---- */
  section("(a) fresh load", async () => {
  await page.goto(APP);
  await page.waitForSelector("#page-trip.active, #page-trips.active");
  /* the SF seed owns the true fresh install — (f) covers it; (a) is the no-trips screen */
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("mileMarker_v1", JSON.stringify({ trips: {}, meta: { touched: {}, stamped: true, sfSeededV1: true, carmelSeededV1: true } })); });
  errors.length = 0;
  await page.reload();
  await page.waitForSelector("#page-trips.active");
  ok("empty state shown", await page.locator(".tripsempty").isVisible());
  ok("empty state wording", (await page.locator(".tripsempty").innerText()).includes("No trips yet"));
  eq("the list's bar shows its own items and none of a trip's", await page.evaluate(() => [...document.querySelectorAll("nav button")].filter(b => b.getClientRects().length > 0).map(b => b.textContent.trim()).join(",")), "Trips,Stats,Info");
  ok("+ New trip button present", await page.locator("#newTripBtn").isVisible());
  eq("no trip cards", await page.locator(".trcard").count(), 0);
  ok("no console errors on empty load", errors.length === 0, errors.join(" | "));
  await shot(page, "01-trips-empty.png");
  });

  /* ---- (b) fixture trip injected, reloaded, opened ---- */
  section("(b) fixture trip", async () => {
  await page.evaluate(s => {
    localStorage.setItem("mileMarker_v1", JSON.stringify(s));
    localStorage.removeItem("mileMarkerActive");
  }, seed());
  errors.length = 0;
  await page.reload();
  await page.waitForSelector(".trcard");
  eq("one trip card", await page.locator(".trcard").count(), 1);
  await page.locator(".trcard").first().click();
  await page.waitForSelector("#page-trip.active");
  ok("tab bar visible with a trip open", await page.locator("nav").isVisible());

  ok("1. map hero rendered", await page.locator("#tripSvg").isVisible() && (await page.locator("#routeG path").count()) >= 3);
  eq("2. three stop nodes", await page.locator("#nodeG circle.nd").count(), 3);
  const progText = await page.locator("#tripProg").innerText();
  ok("3. progress strip shows 550 mi total", progText.includes("550 mi"), progText.split("\n")[1]);
  const chg = await page.locator("#chgRow .chgh").innerText();
  ok("4. charging row has 1 session", /1\s+stop/.test(chg) && chg.includes("30") && chg.includes("$11.10"), chg);
  /* the tile's own text only — the sessions table further down also prints $11.10, so an unscoped
     match passes even when the KPI is wrong (proved by x10-ing the cost sum in tripStats) */
  const chgKpi = page.locator("#tripStats .kpis .kpi").filter({ has: page.locator(".t", { hasText: /^Charging spend$/ }) });
  eq("5a. one Charging-spend KPI tile", await chgKpi.count(), 1);
  eq("5. Charging-spend KPI reads $11.10", (await chgKpi.locator(".n").innerText()).trim().split(/\s+/)[0], "$11.10");
  await page.locator("#nav-spend").click();
  await page.waitForSelector("#page-spend.active");
  const spendRow = page.locator('#spendDays .sprow[data-id="c-1"]');
  ok("6. Spend actual charging row $11.10", (await spendRow.count()) === 1 && (await spendRow.innerText()).includes("$11.10"),
    (await spendRow.count()) ? await spendRow.innerText() : "row missing");
  await page.locator("#nav-pack").click();
  await page.waitForSelector("#page-pack.active");
  ok('7. Pack "Before I leave" card', (await page.locator("#beforeLeave .sec-head").innerText()).includes("Before I leave"));
  ok("no console errors rendering the trip", errors.length === 0, errors.join(" | "));
  await page.locator("#nav-trip").click();
  await page.waitForSelector("#page-trip.active");
  await page.waitForTimeout(500);   /* let the tab's springIn animation settle before the screenshot */
  await shot(page, "02-trip-tab.png", { fullPage: false });
  });

  /* ---- (d) reload keeps activeTripId ---- */
  section("(d) activeTripId survives a reload", async () => {
  const activeBefore = await page.evaluate(() => localStorage.getItem("mileMarkerActive"));
  eq("activeTripId persisted", activeBefore, "t-fixture");
  errors.length = 0;
  await page.reload();
  await page.waitForSelector("#page-trip.active");
  eq("still on the same trip after reload", await page.evaluate(() => localStorage.getItem("mileMarkerActive")), "t-fixture");
  eq("trip name after reload", await page.locator("#tripName").innerText(), "Fixture Run");
  ok("no console errors after reload", errors.length === 0, errors.join(" | "));
  });

  /* ---- (c) create a second trip through the Basics sheet ---- */
  section("(c) second trip via the Basics sheet", async () => {
  await page.locator("#nav-back").click();
  await page.waitForSelector("#page-trips.active");
  await page.locator("#newTripBtn").click();
  await page.waitForSelector("#basicsSheet");
  await page.fill("#btName", "Planning Run");
  await page.fill("#btDepart", "2026-10-01");
  await page.fill("#btReturn", "2026-10-05");
  await page.locator("#btCreate").click();
  await page.waitForFunction(() => document.querySelectorAll(".trcard").length === 2);
  const cards = page.locator(".trcard");
  eq("two trip cards", await cards.count(), 2);
  const first = await cards.nth(0).innerText(), second = await cards.nth(1).innerText();
  ok("Live trip pinned first", first.includes("Fixture Run") && first.includes("Live"), first.replace(/\n/g, " | "));
  ok("Planning trip second", second.includes("Planning Run") && second.includes("Planning"), second.replace(/\n/g, " | "));
  ok("Live card one-line stat", /550 mi · 2 days · \$11/.test(first.replace(/\n/g, " ")), first.replace(/\n/g, " | "));
  ok("no console errors creating a trip", errors.length === 0, errors.join(" | "));
  await shot(page, "03-trips-two.png");
  });

  /* ---- (e) a trip with no stops and no data still renders every tab cleanly ---- */
  section("(e) zero-state trip (no stops, no data)", async () => {
  errors.length = 0;
  await page.locator(".trcard").nth(1).click();
  await page.waitForSelector("#page-trip.active");
  eq("opened the planning trip", await page.locator("#tripName").innerText(), "Planning Run");
  ok("map hero still present", await page.locator("#tripSvg").isVisible());
  eq("no stop nodes", await page.locator("#nodeG circle.nd").count(), 0);
  ok("progress strip at 0", (await page.locator("#tripProg .fill").getAttribute("style")).includes("width:0%"));
  ok('charging row reads "No charges logged"', (await page.locator("#chgRow").innerText()).includes("No charges logged"));
  ok("stats cards show —", (await page.locator("#tripStats .kpis").innerText()).includes("—"));
  await page.locator("#nav-pack").click();
  await page.waitForSelector("#page-pack.active");
  ok('Pack has the "Before I leave" card', (await page.locator("#beforeLeave .sec-head").innerText()).includes("Before I leave"));
  ok("Pack has an empty section", (await page.locator("#packGroups .empty").count()) >= 1);
  await page.locator("#nav-spend").click();
  await page.waitForSelector("#page-spend.active");
  eq("no spend entries", await page.locator("#spendDays .sprow").count(), 0);
  ok("budget link present", (await page.locator("#budgetLink").innerText()).includes("Set budget"));
  ok("no console errors on the zero-state trip", errors.length === 0, errors.join(" | "));
  await page.locator("#nav-trip").click();
  await page.waitForTimeout(500);
  await shot(page, "04-trip-zero-state.png");
  });

  /* ---- (f) fresh install: the SF trip is seeded from IMPORT_SF and opened ---- */
  section("(f) fresh install seeds the SF trip", async () => {
  errors.length = 0;
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector("#page-trip.active");
  eq("opened on the SF trip", await page.evaluate(() => localStorage.getItem("mileMarkerActive")), "sf-2026");
  eq("SF trip name", await page.locator("#tripName").innerText(), "Chicago → San Francisco");
  const sf = await page.evaluate(() => ({
    rev: IMPORT_SF.rev, seedRev: T().seedRev,
    total: RT.TOTAL, seedTotal: IMPORT_SF().stops.reduce((a, s) => a + (+s.mi || 0), 0),
    days: RT.DAYS, stops: RT.stops.length, wp: RT.WP.length,
    charges: T().charges.length, real: realCharges().length, planned: T().charges.filter(c => c.planned).length,
    seedReal: IMPORT_SF().charges.filter(c => !c.planned && !c.retired).length,
    ids: T().stops.map(s => s.id).join(","),
    tz: T().stops.map(s => s.tz).join(","),
    pct: routePos() / RT.TOTAL * 100, pos: routePos(),
    seeded: !!state.meta.sfSeededV1,
    /* the furthest logged charger, the same way routePos picks it */
    furthest: (() => { let best = null, bm = -1;
      T().charges.forEach(c => { if (c.planned || !c.date) return;
        const l = locate({ lat: +c.lat, lng: +c.lng });
        if (l && l.miles > bm && l.miles <= RT.TOTAL) { bm = l.miles; best = c; } });
      return best ? best.id + "|" + best.name : "none"; })()
  }));
  ok("the seed names its revision", typeof sf.rev === "string" && sf.rev.length > 0, String(sf.rev));
  eq("trip carries the seed revision", sf.seedRev, sf.rev);
  eq("TOTAL == the sum of IMPORT_SF's legs", sf.total, sf.seedTotal);
  eq("6 days", sf.days, 6);
  eq("v107 stop ids", sf.ids, "start,strobert,amarillo,holbrook,moms,coalinga,sf");
  eq("Stop.tz carried as data", sf.tz,
    "America/Chicago,America/Chicago,America/Chicago,America/Phoenix,America/Phoenix,America/Los_Angeles,America/Los_Angeles");
  eq("WAYPTS rebuilt as per-leg routes", sf.wp, 23);
  eq("charges = IMPORT_SF's sessions", sf.real, sf.seedReal);
  eq("nothing planned any more — v109 fulfilled the Oasis", sf.planned, 0);
  /* Port #12 — structural session count. Ids are never renumbered, so the live sessions must equal
     the highest chg id minus the retired ones, and any gap in the sequence has to be explained by a
     retired row. No literal count anywhere: the shape of the data proves itself. */
  const seq = await page.evaluate(() => {
    const all = T().charges.filter(c => /^chg-\d+$/.test(c.id));
    const num = c => +c.id.slice(4);
    const high = Math.max(...all.map(num));
    const present = new Set(all.map(num));
    const retired = all.filter(c => c.retired).map(num);
    const missing = [];
    for (let i = 1; i <= high; i++) if (!present.has(i)) missing.push(i);
    return { high, retired, missing,
      live: all.filter(c => !c.retired && !c.planned).length,
      planned: all.filter(c => c.planned).length };
  });
  eq("no unexplained gap in the charge sequence", seq.missing.join(","), "");
  eq("live sessions == highest id − retired − planned",
    seq.live, seq.high - seq.retired.length - seq.planned);
  eq("charging row agrees with the sequence", sf.real, seq.live);
  eq("meta.sfSeededV1 flagged", sf.seeded, true);
  const sfProg = await page.locator("#tripProg").innerText();
  ok(`progress strip shows ${sf.total.toLocaleString()} mi`, sfProg.includes(sf.total.toLocaleString()), sfProg.split("\n")[1]);
  eq("furthest logged charger is the last of the trip", sf.furthest.split("|")[0], "chg-0" + seq.high);
  ok("the last session is Pleasanton", /Pleasanton/.test(sf.furthest), sf.furthest);

  /* the trip is complete: one arrival on the final stop, everything else derived */
  const done = await page.evaluate(() => {
    const t = T(), st = t.stops.filter(s => !s.retired);
    return { arrived: st.filter(s => t.log.arrived[s.id]).length, stops: st.length,
      sfStamp: t.log.arrivedAt.sf, status: tripStatus(t),
      pos: routePos(), total: RT.TOTAL,
      todayDay: todayDay(), todayDone: dayProg(todayDay()).done,
      d2dDay6: (dayStats(RT.DAYS) || {}).d2d };
  });
  eq("every stop arrived", `${done.arrived}/${done.stops}`, `${done.stops}/${done.stops}`);
  eq("the SF stamp is the seed's", done.sfStamp, "2026-09-11T09:11");
  eq("status derives to done", done.status, "done");
  eq("the strip is at the end", Math.round(done.pos), done.total);
  const stripText = await page.locator("#tripProg").innerText();
  ok("progress shows 100%", /100%/.test(stripText), stripText.split("\n").slice(0, 3).join(" | "));
  ok("nothing left to go", /\b0\b/.test((await page.locator("#tripProg .tptiles > div").first().innerText())),
    await page.locator("#tripProg .tptiles > div").first().innerText());
  ok("the last label reads arrived", /arrived/.test(stripText), stripText.replace(/\n/g, " | "));
  /* Day 6 door-to-door needs a roll, and the seed never invents one */
  eq("Day 6 door-to-door is unknown on a fresh install", done.d2dDay6 == null, true);
  /* Port #15 — the today card drops "of N mi" once that day is arrived. Read the app's own dayProg. */
  const statLine = await page.locator("#tripStat").innerText();
  if (done.todayDone) {
    ok("today arrived → 'N miles', no 'of N mi'", / miles/.test(statLine) && !/ of .* mi/.test(statLine), statLine);
  } else {
    ok("today not arrived → 'N of N mi'", / of .* mi/.test(statLine), statLine);
  }
  const dots = await page.evaluate(() => [...document.querySelectorAll("#tripProg .tps")].map(d => d.className));
  eq("7 stop dots", dots.length, 7);
  ok("every dot is passed on a finished trip", dots.every(d => d.includes("on")), dots.join(" | "));
  const sfChg = await page.locator("#chgRow .chgh").innerText();
  ok(`charging row: ${sf.real} stops, nothing planned`,
    new RegExp(`${sf.real}\\s+stops`).test(sfChg) && !/planned/.test(sfChg), sfChg.replace(/\n/g, " | "));
  await page.locator("#nav-spend").click();
  await page.waitForSelector("#page-spend.active");
  /* Day 1 = its charges + its receipts + its seeded actuals, every figure read from IMPORT_SF — since v118
     closed the trip out, seed-t1 (the $5 Illinois Tollway) is an actual, so Day 1 is no longer $302 */
  const day1 = await page.locator('#spendDays .spday[data-day="1"] .dayh b').innerText();
  const d1 = await page.evaluate(() => {
    const seed = IMPORT_SF(), t = T();
    let want = 0, have = 0;
    seed.charges.forEach(c => { if (!c.planned && !c.retired && dayForDate(parseYMD(c.date)) === 1) want += +c.cost || 0; });
    seed.expenses.forEach(x => { if (dayForDate(parseYMD(x.date)) === 1) want += +x.amount || 0; });
    seed.spend.entries.forEach(e => { if (!e.planned && e.day === 1) want += e.amount; });
    t.spend.entries.forEach(e => { if (!e.planned && e.day === 1) have += e.amount; });
    return { want: Math.round(want * 100) / 100, have: Math.round(have * 100) / 100, money: money(want) };
  });
  eq("Day 1 actuals == IMPORT_SF's Day 1 charges + receipts + seeded actuals", d1.have, d1.want);
  eq("Day 1 header renders that sum in whole dollars", day1.trim(), d1.money);
  /* v118 retired Ship Sticks: nothing seeds seed-m0, and Pre-trip (Day 0) carries nothing it would have */
  const m0 = await page.evaluate(() => ({
    anywhere: JSON.stringify(state).indexOf("seed-m0") >= 0,
    day0: T().spend.entries.filter(e => e.day === 0).reduce((a, e) => a + e.amount, 0),
    day0Rows: T().spend.entries.filter(e => e.day === 0).map(e => e.id) }));
  ok("no seed-m0 row anywhere on a fresh install", !m0.anywhere);
  eq("Day 0 total excludes Ship Sticks", m0.day0, m0.day0Rows.length ? m0.day0 : 0);
  ok("Day 0 has no $240 row", !m0.day0Rows.length || m0.day0 !== 240, JSON.stringify(m0));
  await page.locator("#nav-pack").click();
  await page.waitForSelector("#page-pack.active");
  const packGroups = await page.evaluate(() => [...document.querySelectorAll("#packGroups .sec-head .t")].map(e => e.textContent));
  /* Pack items come from a pasted `disp`, never from the seed — a fresh install has none */
  eq("no seeded pack groups", packGroups.join(","), "This trip");
  ok('Before I leave has the bl-* list', (await page.locator("#beforeLeave .sec-head .m").innerText()).startsWith("0/10"),
    await page.locator("#beforeLeave .sec-head .m").innerText());
  await page.locator("#nav-back").click();
  await page.waitForSelector("#page-trips.active");
  const sfCard = (await sfCardLoc().innerText()).replace(/\n/g, " · ");
  /* v30 (board ruling, Dec 12 2026): with no end date a finished trip's card ends on the day of its last arrival; built here from the stored trip */
  const sfEnds = await page.evaluate(() => { const t = state.trips["sf-2026"], st = t.stops.filter(s => !s.retired), d = parseYMD(String(t.log.arrivedAt[st[st.length - 1].id]).slice(0, 10)); return fmtShort(parseYMD(t.departDate)) + " – " + fmtShort(d) + ", " + d.getFullYear(); });
  ok(`Trips card: Done · ${sfEnds} · ${sf.total.toLocaleString()} mi · 6 days`,
    /Done/.test(sfCard) && /^Sept 6 – \S+ \d+, \d{4}$/.test(sfEnds) && sfCard.indexOf(sfEnds) >= 0 &&
    new RegExp(`${sf.total.toLocaleString()} mi · 6 days · \\$`).test(sfCard), sfCard);
  ok("no console errors on the seeded SF trip", errors.length === 0, errors.join(" | "));
  await shot(page, "05-trips-sf.png");
  await toTrips();
  await sfCardLoc().click();
  await page.waitForSelector("#page-trip.active");
  await page.waitForTimeout(500);
  await shot(page, "06-sf-trip-tab.png");
  });

  /* ---- (g) paste an sf-move export through the Import UI ---- */
  section("(g) sf-move import", async () => {
  errors.length = 0;
  sfExport = readFileSync(SF_EXPORT, "utf8");
  fixture = JSON.parse(sfExport);
  const INJ_SWEPT = ["inj-h3", "inj-p3"];            /* planned, on a day with an actual of the same kind */
  /* actuals the sweep never touches, plus a planned pet fee on Day 4 — the Sun Lakes stop, where no pet fee was ever
     paid — which must survive because nothing real stands beside it. Since v118 closed the trip out the
     fixture itself has no planned rows left, so this planted one is what keeps the leave-alone branch tested. */
  const INJ_SURVIVORS = ["inj-keep", "inj-p3-paid", "inj-p4"];
  /* planting a real Day 3 pet fee also retires the fixture's own planned one; work out which of the
     fixture's rows the sweep is entitled to take rather than guessing at a total */
  const INJ_ACTUALS = [["hotel", 3], ["kane", 3]];
  const fixtureSwept = fixture.spend.entries.filter(e =>
    e.planned && INJ_ACTUALS.some(([cat, day]) => e.cat === cat && e.day === day)).map(e => e.id);
  await page.locator("#nav-back").click();
  await page.waitForSelector("#page-trips.active");
  /* three rows planted before the paste so dropStalePlanned has something of ours to sweep:
     two planned Day 3 rows (Day 3 has a real hotel, exp-007) and one confirmed by hand, which stays */
  await page.evaluate(() => {
    const t = state.trips["sf-2026"];
    t.spend.entries.push(
      { id: "inj-h3", amount: 150, cat: "hotel", note: "Hotel · Holbrook (TBD)", day: 3, stopId: "holbrook", ts: 1, planned: true, billsLater: false },
      { id: "inj-p3", amount: 50, cat: "kane", note: "Pet fee · Holbrook (TBD)", day: 3, stopId: "holbrook", ts: 1, planned: true, billsLater: false },
      { id: "inj-keep", amount: 231.21, cat: "hotel", note: "Arizonian, confirmed by hand", day: 3, stopId: "holbrook", ts: 1, planned: false, auto: false, billsLater: false },
      /* Day 3 has a real hotel (exp-007) but no real pet fee, so plant one — otherwise the pet-fee
         branch of the sweep has nothing to sweep against and would never be exercised */
      { id: "inj-p3-paid", amount: 50, cat: "kane", note: "Pet fee · Holbrook, paid", day: 3, stopId: "holbrook", ts: 1, planned: false, auto: false, billsLater: false },
      { id: "inj-p4", amount: 20, cat: "kane", note: "Pet fee · Sun Lakes (planned)", day: 4, stopId: "moms", ts: 1, planned: true, billsLater: false });
    save(state);
  });
  await toInfo();
  await page.locator("#dataPaste").fill(sfExport);
  dialogs.length = 0;
  await page.locator("#dataImport").click();
  await page.waitForFunction(() => /merged/.test(document.getElementById("dataStatus").textContent));
  eq("an sf-move paste never offers to replace everything", dialogs.length, 0);
  const toastText = await page.locator("#toast").innerText();
  const fxArrived = Object.keys(fixture.trip.arrived).filter(k => fixture.trip.arrived[k]);
  ok("summary toast", new RegExp(`Imported · ${fxArrived.length} stamps · 3 pack items · 2 packed · ` +
    `${fixture.spend.entries.length} spend rows · budget \\$1,500`).test(toastText), toastText);

  const merged = await page.evaluate(() => {
    const t = state.trips["sf-2026"];
    return { arrived: Object.keys(t.log.arrived).filter(k => t.log.arrived[k]).sort().join(","),
      rolled: t.log.rolled.strobert, departDate: t.departDate,
      packed: Object.keys(t.pack.packed).filter(k => t.pack.packed[k]).sort().join(","),
      budget: t.spend.budget, rows: t.spend.entries.length,
      onlyTrip: Object.keys(state.trips).join(",") };
  });
  /* the paste stamps the final stop; every earlier stop follows, including "start", which sf-move
     never flags because it has no card to tap */
  eq("arrived stamps from the paste, plus the ones the rule fills",
    merged.arrived, [...new Set(fxArrived.concat(["start"]))].sort().join(","));
  eq("rolled strobert 08:30", merged.rolled, "2026-09-06T08:30");
  eq("departDate from the paste", merged.departDate, "2026-09-06");
  eq("2 packed", merged.packed, "g-bag,r-skates");
  eq("budget 1500", merged.budget, 1500);
  /* a charge the seed retires takes its pasted row with it too — ask the app which ids those are
     rather than assuming the shipped data has none */
  const retiredIds = await page.evaluate(() => IMPORT_SF().charges.filter(c => c.retired).map(c => c.id));
  const fixtureRetired = fixture.spend.entries.filter(e => retiredIds.includes(e.id)).map(e => e.id);
  eq("spend rows = fixture entries + planted survivors − what the sweeps take",
    merged.rows,
    fixture.spend.entries.length + INJ_SURVIVORS.length - fixtureSwept.length - fixtureRetired.length);
  const sweptGone = await page.evaluate(ids => ids.filter(id => state.trips["sf-2026"].spend.entries.some(e => e.id === id)), fixtureSwept);
  eq("every fixture row the sweep was entitled to take is gone", sweptGone.join(","), "");
  eq("merged onto sf-2026 only — no trip added beside the two a fresh install seeds", merged.onlyTrip, "sf-2026,carmel-2026");

  /* the day decides the stop: sf-move stamps Buckeye/Quartzsite/Indio with nearestStop() → "moms",
     but they are Day 5 sessions and Day 5 closes at Coalinga */
  const day5 = await page.evaluate(() => {
    const t = state.trips["sf-2026"];
    const closes = d => { const st = t.stops.filter(s => !s.retired);
      const off = []; st.forEach((s, i) => off.push(i === 0 ? 0 : off[i - 1] + (i === 1 ? 0 : (s0 => s0.overnight ? Math.max(1, +s0.nights || 1) : 0)(st[i - 1]))));
      for (let i = 1; i < st.length; i++) if (off[i] === d - 1) return st[i].id;
      return st[st.length - 1].id; };
    const rows = t.spend.entries.filter(e => e.day === 5 && e.cat === "charging");
    return { closesDay5: closes(5), rows: rows.map(r => ({ id: r.id, stopId: r.stopId, src: r.srcStopId || null })) };
  });
  eq("Day 5 closes at Coalinga", day5.closesDay5, "coalinga");
  ok("every Day 5 charge sits on the stop that closes Day 5",
    day5.rows.length > 0 && day5.rows.every(r => r.stopId === day5.closesDay5),
    JSON.stringify(day5.rows));
  ok("no Day 5 charge is filed under the Sun Lakes stop", day5.rows.every(r => r.stopId !== "moms"), JSON.stringify(day5.rows));
  const moved = day5.rows.filter(r => r.src === "moms");
  ok("the ones sf-move mis-stamped keep srcStopId moms", moved.length >= 3,
    `${moved.length} rows carry srcStopId "moms": ${JSON.stringify(day5.rows)}`);

  /* the finished trip came over whole */
  const fin = await page.evaluate(() => {
    const t = state.trips["sf-2026"];
    return { sf: t.log.arrivedAt.sf, rolledSf: t.log.rolled.sf || null };
  });
  eq("arrivedAt.sf equals the paste's", fin.sf, fixture.trip.arrivedAt.sf);
  const d2d6 = await page.evaluate(() => {
    const st = state.trips["sf-2026"];
    return { rolled: st.log.rolled.sf || null, at: st.log.arrivedAt.sf || null };
  });
  ok("Day 6 door-to-door has both ends after the paste, or neither",
    (!!d2d6.rolled) === (!!fixture.trip.rolled.sf), JSON.stringify(d2d6));

  /* the sf-move migration fixed the Day 1 arrival date; Mile Marker copies stamps verbatim */
  eq("Day 1 arrival lands on Sept 6",
    (await page.evaluate(() => state.trips["sf-2026"].log.arrivedAt.strobert || "")).slice(0, 10), "2026-09-06");

  /* a planned row never outlives its actual — scanned by day + category, not by id */
  const stale = await page.evaluate(() => {
    const e = state.trips["sf-2026"].spend.entries, bad = [];
    ["hotel", "kane"].forEach(cat => {
      const actualDays = new Set(e.filter(x => !x.planned && x.cat === cat).map(x => x.day));
      e.forEach(x => { if (x.planned && x.cat === cat && actualDays.has(x.day)) bad.push(cat + " day " + x.day + " " + x.id); });
    });
    return { bad, hotelActualDays: [...new Set(e.filter(x => !x.planned && x.cat === "hotel").map(x => x.day))].sort(),
      plannedKane: e.filter(x => x.planned && x.cat === "kane").map(x => x.id + "@" + x.day),
      injected: e.filter(x => ["inj-h3", "inj-p3"].includes(x.id)).map(x => x.id),
      keptConfirmed: ["inj-keep", "inj-p3-paid"].every(id => e.some(x => x.id === id && x.planned === false)) };
  });
  ok("actual hotel rows exist to sweep against", stale.hotelActualDays.length >= 3, JSON.stringify(stale.hotelActualDays));
  eq("the injected Day 3 planned rows are gone", stale.injected.join(","), "");
  ok("the hand-confirmed Day 3 rows survive", stale.keptConfirmed, "a planted actual went missing");
  eq("no planned row survives on a day that has an actual of the same kind", stale.bad.join(","), "");
  ok("a planned pet fee on a day with no real one is left alone", stale.plannedKane.includes("inj-p4@4"), JSON.stringify(stale.plannedKane));

  await toTrips();
  await sfCardLoc().click();
  await page.waitForSelector("#page-trip.active");
  const after = await page.evaluate(() => ({ pos: routePos(), cumAmarillo: RT.CUM[2] }));
  ok("progress at or past Amarillo", after.pos >= after.cumAmarillo - 0.5, `${after.pos} vs ${after.cumAmarillo}`);
  await page.locator("#nav-back").click();
  await page.waitForSelector("#page-trips.active");

  /* second paste changes no leaf */
  const before2 = await page.evaluate(() => JSON.stringify(state.trips["sf-2026"]));
  await toInfo();
  await page.locator("#dataPaste").fill(sfExport);
  await page.locator("#dataImport").click();
  await page.waitForFunction(() => /merged/.test(document.getElementById("dataStatus").textContent));
  const after2 = await page.evaluate(() => JSON.stringify(state.trips["sf-2026"]));
  ok("a second paste changes nothing", before2 === after2,
    before2 === after2 ? "" : "trip JSON differs after the second import");

  /* ---- (g) cont. — same-id replace carries the close-out, and the seed-row dismissal rule ---- */
  const pasteJSON = async obj => {
    await toInfo();
    await page.locator("#dataPaste").fill(JSON.stringify(obj));
    await page.locator("#dataImport").click();
    await page.waitForFunction(() => /merged/.test(document.getElementById("dataStatus").textContent));
  };
  const trip = () => page.evaluate(() => state.trips["sf-2026"]);
  const handRow = fixture.spend.entries.find(e => e.amount === 18.72);
  ok("the fixture carries the renamed hand row", !!handRow && handRow.note === "Water", JSON.stringify(handRow));
  ok("the fixture carries the close-out flag", fixture.spend.spendCloseoutV1 === true);
  /* a phone BEFORE the close-out: the five rows planned, "Watter", Ship Sticks planned */
  const pre = JSON.parse(sfExport);
  const PRE_BILLS = { "seed-t1": true, "seed-t2": true };
  pre.spend.entries.forEach(e => {
    if (/^seed-/.test(e.id)) { e.planned = true; e.billsLater = !!PRE_BILLS[e.id]; }
    if (e.id === handRow.id) e.note = "Watter";
  });
  pre.spend.entries.push({ id: "seed-m0", amount: 240, cat: "misc", note: "Ship Sticks · 3 pieces", day: 0, stopId: null, ts: 1, planned: true, billsLater: false });
  delete pre.spend.spendCloseoutV1;
  await pasteJSON(pre);
  let tr = await trip();
  eq("before the close-out the hand row reads Watter", tr.spend.entries.find(e => e.id === handRow.id).note, "Watter");
  eq("before the close-out seed-p2 is planned", tr.spend.entries.find(e => e.id === "seed-p2").planned, true);
  /* now the real, closed-out export: same ids, so the replace must carry the change */
  await pasteJSON(fixture);
  tr = await trip();
  const p2 = tr.spend.entries.find(e => e.id === "seed-p2"), hr = tr.spend.entries.find(e => e.id === handRow.id);
  eq("same-id replace carries planned → actual", p2.planned, false);
  eq("same-id replace carries the rename, under the original id", hr && hr.note, "Water");
  ok("Ship Sticks, absent from the closed-out paste, is dismissed — shape (a)",
    !tr.spend.entries.some(e => e.id === "seed-m0") && tr.spend.dismissed["seed-m0"] === true);

  /* the three shapes, built in memory from the regenerated fixture */
  const shaped = JSON.parse(sfExport);
  shaped.spend.entries = shaped.spend.entries.filter(e => e.id !== "seed-t1");          /* (a) absent */
  shaped.spend.entries.find(e => e.id === "seed-t2").retired = true;                  /* (b) retired:true */
  shaped.spend.retired = ["seed-p3"];                                                 /* (c) named */
  await pasteJSON(shaped);
  tr = await trip();
  const ids = tr.spend.entries.map(e => e.id);
  ["seed-t1", "seed-t2", "seed-p3"].forEach(id => {
    ok(`${id} is gone from entries`, !ids.includes(id));
    eq(`${id} is in spend.dismissed`, tr.spend.dismissed[id], true);
  });
  const keep = id => tr.spend.entries.find(e => e.id === id);
  ok("seed-p2 stays, an actual at 75", keep("seed-p2") && keep("seed-p2").planned === false && keep("seed-p2").amount === 75,
    JSON.stringify(keep("seed-p2")));
  ok("seed-p5 stays, an actual at 50", keep("seed-p5") && keep("seed-p5").planned === false && keep("seed-p5").amount === 50,
    JSON.stringify(keep("seed-p5")));
  ok("the Water row stays under its original id at 18.72",
    keep(handRow.id) && keep(handRow.id).note === "Water" && keep(handRow.id).amount === 18.72, JSON.stringify(keep(handRow.id)));
  /* the kept seed rows render as ordinary actuals — no planned tag, the amount shown plain */
  await toTrips();
  await sfCardLoc().click();
  await page.waitForSelector("#page-trip.active");
  await page.locator("#nav-spend").click();
  await page.waitForSelector("#page-spend.active");
  const cap = await page.evaluate(() => ["seed-p2", "seed-p5"].map(id => {
    const r = document.querySelector(`#spendDays .sprow[data-id="${id}"]`);
    return r ? { id, text: r.innerText.replace(/\n/g, " | "), plan: r.classList.contains("plan") } : { id, missing: true };
  }));
  cap.forEach(c => ok(`${c.id} renders as an actual (${c.text || "missing"})`, !c.missing && !c.plan && !/planned/.test(c.text)));
  await page.locator("#nav-back").click();
  await page.waitForSelector("#page-trips.active");
  const shapedBefore = await page.evaluate(() => JSON.stringify(state.trips["sf-2026"]));
  await pasteJSON(shaped);
  const shapedAfter = await page.evaluate(() => JSON.stringify(state.trips["sf-2026"]));
  ok("pasting the three shapes again changes nothing", shapedBefore === shapedAfter);
  /* and a seed refresh never brings a dismissed row back */
  await page.evaluate(() => { state.trips["sf-2026"].seedRev = "an older build"; save(state); });
  await page.reload();
  await page.waitForSelector("#page-trip.active, #page-trips.active");
  const reseeded = await page.evaluate(() => {
    const t = state.trips["sf-2026"];
    return { rev: t.seedRev, back: ["seed-t1", "seed-t2", "seed-p3", "seed-m0"].filter(id => t.spend.entries.some(e => e.id === id)) };
  });
  eq("the refresh ran: a trip stored with an older revision is brought forward to the seed's", reseeded.rev, await page.evaluate(() => IMPORT_SF.rev));
  eq("no dismissed seed row came back with it", reseeded.back.join(","), "");
  eq("the map form of a named list is read too", await page.evaluate(() => listIds({ a: true, b: false, c: 1 }).join(",")), "a,c");
  if (await page.locator("#page-trip.active").count()) { await page.locator("#nav-back").click(); await page.waitForSelector("#page-trips.active"); }
  ok("no console errors importing sf-move data", errors.length === 0, errors.join(" | "));
  });

  /* ---- (h) Mile Marker export → import round-trip ---- */
  section("(h) Mile Marker export + import", async () => {
  errors.length = 0;
  const exported = await page.evaluate(() => exportText());
  const parsed = JSON.parse(exported);
  ok("export is the whole mileMarker_v1 object", !!parsed.trips["sf-2026"] && !!parsed.settings && !!parsed.meta,
    Object.keys(parsed).join(","));
  /* rename the trip inside the export, paste it back, confirm the replace */
  parsed.trips["sf-2026"].name = "Round Trip";
  await toInfo();
  await page.locator("#dataPaste").fill(JSON.stringify(parsed));
  dialogs.length = 0; dialogAction = "accept";
  await page.locator("#dataImport").click();
  await page.waitForSelector("#page-trip.active, #page-trips.active");
  await page.waitForTimeout(300);
  ok("Mile Marker paste asks before replacing", /Replace everything/.test(dialogs[0] || ""), dialogs.join(" | "));
  eq("state replaced by the paste", await page.evaluate(() => state.trips["sf-2026"].name), "Round Trip");
  /* a cancelled confirm leaves the store alone */
  await page.evaluate(() => { if (!document.body.classList.contains("listview")) document.getElementById("nav-back").click(); });
  await page.waitForSelector("#page-trips.active");
  await toInfo();
  await page.locator("#dataPaste").fill(JSON.stringify({ trips: {}, meta: { touched: {}, stamped: true } }));
  dialogAction = "dismiss";
  await page.locator("#dataImport").click();
  await page.waitForFunction(() => /cancelled/.test(document.getElementById("dataStatus").textContent));
  eq("cancelling the confirm keeps the trips", await page.evaluate(() => Object.keys(state.trips).join(",")), "sf-2026,carmel-2026");
  /* junk is refused */
  await toInfo();
  await page.locator("#dataPaste").fill("not json at all");
  await page.locator("#dataImport").click();
  await page.waitForFunction(() => /not JSON/.test(document.getElementById("dataStatus").textContent));
  ok("junk paste refused", true);
  ok("no console errors on the export/import round-trip", errors.length === 0, errors.join(" | "));
  });

  /* ---- (i) seed refresh: a Build-2-shaped trip is brought forward, not rebuilt ---- */
  section("(i) seed refresh retires dropped stops", async () => {
  errors.length = 0;
  await page.evaluate(s => {
    localStorage.clear();
    localStorage.setItem("mileMarker_v1", JSON.stringify(s));
    localStorage.setItem("mileMarkerActive", "sf-2026");
  }, buildTwoShapedState());
  await page.reload();
  await page.waitForSelector("#page-trip.active");
  const ref = await page.evaluate(() => {
    const t = state.trips["sf-2026"];
    return {
      seedRev: t.seedRev,
      route: RT.stops.map(s => s.id).join(","),
      retired: t.stops.filter(s => s.retired).map(s => s.id).sort().join(","),
      kept: t.stops.map(s => s.id).join(","),
      abqStamp: t.log.arrived.abq === true && t.log.arrivedAt.abq === "2026-09-08T16:30",
      charges: t.charges.length,
      dupIds: t.charges.length - new Set(t.charges.map(c => c.id)).size,
      localCharge: t.charges.some(c => c.id === "chg-local"),
      oasis: t.charges.some(c => c.id === "chg-oasis"),
      seedCharges: IMPORT_SF().charges.length,
      p2: t.spend.entries.find(e => e.id === "seed-p2"),
      m0: t.spend.entries.some(e => e.id === "seed-m0"),
      p3: t.spend.entries.find(e => e.id === "seed-p3"),
      strip: [...document.querySelectorAll("#tripProg .tps")].length,
      cards: [...document.querySelectorAll("#tripStops .card[data-stop]")].map(c => c.getAttribute("data-stop")).join(","),
      nodes: document.querySelectorAll("#nodeG circle.nd").length
    };
  });
  eq("seedRev brought forward to the seed's own revision", ref.seedRev, await page.evaluate(() => IMPORT_SF.rev));
  eq("abq + la retired", ref.retired, "abq,la");
  ok("retired stops are kept in the data", /abq/.test(ref.kept) && /la/.test(ref.kept), ref.kept);
  eq("route skips the retired stops", ref.route, "start,strobert,amarillo,holbrook,moms,coalinga,sf");
  eq("stop list skips them too", ref.cards, "start,strobert,amarillo,holbrook,moms,coalinga,sf");
  eq("progress strip has 7 dots", ref.strip, 7);
  eq("map draws 7 stop nodes", ref.nodes, 7);
  ok("abq's Arrived stamp survives", ref.abqStamp, JSON.stringify(ref.abqStamp));
  eq("every seeded session plus the locally logged one", ref.charges, ref.seedCharges + 1);
  eq("no duplicate charge ids", ref.dupIds, 0);
  ok("a locally logged charge is kept", ref.localCharge);
  ok("the fulfilled planned charger is gone", !ref.oasis, "chg-oasis survived the refresh");
  /* v118 seeds the pet fee as an actual: the old planned row is replaced wholesale by the seed's */
  ok("planned row refreshed to the seed's actual", ref.p2 && ref.p2.amount === 75 && ref.p2.planned === false,
    JSON.stringify(ref.p2));
  ok("a planned seed row the seed no longer carries is gone (Ship Sticks)", !ref.m0, "seed-m0 survived the refresh");
  ok("a hand-confirmed row is left alone", ref.p3 && ref.p3.planned === false && ref.p3.amount === 42,
    JSON.stringify(ref.p3));
  const boot1 = await page.evaluate(() => JSON.stringify(state.trips["sf-2026"]));
  await page.reload();
  await page.waitForSelector("#page-trip.active");
  const boot2 = await page.evaluate(() => JSON.stringify(state.trips["sf-2026"]));
  ok("a second boot changes no leaf", boot1 === boot2, boot1 === boot2 ? "" : "trip JSON differs after the second boot");
  ok("no console errors on the seed refresh", errors.length === 0, errors.join(" | "));
  });

  /* ---- (j) disp import drives the Pack groups ---- */
  section("(j) Pack groups come from the pasted disp", async () => {
  errors.length = 0;
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector("#page-trip.active");
  await page.locator("#nav-back").click();
  await page.waitForSelector("#page-trips.active");
  /* sf-move's own remove handler deletes the disp, so a real export can never carry both. Tag the
     removed id car here so the only thing keeping it out of the pack list is `removed` itself —
     without this the branch is untestable (drop `gone[id]` from packFromDisp and (j) still passes). */
  const withDisp = JSON.parse(sfExport);
  const removedId = Object.keys(withDisp.removed || {})[0];
  withDisp.disp[removedId] = "car";
  await toInfo();
  await page.locator("#dataPaste").fill(JSON.stringify(withDisp));
  await page.locator("#dataImport").click();
  await page.waitForFunction(() => /merged/.test(document.getElementById("dataStatus").textContent));
  const dispExpect = { ...withDisp.disp }; delete dispExpect[removedId];
  const removedExpect = Object.keys(withDisp.removed || {});
  const wantCar = Object.keys(dispExpect).filter(k => dispExpect[k] === "car").length;
  const wantShip = Object.keys(dispExpect).filter(k => dispExpect[k] === "ship").length;
  const sellIds = Object.keys(dispExpect).filter(k => ["sell", "leave"].includes(dispExpect[k]));
  await toTrips();
  await sfCardLoc().click();
  await page.waitForSelector("#page-trip.active");
  await page.locator("#nav-pack").click();
  await page.waitForSelector("#page-pack.active");
  const packed = await page.evaluate(() => {
    const t = state.trips["sf-2026"];
    return { ids: t.pack.items.map(i => i.id + ":" + i.group).sort().join(","),
      packedCount: Object.keys(t.pack.packed).filter(k => t.pack.packed[k]).length,
      groups: [...document.querySelectorAll("#packGroups .sec-head")].map(h =>
        h.querySelector(".t").textContent + " " + h.querySelector(".m").textContent.trim()) };
  });
  const inGroup = g => Object.keys(dispExpect).filter(k => dispExpect[k] === g);
  const packedIn = g => inGroup(g).filter(k => fixture.packed[k]).length;
  eq(`Car ${wantCar}`, packed.groups[0], `Car ${packedIn("car")}/${wantCar}`);
  eq(`Ship ${wantShip}`, packed.groups[1], `Ship ${packedIn("ship")}/${wantShip}`);
  ok("no Undecided group when nothing is undecided", !packed.groups.some(g => /^Undecided/.test(g)),
    packed.groups.join(" | "));
  ok("sell-tagged items are not packed", sellIds.every(id => !packed.ids.includes(id + ":")),
    `${sellIds.join(",")} vs ${packed.ids}`);
  eq("the removed id really is tagged car in the paste", withDisp.disp[removedId], "car");
  ok("a removed item stays out even with a car disp", removedExpect.every(id => !packed.ids.includes(id + ":")),
    `${removedExpect.join(",")} vs ${packed.ids}`);
  eq("packed count unchanged", packed.packedCount,
    Object.keys(fixture.packed).filter(k => fixture.packed[k]).length);
  ok("no console errors on the disp import", errors.length === 0, errors.join(" | "));
  });

  /* ---- screenshots: Trips, Trip and Pack at 390 and at 1194 ---- */
  section("390 and 1194: tabs, sheets, gate 2 (no tildes) and the stat rows (port #7a)", async () => {
  await page.waitForTimeout(2800);   /* let the import toast expire so it is not in the shots */
  /* port #7a: every visible stat row — equal columns (±1px), nothing clipped, no ellipsis, whole dollars */
  const statRowsOk = async label => {
    const rows = await page.evaluate(() => [...document.querySelectorAll(".statrow")].filter(r => r.offsetParent).map(r => {
      const cells = [...r.children];
      return { id: r.className, widths: cells.map(c => c.getBoundingClientRect().width),
        clipped: cells.filter(c => c.scrollWidth > c.clientWidth + 1 || [...c.querySelectorAll("*")].some(k => k.scrollWidth > k.clientWidth + 1)).length,
        cs: cells.map(c => getComputedStyle(c).justifyContent), text: r.innerText };
    }));
    ok(`${label}: at least one stat row is on screen`, rows.length > 0);
    rows.forEach(r => {
      const spread = Math.max(...r.widths) - Math.min(...r.widths);
      ok(`${label} · ${r.id}: ${r.widths.length} equal columns (spread ${spread.toFixed(2)}px)`, spread <= 1);
      eq(`${label} · ${r.id}: nothing overflows its cell`, r.clipped, 0);
      ok(`${label} · ${r.id}: no ellipsis`, !/…/.test(r.text), r.text);
      /* Chromium 158 reports a flex container's computed justify-content as "flow-end" where older builds said "flex-end" — same layout, new spelling */
      ok(`${label} · ${r.id}: cells sit on the bottom`, r.cs.every(v => v === "flex-end" || v === "flow-end"), r.cs.join(","));
      const cents = (r.text.match(/\$[\d,]+\.\d+/g) || []);
      eq(`${label} · ${r.id}: every $ figure is whole dollars`, cents.join(" "), "");
    });
  };
  for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    await page.locator("#nav-back").click();
    await page.waitForSelector("#page-trips.active");
    await page.waitForTimeout(300);
    await shot(page, `w${w}-1-trips.png`);
    await noTilde(`${w} Trips`);
    /* the sheets the suite opens: New trip (Basics) and the App-data export */
    await page.locator("#newTripBtn").click();
    await page.waitForSelector("#basicsSheet");
    await noTilde(`${w} New trip sheet`);
    await page.locator("#btCancel").click();
    await toInfo();
    await page.locator("#dataExport").click();
    await page.waitForSelector(".modal-back");
    await noTilde(`${w} App data export`);
    await page.locator(".modal-back #dmDone").click();
    await toTrips();
    await sfCardLoc().click();
    await page.waitForSelector("#page-trip.active");
    await page.waitForTimeout(600);
    await shot(page, `w${w}-2-trip.png`);
    await noTilde(`${w} Trip`);
    await statRowsOk(`${w} Trip`);
    await page.evaluate(() => document.querySelector("#tripStats").scrollIntoView({ block: "start" }));
    await page.waitForTimeout(250);
    await shot(page, `w${w}-2d-trip-stats.png`);
    await page.locator('#tripStats [data-act="filter"]').click();
    await page.waitForSelector("#statsFilter");
    await noTilde(`${w} Stats filter sheet`);
    await page.locator("#statsFilter [data-close]").click();
    /* charging row open: the sessions are grouped by the stop that closes their day.
       The app scrolls inside #scroll, so fullPage would only ever capture one viewport. */
    await page.evaluate(() => { if (!document.getElementById("chgRow").classList.contains("open")) document.querySelector("#chgRow .chgh").click(); });
    await page.waitForTimeout(450);
    await page.evaluate(() => document.querySelector("#chgRow .chgh").scrollIntoView({ block: "start" }));
    await page.waitForTimeout(250);
    await shot(page, `w${w}-2b-trip-charging.png`);
    /* and the Day 5 group — Buckeye, Quartzsite and Indio come over stamped "moms" and must show here */
    await page.evaluate(() => {
      const g = [...document.querySelectorAll("#chgRow .chgl .chgg")].find(e => /DAY 5/i.test(e.textContent));
      if (g) g.scrollIntoView({ block: "start" });
    });
    await page.waitForTimeout(250);
    await shot(page, `w${w}-2c-charging-day5.png`);
    await page.evaluate(() => { document.getElementById("scroll").scrollTop = 0;
      if (document.getElementById("chgRow").classList.contains("open")) document.querySelector("#chgRow .chgh").click(); });
    await page.locator("#nav-pack").click();
    await page.waitForSelector("#page-pack.active");
    await page.waitForTimeout(400);
    await shot(page, `w${w}-3-pack.png`);
    await noTilde(`${w} Pack`);
    await page.locator("#nav-spend").click();
    await page.waitForSelector("#page-spend.active");
    await page.waitForTimeout(400);
    await shot(page, `w${w}-4-spend.png`);
    await noTilde(`${w} Spend`);
    await statRowsOk(`${w} Spend`);
    for (const d of [0, 2]) {
      await page.evaluate(d => { const c = document.querySelector(`#spendDays .spday[data-day="${d}"]`); if (c) c.scrollIntoView({ block: "start" }); }, d);
      await page.waitForTimeout(200);
      await shot(page, `w${w}-4-spend-day${d}.png`);
    }
    await page.evaluate(() => document.querySelector("#spProj2").scrollIntoView({ block: "center" }));
    await page.waitForTimeout(200);
    await shot(page, `w${w}-4-spend-projection.png`);
    await page.locator("#importLink").click();
    await page.waitForSelector(".modal-back textarea.imp");
    await noTilde(`${w} Import transactions sheet`);
    await page.locator("#impClose").click();
  }
  /* the words themselves: no seed note and no fixture note carries a tilde either */
  const seedNotes = await page.evaluate(() => JSON.stringify(IMPORT_SF()));
  ok("no tilde in any IMPORT_SF string", seedNotes.indexOf("~") < 0);
  ok("no tilde in any IMPORT_CARMEL string", (await page.evaluate(() => JSON.stringify(IMPORT_CARMEL()))).indexOf("~") < 0);
  ok("no tilde in any fixture string", sfExport.indexOf("~") < 0);
  ok("no console errors at either width", errors.length === 0, errors.join(" | "));
  });

  /* ---- (k) retired charges ---- */
  section("(k) a retired charge keeps its id and leaves everything else", async () => {
  errors.length = 0;
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector("#page-trip.active");
  const before = await page.evaluate(() => {
    const t = T();
    return { charges: t.charges.length, live: realCharges().length,
      rows: t.spend.entries.filter(e => e.cat === "charging").length,
      nodes: document.querySelectorAll("#nodeG .chg").length };
  });
  /* pick a session the seed has not already retired, so the deltas below are always real */
  const victim = await page.evaluate(() => {
    const live = T().charges.filter(c => !c.retired && !c.planned && /^chg-\d+$/.test(c.id));
    return live[live.length - 1].id;
  });
  await page.evaluate(id => {
    T().charges.filter(c => c.id === id)[0].retired = true;
    save(state); renderAll();
  }, victim);
  await page.waitForTimeout(200);
  const afterRetire = await page.evaluate(id => {
    const t = T();
    return { stillThere: t.charges.some(c => c.id === id), charges: t.charges.length,
      live: realCharges().length, inChargesOf: chargesOf().some(c => c.id === id),
      row: t.spend.entries.some(e => e.id === id),
      rows: t.spend.entries.filter(e => e.cat === "charging").length,
      nodes: document.querySelectorAll("#nodeG .chg").length,
      inDayStats: (dayStats(5) || { ch: [] }).ch.some(c => c.id === id),
      header: document.querySelector("#chgRow .chgh").innerText };
  }, victim);
  ok("the retired charge is still in trip.charges", afterRetire.stillThere);
  eq("nothing was renumbered or deleted", afterRetire.charges, before.charges);
  ok("it is out of chargesOf()", !afterRetire.inChargesOf);
  eq("one fewer live session", afterRetire.live, before.live - 1);
  ok("its Spend row is gone", !afterRetire.row);
  eq("one fewer charging row", afterRetire.rows, before.rows - 1);
  eq("one fewer map node", afterRetire.nodes, before.nodes - 1);
  ok("it is out of the day's stats", !afterRetire.inDayStats);
  ok("the charging row header counts the live ones",
    new RegExp(`${afterRetire.live}\\s+stops`).test(afterRetire.header), afterRetire.header);
  /* a row the user confirmed by hand is theirs, not the seeder's */
  await page.evaluate(id => {
    const t = T();
    t.charges.filter(c => c.id === id)[0].retired = false;
    save(state); renderAll();
  }, victim);
  await page.waitForTimeout(150);
  await page.evaluate(id => {
    const t = T(), row = t.spend.entries.filter(e => e.id === id)[0];
    row.auto = false; row.amount = 99.99;
    t.charges.filter(c => c.id === id)[0].retired = true;
    save(state); renderAll();
  }, victim);
  await page.waitForTimeout(150);
  const kept = await page.evaluate(id => {
    const e = T().spend.entries.filter(x => x.id === id)[0];
    return e ? e.amount : null;
  }, victim);
  eq("a hand-confirmed row survives its charge being retired", kept, 99.99);
  /* and the structural count still adds up with a retired row in the sequence */
  const seq2 = await page.evaluate(() => {
    const all = T().charges.filter(c => /^chg-\d+$/.test(c.id)), n = c => +c.id.slice(4);
    return { high: Math.max(...all.map(n)), retired: all.filter(c => c.retired).length,
      live: all.filter(c => !c.retired && !c.planned).length };
  });
  eq("live == highest id − retired, with a retired row explaining the gap",
    seq2.live, seq2.high - seq2.retired);
  ok("no console errors retiring a charge", errors.length === 0, errors.join(" | "));
  });

  /* ---- (l) an undriven day reads dashes — built in-page, never by relying on empty fixture data ---- */
  section("(l) undriven day", async () => {
  errors.length = 0;
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector("#page-trip.active");
  /* Port #14: every day of the SF trip is driven now, so lift one day's sessions and stamps, assert
     the dashes, then put them back. No test may depend on a day happening to be empty. */
  const dashes = await page.evaluate(() => {
    const t = T(), DAY = 4;
    const stop = stopClosingDay(t, DAY);
    const lifted = t.charges.filter(c => c.date && dayForDate(parseYMD(c.date)) === DAY);
    const keptCharges = t.charges.slice();
    const keptRolled = t.log.rolled[stop.id], keptAt = t.log.arrivedAt[stop.id], keptArr = t.log.arrived[stop.id];
    t.charges = t.charges.filter(c => lifted.indexOf(c) < 0);
    delete t.log.rolled[stop.id]; delete t.log.arrivedAt[stop.id]; delete t.log.arrived[stop.id];
    buildRoute();
    const empty = dayStats(DAY);
    const out = { lifted: lifted.length, stop: stop.id, emptyIsNull: empty === null,
      d2d: empty ? empty.d2d : null, sessions: empty ? empty.ch.length : 0 };
    /* restore */
    t.charges = keptCharges;
    if (keptRolled) t.log.rolled[stop.id] = keptRolled;
    if (keptAt) t.log.arrivedAt[stop.id] = keptAt;
    if (keptArr) t.log.arrived[stop.id] = keptArr;
    buildRoute();
    out.restored = t.charges.length;
    out.restoredStats = !!dayStats(DAY);
    return out;
  });
  ok("the day had sessions to lift", dashes.lifted > 0, `${dashes.lifted} lifted from ${dashes.stop}`);
  ok("with nothing driven the day has no stats at all", dashes.emptyIsNull || (dashes.d2d === null && dashes.sessions === 0),
    JSON.stringify(dashes));
  ok("and everything was put back", dashes.restoredStats, JSON.stringify(dashes));
  const hm6 = await page.evaluate(() => hm(null));
  eq("an unknown duration renders as a dash", hm6, "—");
  ok("no console errors on the undriven-day check", errors.length === 0, errors.join(" | "));
  });

  /* ---- (m) time-zone-aware timing — port #1, sf-move a750b1a, test/trip-time.test.js at a0489f4 ----
     Every stamp is a zone-less wall clock, so a span is only right if each end is read in the zone it
     was taken in. These drive the app's OWN dayStats(); the stamps and the expected strings are sf-move's
     test's, and the expected spans come from its `naive` formula, never retyped. Run under a foreign
     TZ (TZ=Pacific/Auckland npm test) and every number here must still hold — that is the falsifier
     for "never the phone's zone". */
  section(`(m) time zones (device TZ ${Intl.DateTimeFormat().resolvedOptions().timeZone})`, async () => {
  errors.length = 0;
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector("#page-trip.active");
  const naive = (a, b) => (Date.parse(b + "Z") - Date.parse(a + "Z")) / 60000;
  const hmS = m => Math.floor(m / 60) + "h " + String(m % 60).padStart(2, "0") + "m";
  const zones = await page.evaluate(() => T().stops.map(s => s.id + "=" + (s.tz || "?")));
  ok(`every seeded stop carries an IANA zone (${zones.join(" ")})`, zones.every(z => !/=\?$/.test(z)));
  const tzDay = (stopId, d, rolled, arrived) => page.evaluate(({ stopId, d, rolled, arrived }) => {
    const t = T(); t.log.rolled[stopId] = rolled; t.log.arrivedAt[stopId] = arrived; t.log.arrived[stopId] = true;
    const r = dayStats(d);
    return { d2d: r.d2d, rolledTz: r.rolledTz, tz: r.tz,
      shown: (r.rolled ? fmtTime(r.rolled) : "") + " → " + (r.arrived ? fmtTime(r.arrived) : "") };
  }, { stopId, d, rolled, arrived });
  {   /* Day 3: Amarillo (CDT, UTC-5) → Holbrook (MST, UTC-7) — crosses a zone */
    const R = "2026-09-08T08:00", A = "2026-09-08T16:30", r = await tzDay("holbrook", 3, R, A);
    ok(`Day 3 reads each stamp in its own zone (${r.rolledTz} → ${r.tz})`, r.rolledTz === "America/Chicago" && r.tz === "America/Phoenix");
    eq(`Day 3 door to door = the wall clocks' ${hmS(naive(R, A))} + the two hours the zone change adds`, r.d2d, naive(R, A) + 120);
    eq("Day 3 door to door reads 10h 30m", hmS(r.d2d), "10h 30m");
    eq("Day 3 still SHOWS the stamps as written", r.shown, "8:00 AM → 4:30 PM");
  }
  {   /* Day 5: Sun Lakes (MST) → Coalinga (PDT) — same offset in September, so no shift */
    const R = "2026-09-10T07:15", A = "2026-09-10T14:45", r = await tzDay("coalinga", 5, R, A);
    ok(`Day 5 crosses Phoenix → Los Angeles (${r.rolledTz} → ${r.tz})`, r.rolledTz === "America/Phoenix" && r.tz === "America/Los_Angeles");
    eq("Day 5 door to door is unshifted — Arizona keeps no DST", r.d2d, naive(R, A));
    eq("Day 5 still SHOWS the stamps as written", r.shown, "7:15 AM → 2:45 PM");
  }
  {   /* the primitive itself */
    const z = await page.evaluate(() => {
      const C = id => T().charges.filter(c => c.id === id)[0];
      return { chi: zonedToEpoch("2026-09-08T08:00", "America/Chicago"), phx: zonedToEpoch("2026-09-08T08:00", "America/Phoenix"),
        den: zonedToEpoch("2026-09-08T08:00", "America/Denver"), la: zonedToEpoch("2026-09-08T08:00", "America/Los_Angeles"),
        winter: zonedToEpoch("2026-12-08T08:00", "America/Los_Angeles"), summer: zonedToEpoch("2026-07-08T08:00", "America/Los_Angeles"),
        c19: { tz: chgTz(C("chg-019")), ts: chgTs(C("chg-019")) },
        tx: chgTz(C("chg-012")), nm: chgTz(C("chg-016")), ca: chgTz(C("chg-029")), il: chgTz(C("chg-001")),
        wall22: fmtTime(chgWall(C("chg-022"))), stored22: C("chg-022").time };
    });
    const H = 3600000;
    eq("Phoenix is two hours behind Chicago on a September morning", (z.phx - z.chi) / H, 2);
    eq("Denver is one hour behind Chicago", (z.den - z.chi) / H, 1);
    eq("Los Angeles and Phoenix are the same clock in September", (z.la - z.phx) / H, 0);
    ok("the same wall clock is a different instant in PST and PDT — the solve follows DST",
      z.winter - z.summer !== 0 && (z.winter % H) - (z.summer % H) === 0);
    ok(`a charge takes its zone from its address (TX ${z.tx} · NM ${z.nm} · CA ${z.ca} · IL ${z.il})`,
      z.tx === "America/Chicago" && z.nm === "America/Denver" && z.ca === "America/Los_Angeles" && z.il === "America/Chicago");
    ok(`an Arizona charge is an instant in Phoenix (${z.c19.tz})`, z.c19.tz === "America/Phoenix" && !isNaN(z.c19.ts));
    ok(`a charge still displays its station-local clock (${z.stored22} → ${z.wall22})`, z.wall22 === "1:51 PM" && z.stored22 === "13:51");
  }
  {   /* the finished trip — sf-move's SF-arrival block. Fresh install: the seed carries 9:11 and no roll */
    const SF = "2026-09-11T09:11";
    const f6 = await page.evaluate(SF => { const t = T(), sf = t.stops.filter(s => !s.retired).pop(), r = dayStats(RT.DAYS);
      return { at: t.log.arrivedAt.sf, arrivedT: r ? r.arrivedT : null, want: zonedToEpoch(SF, sf.tz), rolled: t.log.rolled.sf || null, d2d: r ? r.d2d : null }; }, SF);
    eq("fresh install: arrivedAt.sf is 9:11", f6.at, SF);
    eq("fresh install: the Day 6 arrival instant is 9:11 read in SF's own zone", f6.arrivedT, f6.want);
    ok('fresh install: no Day 6 roll, so door to door stays "—" (not fabricated)', f6.rolled === null && f6.d2d === null);
    /* the device that tapped: sf-move's TAPPED stamps, pasted. Day 6 is Coalinga → SF, one zone */
    const TAPPED = { trip: { departDate: "2026-09-06",
        arrived: { strobert: true, amarillo: true, holbrook: true, moms: true, coalinga: true, sf: true },
        arrivedAt: { strobert: "2026-09-06T17:49", amarillo: "2026-09-07T19:30", holbrook: "2026-09-08T16:30", moms: "2026-09-09T12:45", coalinga: "2026-09-10T15:10", sf: SF },
        rolled: { strobert: "2026-09-06T08:30", amarillo: "2026-09-07T07:19", holbrook: "2026-09-08T07:05", moms: "2026-09-09T08:15", coalinga: "2026-09-10T07:30", sf: "2026-09-11T06:40" } },
      spend: { seededV1: false, entries: [] } };
    await page.locator("#nav-back").click();
    await page.waitForSelector("#page-trips.active");
    await toInfo();
    await page.locator("#dataPaste").fill(JSON.stringify(TAPPED));
    await page.locator("#dataImport").click();
    await page.waitForFunction(() => /merged/.test(document.getElementById("dataStatus").textContent));
    await toTrips();
    await sfCardLoc().click();
    await page.waitForSelector("#page-trip.active");
    const t6 = await page.evaluate(() => { const r = dayStats(RT.DAYS), r3 = dayStats(3);
      return { d2d: r.d2d, rolledTz: r.rolledTz, tz: r.tz, d3: r3.d2d }; });
    eq("tapped device: Day 6 is one zone, Coalinga → SF", `${t6.rolledTz} → ${t6.tz}`, "America/Los_Angeles → America/Los_Angeles");
    eq(`tapped device: Day 6 door to door from 9:11 — ${hmS(naive(TAPPED.trip.rolled.sf, SF))} from a 06:40 roll`, t6.d2d, naive(TAPPED.trip.rolled.sf, SF));
    eq("tapped device: Day 3 across the zone line keeps its two hours",
      t6.d3, naive(TAPPED.trip.rolled.holbrook, TAPPED.trip.arrivedAt.holbrook) + 120);
  }
  {   /* a stop with no tz reads in the trip's FIRST stop's zone — never the phone's. The New-trip flow
         will fill tz from the geocoder (Build 4); until then this fallback is the rule, and it is tested. */
    const fb = await page.evaluate(() => {
      const t = JSON.parse(JSON.stringify(T())), mid = t.stops[3];
      delete mid.tz;
      return { first: t.stops[0].tz, got: stopTz(mid, t), ownWhenSet: stopTz(T().stops[3], T()) };
    });
    eq("a stop without tz falls back to the first stop's zone", fb.got, fb.first);
    eq("a stop with its own tz keeps it", fb.ownWhenSet, "America/Phoenix");
  }
  ok("no console errors in the time-zone block", errors.length === 0, errors.join(" | "));
  });

  /* ---- (n) port #6 — Minutes at each charger opens on the whole trip ---- */
  section("(n) charger-day picker", async () => {
  errors.length = 0;
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector("#page-trip.active");
  const minCard = () => page.evaluate(() => {
    const c = [...document.querySelectorAll("#tripStats .card")].find(k => /Minutes at each charger/.test(k.querySelector("h2").textContent));
    const sel = c.querySelector('select[data-sel="chgDay"]');
    return { pill: c.querySelector("label.pill").childNodes[0].textContent.trim(), first: sel.options[0].textContent,
      firstVal: sel.options[0].value, value: sel.value, rows: c.querySelectorAll("[data-chg]").length,
      chgDay: T().stats.chgDay === undefined ? null : T().stats.chgDay };
  });
  let mc = await minCard();
  eq("fresh install: stats.chgDay is unset", mc.chgDay, null);
  eq('"Trip · every logged session" is the first option', mc.first, "Trip · every logged session");
  eq("…and the default", mc.value, "all");
  eq("the pill reads it", mc.pill, "Trip · every logged session");
  const allWant = await page.evaluate(() => liveCharges(T()).filter(c => !c.planned && c.kwh > 0 && c.min > 0).length);
  eq("the card shows every logged session", mc.rows, allWant);
  await page.locator('#tripStats select[data-sel="chgDay"]').selectOption("5");
  await page.waitForTimeout(200);
  mc = await minCard();
  const d5Want = await page.evaluate(() => liveCharges(T()).filter(c => !c.planned && c.min > 0 && c.date && dayForDate(parseYMD(c.date)) === 5).length);
  eq("pick Day 5 → the pill follows", mc.pill, "Day 5");
  eq("pick Day 5 → only Day 5's sessions", mc.rows, d5Want);
  ok("Day 5 is a real subset", d5Want > 0 && d5Want < allWant, `${d5Want} of ${allWant}`);
  ok("no console errors on the charger-day picker", errors.length === 0, errors.join(" | "));
  });


  /* ---- (o) whole-trip charging share — the "126% charging" bug ----
     The share divides charger minutes by door-to-door minutes, but only the days with BOTH stamps have a
     door-to-door span. Summing every day's charger minutes over one stamped day's span read 126% on the
     fixture. The fix keeps a second accumulator (charger minutes on stamped days only) for the share;
     "Time at chargers" and its avg badge still read the all-days total. Every expected value here is
     read from the app's own dayStats() rows, never typed in. */
  section("(o) whole-trip charging share", async () => {
  errors.length = 0;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForSelector("#page-trip.active");
  await page.locator("#nav-back").click();
  await page.waitForSelector("#page-trips.active");
  await toInfo();
  await page.locator("#dataPaste").fill(sfExport);
  await page.locator("#dataImport").click();
  await page.waitForFunction(() => /merged/.test(document.getElementById("dataStatus").textContent));
  await toTrips();
  await sfCardLoc().click();
  await page.waitForSelector("#page-trip.active");
  await page.waitForTimeout(2800);   /* the import toast carries no percent, but let it clear before reading the page */
  /* the app's own sums: every driven day's charger minutes vs only the stamped days' */
  const sums = await page.evaluate(() => {
    const t = tripStats(); let all = 0, stamped = 0, d2d = 0, stampedDays = 0;
    t.days.forEach(r => { all += r.chMin; if (r.d2d !== null) { stamped += r.chMin; d2d += r.d2d; stampedDays++; } });
    return { all, stamped, d2d, stampedDays, days: t.days.length, stops: realCharges().length,
      tile: { chMin: t.chMin, d2dMin: t.d2dMin, chMinD2d: t.chMinD2d } };
  });
  ok(`the fixture has the condition: ${sums.stampedDays} of ${sums.days} driven days carry both stamps`, sums.stampedDays >= 1 && sums.stampedDays < sums.days);
  ok("…and every day's charger minutes exceed the stamped span, so an unguarded share would read over 100%", sums.all > sums.d2d,
    `${sums.all} charger minutes over ${sums.d2d} door-to-door minutes`);
  ok("…while the stamped days' own minutes fit inside it", sums.stamped < sums.d2d, `${sums.stamped} of ${sums.d2d}`);
  eq("tripStats().chMin is the all-days total", sums.tile.chMin, sums.all);
  eq("tripStats().chMinD2d is the stamped-days total", sums.tile.chMinD2d, sums.stamped);
  eq("tripStats().d2dMin is the stamped span", sums.tile.d2dMin, sums.d2d);
  const wantShare = Math.round(sums.stamped / sums.d2d * 100);
  const tiles = () => page.evaluate(() => {
    const tile = n => [...document.querySelectorAll("#tripStats .kpis .kpi")].find(k => k.querySelector(".t").textContent === n);
    const mini = n => [...document.querySelectorAll("#tripStats .mini > div")].find(k => k.querySelector(".t").textContent === n);
    const nOf = k => { const n = k.querySelector(".n"); const b = n.querySelector(".d"); return { v: n.childNodes[0].textContent.trim(), badge: b ? b.textContent.trim() : "" }; };
    const sh = mini("Charging share of the trip") || mini("Charging share of day");
    return { road: nOf(tile("Time on the road")), chargers: nOf(tile("Time at chargers")),
      share: { label: sh.querySelector(".t").textContent, v: nOf(sh).v, badge: nOf(sh).badge },
      body: document.body.innerText };
  });
  const pct = s => { const m = /^(\d+)% charging$/.exec(s); return m ? +m[1] : null; };
  for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    await page.waitForTimeout(300);
    const r = await tiles();
    eq(`${w}: "Time on the road" badge is the stamped-days share`, r.road.badge, `${wantShare}% charging`);
    ok(`${w}: …and it is at most 100%`, pct(r.road.badge) !== null && pct(r.road.badge) <= 100, r.road.badge);
    eq(`${w}: "Charging share of the trip" agrees`, r.share.label + " " + r.share.v, `Charging share of the trip ${wantShare}%`);
    ok(`${w}: …its sub-line pairs the share's own numerator with its span`, r.share.badge === (await page.evaluate(([a, b]) => hm(a) + " / " + hm(b), [sums.stamped, sums.d2d])), r.share.badge);
    /* the all-days tile is untouched by the fix: value and badge read the all-days total, not the share's */
    eq(`${w}: "Time at chargers" still reads every day's minutes`, r.chargers.v, await page.evaluate(m => hm(m), sums.all));
    eq(`${w}: …and its avg badge divides the same total by the sessions`, r.chargers.badge, `avg ${Math.round(sums.all / sums.stops)}m`);
    ok(`${w}: the all-days total is not the stamped one (so the tile and the share really read different sums)`, sums.all !== sums.stamped);
    await shot(page, `w${w}-5-share.png`);
    /* "126%" nowhere on any tab */
    for (const tab of ["trip", "pack", "spend"]) {
      await page.locator(`#nav-${tab}`).click();
      await page.waitForSelector(`#page-${tab}.active`);
      await page.waitForTimeout(150);
      const txt = await page.evaluate(() => document.body.innerText);
      ok(`${w} ${tab}: no "126%" anywhere`, !txt.includes("126%"));
      const over = (txt.match(/(\d+)% charging/g) || []).map(m => +m).filter(v => v > 100);
      eq(`${w} ${tab}: no "% charging" over 100`, over.join(","), "");
    }
    await page.locator("#nav-back").click();
    await page.waitForSelector("#page-trips.active");
    ok(`${w} Trips: no "126%" anywhere`, !(await page.evaluate(() => document.body.innerText)).includes("126%"));
    await toTrips();
    await sfCardLoc().click();
    await page.waitForSelector("#page-trip.active");
    await page.waitForTimeout(200);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  /* a day without both stamps shows no share (Oct 8 board). Built in page: stamp a second day so the
     trip keeps a stamped day, lift the first day's roll, read both scopes, put everything back. */
  const liftDay = await page.evaluate(() => {
    const t = T(), first = stopForDay(1), second = stopForDay(2);
    const keptRoll2 = t.log.rolled[second.id], keptRoll1 = t.log.rolled[first.id];
    t.log.rolled[second.id] = t.log.arrivedAt[second.id].slice(0, 11) + "07:19";   /* sf-move's tapped roll for Day 2 */
    delete t.log.rolled[first.id];
    save(state); renderStats();
    return { first: first.id, second: second.id, keptRoll1, keptRoll2,
      d1: dayStats(1).d2d, d2: dayStats(2).d2d, share: scopeStats().share };
  });
  ok("Day 1's roll lifted → Day 1 has no door-to-door", liftDay.d1 === null, JSON.stringify(liftDay));
  ok("Day 2 stamped → Day 2 has one", liftDay.d2 > 0, JSON.stringify(liftDay));
  await page.locator('#tripStats select[data-sel="scope"]').selectOption("1");
  await page.waitForTimeout(200);
  let lt = await tiles();
  eq("scoped to the lifted day: no share on the tile", lt.road.badge, "");
  eq("…and the day's charging share reads a dash", lt.share.label + " " + lt.share.v, "Charging share of day —");
  await page.locator('#tripStats select[data-sel="scope"]').selectOption("trip");
  await page.waitForTimeout(200);
  lt = await tiles();
  const liftWant = await page.evaluate(() => { let c = 0, d = 0; tripStats().days.forEach(r => { if (r.d2d !== null) { c += r.chMin; d += r.d2d; } }); return Math.round(c / d * 100); });
  eq("whole trip: the share still renders, from the stamped day that is left", lt.road.badge, `${liftWant}% charging`);
  ok("…at most 100%", pct(lt.road.badge) <= 100, lt.road.badge);
  await page.evaluate(l => {
    const t = T();
    if (l.keptRoll1) t.log.rolled[l.first] = l.keptRoll1; else delete t.log.rolled[l.first];
    if (l.keptRoll2) t.log.rolled[l.second] = l.keptRoll2; else delete t.log.rolled[l.second];
    T().stats = {}; save(state); renderStats();
  }, liftDay);
  const back = await tiles();
  eq("everything put back: the share reads as before", back.road.badge, `${wantShare}% charging`);
  ok("no console errors on the charging share", errors.length === 0, errors.join(" | "));
  });

  /* ---- (q) port #18 (sf-move 4c24b14): a finished trip projects what it spent ---- */
  section("(q) finished-trip projection", async () => {
  errors.length = 0;
  await page.locator("#nav-spend").click();
  await page.waitForSelector("#page-spend.active");
  await page.waitForTimeout(200);
  const finT = await page.evaluate(() => {
    const s = spendTotals(), last = RT.stops[RT.stops.length - 1];
    return { done: s.done, lastArrived: !!T().log.arrived[last.id], proj: s.proj, soFar: s.soFar, chEst: s.chEst, foodEst: s.foodEst, tail: s.tail,
      planned: s.plHotelPet + s.plOther, heroSoFar: document.getElementById("spSoFar").textContent, heroProj: document.getElementById("spProj").textContent,
      cardProj: document.getElementById("spProj2").textContent, est: document.getElementById("spEst").innerText, money: money(s.soFar) };
  });
  ok("the fixture's last stop is arrived", finT.lastArrived);
  eq("spendTotals().done", finT.done, true);
  eq("spendTotals().proj === spendTotals().soFar", finT.proj, finT.soFar);
  eq("no charging estimate on a finished trip", finT.chEst, 0);
  eq("no food estimate on a finished trip", finT.foodEst, 0);
  eq("no misc tail on a finished trip", finT.tail, 0);
  eq("the Spend hero shows the same dollars twice", finT.heroSoFar + " · " + finT.heroProj, finT.money + " · " + finT.money);
  eq("the Projection card shows them a third time", finT.cardProj, finT.money);
  eq("the Projection card carries sf-move's finished-trip copy", finT.est,
    "The trip is done, so projected is what was spent: nothing is left to estimate and no tail is held back.");
  /* a done trip with a live fix mid-route still projects what it spent — remaining miles are not an estimate */
  const live = await page.evaluate(() => {
    const m = RT.stops[Math.floor(RT.stops.length / 2)];
    tripPos = { lat: +m.lat, lng: +m.lng };
    const s = spendTotals(), out = { miles: s.miles, total: RT.TOTAL, done: s.done, chEst: s.chEst, proj: s.proj, soFar: s.soFar };
    tripPos = null;
    return out;
  });
  ok("with a live fix mid-route the logged miles drop below the total", live.miles < live.total, `${live.miles} of ${live.total}`);
  ok("…but the trip is still done, so nothing is estimated and projected is spent", live.done && live.chEst === 0 && live.proj === live.soFar, JSON.stringify(live));
  /* under way, built in page and restored after: the last stop not arrived, miles below the total, the
     clock inside the trip so days remain. Date is stubbed for the one call and put back. */
  const under = await page.evaluate(() => {
    const t = T(), last = RT.stops[RT.stops.length - 1], keptFlag = t.log.arrived[last.id];
    delete t.log.arrived[last.id];
    const RealDate = Date, FIXED = addDays(departDate(), 2).getTime() + 12 * 3600000;
    window.Date = class extends RealDate { constructor(...a) { if (a.length) super(...a); else super(FIXED); } static now() { return FIXED; } };
    let out;
    try {
      const s = spendTotals();
      renderSpendTop();
      out = { today: todayDay(), days: RT.DAYS, miles: s.miles, total: RT.TOTAL, done: s.done, proj: s.proj, soFar: s.soFar, chEst: s.chEst, foodEst: s.foodEst, tail: s.tail,
        planned: s.plHotelPet + s.plOther, est: document.getElementById("spEst").innerText, heroProj: document.getElementById("spProj").textContent, heroSoFar: document.getElementById("spSoFar").textContent };
    } finally {
      window.Date = RealDate;
      if (keptFlag) t.log.arrived[last.id] = keptFlag;
      renderSpendTop();
    }
    out.restoredDone = spendTotals().done; out.restoredEst = document.getElementById("spEst").innerText;
    return out;
  });
  ok("under way: the clock sits inside the trip", under.today < under.days, `${under.today} of ${under.days}`);
  ok("under way: logged miles below the total", under.miles < under.total, `${under.miles} of ${under.total}`);
  eq("under way: not done", under.done, false);
  ok("under way: projected exceeds spent", under.proj > under.soFar, `${under.proj} vs ${under.soFar}`);
  eq("the closed-out fixture has no planned rows", under.planned, 0);
  ok("under way: proj − soFar is exactly the three estimates", Math.abs((under.proj - under.soFar) - (under.chEst + under.foodEst + under.tail)) < 1e-6,
    `${under.proj - under.soFar} vs ${under.chEst + under.foodEst + under.tail}`);
  ok("under way: charging estimate > 0", under.chEst > 0, String(under.chEst));
  ok("under way: food estimate > 0", under.foodEst > 0, String(under.foodEst));
  ok("under way: misc tail > 0", under.tail > 0, String(under.tail));
  ok("under way: the hero shows two different figures", under.heroProj !== under.heroSoFar, `${under.heroSoFar} · ${under.heroProj}`);
  ok("under way: the Projection card explains the estimate", /^Built from what’s known/.test(under.est), under.est.slice(0, 40));
  ok("restored: done again, with the finished-trip copy", under.restoredDone === true && /^The trip is done/.test(under.restoredEst), under.restoredEst.slice(0, 40));
  await page.evaluate(() => document.querySelector("#spProj2").scrollIntoView({ block: "center" }));
  await page.waitForTimeout(200);
  await shot(page, "w390-6-projection.png");
  ok("no console errors on the projection", errors.length === 0, errors.join(" | "));
  });

  /* ---- (t) rest days and round trips (Build v8) ----
     Four engine rules, each with its own assertions: (1) a day that reaches no stop belongs to the stop
     being slept at; (2) that day drives nothing; (3) inside a multi-night stay the calendar names the
     day; (4) a stop that revisits an earlier one auto-arrives only in its turn. */
  section("(t) rest days and round trips", async () => {
  errors.length = 0;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(({ rest, fx }) => {
    localStorage.clear();
    localStorage.setItem("mileMarker_v1", JSON.stringify({ trips: { "t-rest": rest, "t-fixture": fx }, meta: { touched: {}, stamped: true, sfSeededV1: true, carmelSeededV1: true } }));
    localStorage.setItem("mileMarkerActive", "t-rest");
  }, { rest: REST, fx: FIXTURE });
  await page.reload();
  await page.waitForSelector("#page-trip.active");

  /* rules 1 and 2: nothing stamped, clock on day 1 */
  const rdy = await onDay(1, () => {
    renderAll();
    const opts = n => [...document.querySelectorAll('#tripStats select[data-sel="' + n + '"] option')].map(o => o.textContent);
    return { off: RT.OFF.join(","), days: RT.DAYS, total: RT.TOTAL,
      closing: [1, 2, 3].map(d => stopClosingDay(T(), d).id).join(","),
      forDay: [1, 2, 3].map(d => stopForDay(d).id).join(","),
      rest: [0, 1, 2, 3, 4].map(d => isRestDay(d)).join(","),
      mi: [1, 2, 3].map(d => dayProg(d).mi), so: [1, 2, 3].map(d => dayProg(d).so),
      scope: opts("scope"), chg: opts("chgDay"),
      spend2: document.querySelector('#spendDays .spday[data-day="2"] .dayh small').textContent,
      mpd: [...document.querySelectorAll("#tripStats .hb .row")].map(r => r.querySelector("small").textContent + " = " + r.querySelector(".v").textContent) };
  });
  eq("OFF is 0,0,2 over 3 days, and only Day 2 is a rest day", rdy.off + " / " + rdy.days + " / " + rdy.rest, "0,0,2 / 3 / false,false,true,false,false");
  eq("stopClosingDay: Day 2 closes at the stay", rdy.closing, "r-stay,r-stay,r-back");
  eq("stopForDay: Day 2 is the stay", rdy.forDay, "r-stay,r-stay,r-back");
  ok("the Spend day card labels Day 2 with the stay", / · Stay$/.test(rdy.spend2), rdy.spend2);
  eq("the scope picker labels Day 2 with the stay", rdy.scope[2], "Day 2 · Stay");
  eq("the charger-day picker labels Day 2 with the stay", rdy.chg[2], "Day 2 · Stay");
  eq("planned miles per day are 120, 0, 120", rdy.mi.join(","), "120,0,120");
  eq("…and sum to the trip total", rdy.mi.reduce((a, b) => a + b, 0), rdy.total);
  eq("Miles per day shows the rest day at 0 under the stay", rdy.mpd.join(" | "), "Day 1 · Stay = 120 | Day 2 · Stay = 0 | Day 3 · Back = 120");

  /* rule 3: the stay is arrived (stamped on day 1) */
  await page.evaluate(() => { const t = T(); t.log.arrived["r-stay"] = true; t.log.arrivedAt["r-stay"] = "2026-11-28T15:10"; t.log.rolled["r-stay"] = "2026-11-28T12:30"; });
  const rd1 = await onDay(1, () => { tripPos = null; const ts = tripStats();
    return { now: currentDay(), elapsed: ts.elapsed, days: ts.days.map(r => r.d).join(","), rd2: dayStats(2) === null, d1miles: dayStats(1).miles,
      done2: dayProg(2).done, so: [1, 2, 3].map(d => dayProg(d).so).join(",") }; });
  eq("stay arrived, clock on day 1: Now is Day 1", rd1.now, 1);
  eq("…Stats counts one elapsed day, not the rest day ahead", rd1.elapsed + " (" + rd1.days + ")", "1 (1)");
  ok("…Day 2 has no day stats and is not behind you yet", rd1.rd2 && rd1.done2 === false, JSON.stringify(rd1));
  eq("…the 120 miles driven sit on Day 1 only", rd1.so + " / " + rd1.d1miles, "120,0,0 / 120");
  const rd2 = await onDay(2, () => {
    tripPos = null; const a = currentDay();
    renderSpend();
    const badge = document.querySelector("#spendDays .spday .now"), nowCard = badge ? badge.closest(".spday").getAttribute("data-day") : "none";
    tripPos = { lat: 36.54, lng: -121.91 }; const b = currentDay(); tripPos = null;
    return { a, b, nowCard, done2: dayProg(2).done, tripStat: (renderAll(), document.getElementById("tripStat").textContent) };
  });
  eq("stay arrived, clock on day 2: Now is Day 2", rd2.a, 2);
  eq("…the Spend Now badge sits on the Day 2 card", rd2.nowCard, "2");
  eq("…and it is still Day 2 with a live fix at the stay", rd2.b, 2);
  ok("…the rest day counts as reached", rd2.done2 === true, JSON.stringify(rd2));
  const rd3 = await onDay(3, () => { tripPos = null; return currentDay(); });
  eq("clock on day 3, Track off: Now is Day 3", rd3, 3);
  /* a charge dated on the rest day counts, with no stint and no stamps */
  const restChg = await onDay(1, () => {
    const t = T();
    t.charges.push({ id: "c-rest", name: "Stay charger", addr: "Stay Town", lat: 36.6, lng: -121.9, date: "2026-11-29", time: "10:00", kwh: 20, rate: 0.4, cost: 8, min: 15 });
    const r = dayStats(2), ts = tripStats();
    const out = { has: !!r, n: r ? r.ch.length : 0, kwh: r ? r.kwh : null, longest: r ? r.longest : "none", miles: r ? r.miles : null,
      d2d: r ? r.d2d : "none", rolled: r ? r.rolled : "none", arrived: r ? r.arrived : "none", tripKwh: ts.kwh, days: ts.days.map(x => x.d).join(","),
      milesD2d: ts.d2dMph };
    t.charges.pop();
    return out;
  });
  ok("a charge dated on the rest day counts toward that day and the trip", restChg.has && restChg.n === 1 && restChg.kwh === 20 && restChg.tripKwh === 20 && restChg.days === "1,2", JSON.stringify(restChg));
  ok("…with no longest stint, no miles, no stamps and no door-to-door", restChg.longest === null && restChg.miles === 0 && restChg.d2d === null && restChg.rolled === null && restChg.arrived === null, JSON.stringify(restChg));

  /* rule 4: a fix at the start must not finish a round trip */
  const rtp = await page.evaluate(() => {
    const t = T(); t.log.arrived = {}; t.log.arrivedAt = {}; t.log.rolled = {}; t.status = "planning";
    onFix({ coords: { latitude: 37.77, longitude: -122.42 } });
    const a = { home: !!t.log.arrived["r-home"], back: !!t.log.arrived["r-back"], status: tripStatus(t) };
    t.log.arrived["r-stay"] = true;
    onFix({ coords: { latitude: 37.77, longitude: -122.42 } });
    const b = { back: !!t.log.arrived["r-back"], status: tripStatus(t) };
    tripPos = null; updateTripMap();
    return { a, b };
  });
  ok("a fix at the start arrives the start, as before", rtp.a.home, JSON.stringify(rtp.a));
  ok("…but not the final stop that shares its coordinates", rtp.a.back === false, JSON.stringify(rtp.a));
  ok("…so the trip is not Done before it has left", rtp.a.status !== "done", rtp.a.status);
  ok("once the stay is arrived, a fix at the start arrives the final stop and the trip is Done", rtp.b.back === true && rtp.b.status === "done", JSON.stringify(rtp.b));
  /* a one-way trip is untouched: a later stop still auto-arrives past an un-arrived middle stop */
  const oneWay = await page.evaluate(() => {
    openTrip("t-fixture");
    const t = T(); t.log.arrived = {}; t.log.arrivedAt = {}; buildRoute();
    onFix({ coords: { latitude: 39.0997, longitude: -94.5786 } });
    const out = { stl: !!t.log.arrived["s-stl"], kc: !!t.log.arrived["s-kc"] };
    tripPos = null; updateTripMap();
    return out;
  });
  ok("one-way trip: a fix at a later stop auto-arrives it past an un-arrived middle stop", oneWay.stl === false && oneWay.kc === true, JSON.stringify(oneWay));
  /* shots: the rest day at both widths, clock on day 2 with the stay arrived */
  for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    await page.evaluate(() => { openTrip("t-rest"); const t = T(); t.log.arrived = { "r-home": true, "r-stay": true }; t.log.arrivedAt = { "r-stay": "2026-11-28T15:10" }; t.log.rolled = { "r-stay": "2026-11-28T12:30" }; t.status = "live"; });
    await onDay(2, () => { renderAll(); document.querySelector("#tripStats .hb").closest(".card").scrollIntoView({ block: "start" }); });
    await page.waitForTimeout(350);
    await shot(page, `w${w}-7-restday-miles.png`);
    await noTilde(`${w} rest-day Trip`);
    await onDay(2, () => { document.getElementById("nav-spend").click(); document.querySelector('#spendDays .spday[data-day="2"]').scrollIntoView({ block: "start" }); });
    await page.waitForTimeout(350);
    await shot(page, `w${w}-7-restday-spend.png`);
    await noTilde(`${w} rest-day Spend`);
    await page.evaluate(() => document.getElementById("nav-trip").click());
  }
  await page.setViewportSize({ width: 390, height: 844 });
  ok("no console errors on rest days and round trips", errors.length === 0, errors.join(" | "));
  });

  /* ---- (u) the Carmel seed (Build v9): create on a fresh install, adopt the phone-made trip, once ---- */
  section("(u) Carmel seed", async () => {
  errors.length = 0;
  const phoneTrip = (over) => ({ id: "tphone1", name: " Carmel ", status: "planning", departDate: "2026-11-28", endDate: "",
    vehicle: { id: "v-my", type: "ev", name: "Model Y", kwhPerMi: 0.27, epaWhMi: 270 }, types: [], stops: [], waypts: [], charges: [], expenses: [],
    spend: { entries: [{ id: "e-hand", amount: 12.5, cat: "food", note: "Coffee", day: 1, stopId: null, ts: 1, planned: false, billsLater: false }], dismissed: {} },
    pack: { items: [], packed: {}, beforeLeave: [], collapsed: {}, blSeeded: true }, log: { arrived: {}, arrivedAt: {}, rolled: {} }, ui: {}, stats: {}, ...(over || {}) });
  const hotelRows = st => Object.values(st.trips).map(t => t.spend.entries.filter(e => e.cat === "hotel").length).reduce((a, b) => a + b, 0);

  /* a true fresh install */
  await bootWith(null, null);
  let cSt = await lsState();
  eq("fresh install: sf-2026 and carmel-2026 both exist and sf is the active trip",
    Object.keys(cSt.trips).sort().join(",") + " " + (await page.evaluate(() => localStorage.getItem("mileMarkerActive"))), "carmel-2026,sf-2026 sf-2026");
  eq("…with the seed recorded in meta", cSt.meta.carmelSeededV1, true);
  /* the seeded trip, opened */
  await page.evaluate(() => openTrip("carmel-2026"));
  await page.waitForTimeout(300);
  const cSeed = await page.evaluate(() => {
    const seed = IMPORT_CARMEL(), sfHome = IMPORT_SF().stops.slice(-1)[0];
    return { legs: RT.stops.length - 1, total: RT.TOTAL, sum: seed.stops.reduce((a, x) => a + (+x.mi || 0), 0), days: RT.DAYS,
      ids: T().stops.map(x => x.id).join(","), src: T().stops.slice(1).map(x => x.miSrc + ":" + x.mi).join(","), marker: T().seed,
      cards: document.querySelectorAll("#page-trip .tripstop").length, badges: [...document.querySelectorAll("#page-trip .tripstop .sptag")].map(b => b.textContent).join(","),
      day2: stopForDay(2).id, rest2: isRestDay(2), tz: T().stops.map(x => x.tz).join(","),
      homes: seed.stops.filter(x => /^home/.test(x.id)).map(x => [x.name, !!x.mapsUrl, !!x.detail, !!x.hotel].join("/")).join(" "),
      samePoint: seed.stops.filter(x => /^home/.test(x.id)).every(x => x.lat === sfHome.lat && x.lng === sfHome.lng), json: JSON.stringify(seed) };
  });
  eq("seeded trip: two legs, three days, total = the sum of its legs", cSeed.legs + " / " + cSeed.days + " / " + cSeed.total, "2 / 3 / " + cSeed.sum);
  eq("…stops home → carmel → home-return, all Pacific time", cSeed.ids + " " + cSeed.tz, "home,carmel,home-return America/Los_Angeles,America/Los_Angeles,America/Los_Angeles");
  eq("…both legs are 123 road miles with the road badge (v11)", cSeed.src + " " + cSeed.badges, "osrm:123,osrm:123 road,road");
  eq("…three stop cards, and Day 2 is a rest day at Carmel", cSeed.cards + " " + cSeed.day2 + " " + cSeed.rest2, "3 carmel true");
  eq("…both home stops are city-level only: no maps link, detail or hotel", cSeed.homes, "San Francisco, CA/false/false/false San Francisco, CA/false/false/false");
  /* v22, board ruling Dec 11 2026: the old "never reuse IMPORT_SF's coordinates" check is retired, because the SF
     trip's home stop now sits on this same city-level point */
  ok("…and the SF trip's home stop sits on the same city-level point (v22)", cSeed.samePoint === true);
  ok("no tilde, no long number and no confirmation wording in any IMPORT_CARMEL string", cSeed.json.indexOf("~") < 0 && !/\d{7,}/.test(cSeed.json) && !/confirm|itinerary/i.test(cSeed.json), cSeed.json.slice(0, 80));
  const hotelRow = async () => {
    await page.evaluate(() => { openTrip("carmel-2026"); document.getElementById("nav-spend").click(); });
    await page.waitForTimeout(250);
    return page.evaluate(() => { const rows = T().spend.entries.filter(e => e.id === "exp-carmel-hotel"), r = rows[0] || {};
      return { n: rows.length, hotels: T().spend.entries.filter(e => e.cat === "hotel").length, amount: r.amount, day: r.day, stop: r.stopId, planned: r.planned,
        dom: document.querySelectorAll('#spendDays .sprow[data-id="exp-carmel-hotel"]').length,
        text: (document.querySelector('#spendDays .sprow[data-id="exp-carmel-hotel"]') || { innerText: "" }).innerText.replace(/\s+/g, " ") }; });
  };
  let cHotel = await hotelRow();
  eq("one actual hotel row: $768.52 on Day 1 at Carmel", [cHotel.n, cHotel.hotels, cHotel.amount, cHotel.day, cHotel.stop, cHotel.planned, cHotel.dom].join(" "), "1 1 768.52 1 carmel false 1");
  ok("…rendered with the inn and Orbitz in its note", /Carmel River Inn & Cottages · booked Orbitz/.test(cHotel.text) && /768\.52/.test(cHotel.text), cHotel.text);
  await page.reload(); await page.waitForSelector("#page-trip.active, #page-trips.active");
  await page.reload(); await page.waitForSelector("#page-trip.active, #page-trips.active");
  cHotel = await hotelRow();
  cSt = await lsState();
  eq("after two reloads: still one hotel row and still two trips", [cHotel.n, cHotel.hotels, cHotel.dom, Object.keys(cSt.trips).length].join(" "), "1 1 1 2");
  for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    await page.evaluate(() => { openTrip("carmel-2026"); document.getElementById("scroll").scrollTop = 0; });
    await onDay(1, () => { renderAll(); });
    await page.waitForTimeout(600);
    await shot(page, `w${w}-8-carmel-trip.png`);
    await noTilde(`${w} Carmel Trip`);
    await page.evaluate(() => document.querySelector("#page-trip .tripstop").scrollIntoView({ block: "start" }));
    await page.waitForTimeout(250);
    await shot(page, `w${w}-8-carmel-stops.png`);
    await onDay(1, () => { document.getElementById("nav-spend").click(); document.getElementById("scroll").scrollTop = 0; });
    await page.waitForTimeout(350);
    await shot(page, `w${w}-8-carmel-spend.png`);
    await noTilde(`${w} Carmel Spend`);
    await onDay(1, () => { document.querySelector('#spendDays .spday[data-day="1"]').scrollIntoView({ block: "start" }); });
    await page.waitForTimeout(250);
    await shot(page, `w${w}-8-carmel-spend-day1.png`);
    await page.locator("#nav-back").click();
    await page.waitForSelector("#page-trips.active");
    await page.waitForTimeout(300);
    await shot(page, `w${w}-8-carmel-trips.png`);
    await noTilde(`${w} Trips with Carmel`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const carmelCard = (await page.locator(".trcard").filter({ hasText: "Carmel" }).innerText()).replace(/\n/g, " · ");
  ok("Trips card: Carmel · Nov 28 – Nov 30, 2026 · 246 mi · 3 days", /Nov 28 – Nov 30, 2026/.test(carmelCard) && /246 mi · 3 days/.test(carmelCard), carmelCard);

  /* a Carmel trip that leaves the state stays gone */
  await page.evaluate(() => { const st = JSON.parse(localStorage.getItem("mileMarker_v1")); delete st.trips["carmel-2026"]; localStorage.setItem("mileMarker_v1", JSON.stringify(st)); localStorage.setItem("mileMarkerActive", "sf-2026"); });
  await page.reload(); await page.waitForSelector("#page-trip.active");
  await page.reload(); await page.waitForSelector("#page-trip.active");
  cSt = await lsState();
  eq("a Carmel trip removed from state stays gone after two reloads", Object.keys(cSt.trips).join(","), "sf-2026");

  /* adoption: the phone-made trip, name typed with spaces, one spend row, it is the active trip */
  await bootWith({ trips: { tphone1: phoneTrip() }, meta: { touched: {}, stamped: true, sfSeededV1: true } }, "tphone1");
  const firstLoadCards = await page.locator("#page-trip .tripstop").count();
  cSt = await lsState();
  let cAd = cSt.trips.tphone1;
  eq("adoption: the phone trip is filled and no trip is added", Object.keys(cSt.trips).join(",") + " " + cAd.stops.map(x => x.id).join(","), "tphone1 home,carmel,home-return");
  eq("…it keeps its id, name and vehicle", [cAd.id, JSON.stringify(cAd.name), cAd.vehicle.id].join(" "), 'tphone1 " Carmel " v-my');
  eq("…takes the booking dates and the seed marker", [cAd.departDate, cAd.endDate, cAd.seed].join(" "), "2026-11-28 2026-11-30 carmel-2026");
  ok("…keeps its own spend row", cAd.spend.entries.some(e => e.id === "e-hand" && e.amount === 12.5), JSON.stringify(cAd.spend.entries.map(e => e.id)));
  eq("…and the adopted trip is the active one: three stop cards on first load", firstLoadCards, 3);
  await page.evaluate(() => document.getElementById("nav-spend").click());
  await page.waitForTimeout(250);
  eq("…with the seeded hotel receipt beside its own row", (await page.evaluate(() => T().spend.entries.filter(e => e.id === "exp-carmel-hotel" || !/^(exp-carmel-|chg-)/.test(e.id)).map(e => e.id).sort().join(","))), "e-hand,exp-carmel-hotel");
  await page.reload(); await page.waitForSelector("#page-trip.active");
  cSt = await lsState();
  eq("a second load adds no trip and no second hotel row", Object.keys(cSt.trips).join(",") + " " + hotelRows(cSt), "tphone1 1");
  /* the marker alone (flag lost, as a merge could leave it) is enough to stop a second Carmel */
  await page.evaluate(() => { const st = JSON.parse(localStorage.getItem("mileMarker_v1")); delete st.meta.carmelSeededV1; localStorage.setItem("mileMarker_v1", JSON.stringify(st)); });
  await page.reload(); await page.waitForSelector("#page-trip.active");
  cSt = await lsState();
  eq("with the flag gone, the seed marker alone stops a second Carmel", Object.keys(cSt.trips).join(",") + " " + cSt.meta.carmelSeededV1, "tphone1 true");

  /* adoption when the hotel was already typed in by hand: exactly one hotel row */
  await bootWith({ trips: { tphone1: phoneTrip({ spend: { entries: [{ id: "e-hotel", amount: 768.52, cat: "hotel", note: "Carmel inn", day: 1, stopId: null, ts: 1, planned: false, billsLater: false }], dismissed: {} } }) },
    meta: { touched: {}, stamped: true, sfSeededV1: true } }, "tphone1");
  await page.evaluate(() => document.getElementById("nav-spend").click());
  await page.waitForTimeout(250);
  await page.reload(); await page.waitForSelector("#page-trip.active");
  await page.evaluate(() => document.getElementById("nav-spend").click());
  await page.waitForTimeout(250);
  cSt = await lsState();
  eq("adoption with a hand-typed hotel row leaves exactly one hotel row, the hand-typed one",
    hotelRows(cSt) + " " + cSt.trips.tphone1.spend.entries.filter(e => e.cat === "hotel" || !/^(exp-carmel-|chg-)/.test(e.id)).map(e => e.id).join(",") + " " + cSt.trips.tphone1.spend.dismissed["exp-carmel-hotel"], "1 e-hotel true");

  /* never adopted: a "carmel" that has stops, and a "Carmel" that carries a stamp */
  const withStops = phoneTrip({ id: "tstops", name: "carmel", stops: FIXTURE.stops });
  await bootWith({ trips: { tstops: withStops, tstamp: phoneTrip({ id: "tstamp", name: "Carmel", log: { arrived: {}, arrivedAt: {}, rolled: { x: "2026-11-28T09:00" } } }) },
    meta: { touched: {}, stamped: true, sfSeededV1: true } }, null);
  cSt = await lsState();
  eq('a trip named "carmel" that has stops is untouched', JSON.stringify([cSt.trips.tstops.stops, cSt.trips.tstops.seed, cSt.trips.tstops.departDate, cSt.trips.tstops.endDate, cSt.trips.tstops.expenses]),
    JSON.stringify([FIXTURE.stops, undefined, "2026-11-28", "", []]));
  eq("a stamped Carmel trip is not adopted either", cSt.trips.tstamp.stops.length + " " + cSt.trips.tstamp.seed, "0 undefined");
  eq("…so carmel-2026 is created beside them, and nothing becomes active", Object.keys(cSt.trips).sort().join(",") + " " + (await page.evaluate(() => localStorage.getItem("mileMarkerActive"))), "carmel-2026,tstamp,tstops null");
  ok("no console errors on the Carmel seed", errors.length === 0, errors.join(" | "));
  });

  /* ---- (v) the first leg rolls from the start card; every later leg sits on the card of the stop it REACHES (v21) ----
     Board ruling, Dec 11 2026: v10 ("Rolling on the stop you leave") is reversed for every leg after the first,
     so each stamp sits on the card for the day it happened. The v10 placement assertions were retired with
     that ruling; the first-leg and storage assertions stay. Display only: log.rolled is still keyed by the
     stop the leg REACHES, so nothing stored moves. Placement is read from the DOM by stop id, the expected
     wording is built from the open trip's own stops and stamps, and every tap goes through tapIn(), which
     reports a missing control as a FAIL instead of timing out. */
  section("(v) Rolling starts the trip, Left sits on the stop reached", async () => {
  errors.length = 0;
  await bootWith(null, null);
  await page.evaluate(() => { openTrip("carmel-2026"); const t = T(); t.log = { arrived: {}, arrivedAt: {}, rolled: { carmel: "2026-11-28T12:57" } }; save(state); refreshStatus(); renderTripStops(); });
  const rolledLog = () => page.evaluate(() => JSON.stringify(T().log.rolled, Object.keys(T().log.rolled).sort()));
  const checkLegs = async label => {
    const p = await legPlacement();
    ok(`${label}: there is a leg after the first to check`, p.legs.length > 0, "the open trip has fewer than three stops, so nothing was examined");
    ok(`${label}: every later leg draws on the card of the stop it reaches, worded for the stop it left, and that card draws no other leg`,
      p.legs.length > 0 && p.legs.every(l => l.got === l.want), JSON.stringify(p.legs.filter(l => l.got !== l.want)));
    ok(`${label}: each leg that draws sits above that card's Arrived row`, p.legs.length > 0 && p.legs.every(l => l.want === "" || l.above), JSON.stringify(p.legs.filter(l => l.want !== "" && !l.above).map(l => l.leg)));
    if (p.finished) ok(`${label}: finished, so a leg with no stored time draws no stamp and no button on the card it reaches`, p.legs.filter(l => !l.stamped).every(l => l.want === "" && l.got === ""), JSON.stringify(p.legs.filter(l => !l.stamped)));
    ok(`${label}: the card of the first stop reached draws no leg (its leg rolls from the start card)`, p.first === "", p.first);
    if (p.finished) ok(`${label}: finished, so the start card reads Rolled <time> when the first leg has one and nothing when it has none: no Rolling, no Leave, no Left, no Arrived`,
      p.start === p.startWant && p.startArrived === 0, JSON.stringify([p.start, p.startWant]) + " / Arrived parts: " + p.startArrived);
    else ok(`${label}: the start card carries Rolling or Rolled only: no Leave, no Left, no Arrived`, /^(Rolling|Rolled \d+:\d\d [AP]M)$/.test(p.start) && p.startArrived === 0, p.start + " / Arrived parts: " + p.startArrived);
    return p;
  };
  sc = await stopCards();
  eq("start card (of home, carmel, home-return): the first leg's stamp reads Rolled 12:57 PM here, with Wheels up and no Arrived row",
    [sc.map(c => c.stop).join(","), sc[0].stamps, sc[0].wheels, sc[0].arrivedRow].join(" / "), "home,carmel,home-return / Rolled 12:57 PM / 1 / 0");
  eq("Carmel card: its Arrived row, and nothing about the drive home", sc[1].order, "arrived-row");
  eq("last card: the Leave Carmel button, above its Arrived row", sc[2].order, "Leave Carmel > arrived-row");
  eq("the stamp still feeds Day 1's stats from its old key", await page.evaluate(() => { const r = dayStats(1); return (r && r.rolled ? fmtTime(r.rolled) : "none") + " " + Object.keys(T().log.rolled).join(","); }), "12:57 PM carmel");
  /* a trip in progress: arrived at Carmel, the drive home not started. The button for that leg is on the NEXT card. */
  ok("the Carmel card's Arrived row is there to tap", await tapIn("carmel", ".check"));
  sc = await stopCards();
  eq("Carmel arrived: the Arrived row, then the Arrived time, and still no leg on the Carmel card", sc[1].order, "arrived-row > Arrived <time>");
  eq("…stored under the stop reached", await page.evaluate(() => Object.keys(T().log.arrivedAt).join(",") + " " + !!T().log.arrived.carmel), "carmel true");
  await checkLegs("Carmel in progress (arrived, drive home not started)");
  for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    await page.evaluate(() => document.querySelector("#page-trip .tripstop").scrollIntoView({ block: "start" }));
    await page.waitForTimeout(300);
    await shot(page, `w${w}-16-left-carmel-in-progress.png`);
    await noTilde(`${w} Carmel stops, drive home not started`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  /* tapping Leave Carmel on the last card stamps the leg home under the stop it reaches: the key v20 wrote */
  const beforeTap = await storedTrip();
  ok("the Leave Carmel button is there to tap, on the last card", await tapIn("home-return", ".rollrow button.btn", "Leave Carmel"));
  sc = await stopCards();
  const afterTapTrip = await storedTrip();
  eq("Leave Carmel tapped writes log.rolled[home-return] and no other stamp", Object.keys(afterTapTrip.log.rolled).sort().join(",") + " " + afterTapTrip.log.rolled.carmel, "carmel,home-return 2026-11-28T12:57");
  delete afterTapTrip.log.rolled["home-return"];
  eq("…and nothing else in the stored trip changes", JSON.stringify(afterTapTrip), JSON.stringify(beforeTap));
  ok("…and the pill appears on the last card as Left Carmel <time>, not on the Carmel card", /^Left Carmel \d+:\d\d [AP]M$/.test(sc[2].stamps) && !/Left|Leave|Roll/.test(sc[1].stamps), JSON.stringify(sc.map(c => c.stamps)));
  await checkLegs("Carmel, drive home stamped");
  /* editing that pill on the last card edits the same key */
  ok("the Left Carmel pill opens its editor", await tapIn("home-return", ".chipbtn", "Left Carmel"));
  ok("…which saves a new time", await setStamp("home-return", "13:05"));
  const afterEdit = JSON.parse(await rolledLog());
  eq("editing the pill on the last card rewrites log.rolled[home-return] only", [String(afterEdit["home-return"] || "").slice(11), afterEdit.carmel].join(" "), "13:05 2026-11-28T12:57");
  /* clearing the start card's pill clears the first leg's stamp; Rolling there writes it back under carmel */
  ok("the start card's Rolled pill opens its editor", await tapIn("home", ".chipbtn", "Rolled"));
  ok("…which has a Clear button", await tapIn("home", ".stampEd .btn", "Clear"));
  sc = await stopCards();
  eq("Clear on the start card removes log.rolled[carmel] and the Rolling button returns there", Object.keys(JSON.parse(await rolledLog())).join(",") + " / " + sc[0].stamps, "home-return / Rolling");
  ok("the start card's Rolling button is there to tap", await tapIn("home", ".rollrow button.btn", "Rolling"));
  sc = await stopCards();
  ok("Rolling tapped on the start card writes log.rolled[carmel], never a key for the start", Object.keys(JSON.parse(await rolledLog())).join(",") === "carmel,home-return" && /^Rolled \d/.test(sc[0].stamps), (await rolledLog()) + " " + sc[0].stamps);
  /* a start stop that carries old Arrived data still shows no Arrived row and no Arrived time */
  await page.evaluate(() => { const t = T(); t.log.arrived.home = true; t.log.arrivedAt.home = "2026-11-28T09:00"; renderTripStops(); });
  sc = await stopCards();
  ok("a start stop with stored Arrived data still shows neither the row nor the time", sc[0].arrivedRow === 0 && !/Arrived/.test(sc[0].stamps), JSON.stringify(sc[0]));
  /* last stop arrived: the Left pill in its own row, the Arrived row, then the Arrived time in its own row */
  ok("the last card's Arrived row is there to tap", await tapIn("home-return", ".check"));
  sc = await stopCards();
  eq("last stop arrived: Left Carmel, then the Arrived row, then the Arrived time, as two separate stamp rows", sc[2].order + " / " + sc[2].rows, "Left Carmel <time> > arrived-row > Arrived <time> / 2");
  await checkLegs("Carmel, finished by hand");
  /* the Carmel trip as seeded, with its real stamps: a finished trip's last card carries both, and (a fixture
     check, not the rule) every stamp's own date is the date in the header of the card that draws it */
  await bootWith(null, null);
  await page.evaluate(() => openTrip("carmel-2026"));
  await page.waitForTimeout(200);
  const seededLegs = await checkLegs("Carmel as seeded (finished)");
  ok("…and its drive home is stamped, so the last card reads Left, not Leave", seededLegs.legs.length > 0 && seededLegs.legs[seededLegs.legs.length - 1].stamped, JSON.stringify(seededLegs.legs));
  sc = await stopCards();
  eq("a finished trip's last card: the Left pill and the Arrived time in separate rows, the Arrived row between them", sc[sc.length - 1].order + " / " + sc[sc.length - 1].rows, "Left Carmel <time> > arrived-row > Arrived <time> / 2");
  const dateCheck = await page.evaluate(() => {
    const t = T(), stops = RT.stops, head = id => document.querySelector('#page-trip .tripstop[data-stop="' + id + '"] .sh .day').textContent, out = [];
    stops.forEach((s, i) => {
      if (!i) return;
      const ro = t.log.rolled[s.id], ar = t.log.arrivedAt[s.id];
      if (ro) out.push({ what: "leg into " + s.id, day: fmtDay(parseLocalISO(ro)), header: head(i > 1 ? s.id : stops[0].id) });
      if (ar) out.push({ what: "arrived " + s.id, day: fmtDay(parseLocalISO(ar)), header: head(s.id) });
    });
    return out;
  });
  ok("Carmel fixture check: the seeded trip has stamps to compare", dateCheck.length > 0, "no stamps found");
  ok("Carmel fixture check: each stamp's date is the date in its card's header", dateCheck.length > 0 && dateCheck.every(d => d.header.indexOf(d.day) >= 0), JSON.stringify(dateCheck.filter(d => d.header.indexOf(d.day) < 0)));
  /* the finished SF trip as seeded: no leg has a stored time, so no card draws one (v25) */
  await page.evaluate(() => openTrip("sf-2026"));
  await page.waitForTimeout(200);
  sc = await stopCards();
  ok("sf-2026: nothing to roll on the start card and no Arrived row there, an Arrived row on every other card", sc.length > 2 && sc[0].stamps === "" && sc.map(c => c.arrivedRow).join("") === "0" + "1".repeat(sc.length - 1), JSON.stringify(sc.map(c => [c.stop, c.stamps, c.arrivedRow])));
  await checkLegs("sf-2026 as seeded");
  for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    await page.evaluate(() => document.querySelector('#page-trip .tripstop[data-stop="strobert"]').scrollIntoView({ block: "start" }));
    await page.waitForTimeout(300);
    await shot(page, `w${w}-16-left-sf-seeded.png`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  /* ledger #14: stamp every leg in the page (never saved), check the rule, then put the trip back */
  const sfMem = await page.evaluate(() => JSON.stringify(state.trips["sf-2026"]));
  const sfStored = JSON.stringify(await storedTrip());
  await page.evaluate(() => { const t = T(); RT.stops.forEach((s, i) => { if (i > 0) t.log.rolled[s.id] = localISO(addDays(departDate(), RT.OFF[i] || 0)).slice(0, 10) + "T08:1" + (i % 10); }); renderTripStops(); });
  const sfStamped = await checkLegs("sf-2026 with every leg stamped in the page");
  ok("…and every one of those legs reads Left <stop> <time>", sfStamped.legs.length > 0 && sfStamped.legs.every(l => l.stamped && /^Left .+ \d+:\d\d [AP]M$/.test(l.got)), JSON.stringify(sfStamped.legs.map(l => l.got)));
  for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    await page.evaluate(() => document.querySelector('#page-trip .tripstop[data-stop="strobert"]').scrollIntoView({ block: "start" }));
    await page.waitForTimeout(300);
    await shot(page, `w${w}-16-left-sf-stamped.png`);
    await noTilde(`${w} sf-2026 stops with every leg stamped`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(m => { state.trips["sf-2026"].log.rolled = JSON.parse(m).log.rolled; renderTripStops(); }, sfMem);
  eq("…then put back: sf-2026 in memory and in storage is what it was", [await page.evaluate(() => JSON.stringify(state.trips["sf-2026"])) === sfMem, JSON.stringify(await storedTrip()) === sfStored].join(" "), "true true");
  /* nothing is moved or migrated on load: open both trips, reload, and the stored trips are the same bytes */
  await bootWith(null, null);
  const bothTrips = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem("mileMarker_v1")); return JSON.stringify([s.trips["carmel-2026"], s.trips["sf-2026"]]); });
  const bothLogs = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem("mileMarker_v1")); return JSON.stringify([s.trips["carmel-2026"].log, s.trips["sf-2026"].log]); });
  const logsFresh = await bothLogs();
  /* the first time a trip is opened its Spend rows are seeded (v20 does the same), so open both once before the whole-trip capture */
  await page.evaluate(() => { openTrip("sf-2026"); openTrip("carmel-2026"); });
  await page.waitForTimeout(200);
  const storedOpened = await bothTrips();
  await page.reload(); await page.waitForSelector("#page-trip.active, #page-trips.active"); await page.waitForTimeout(250);
  await page.evaluate(() => { openTrip("sf-2026"); openTrip("carmel-2026"); });
  await page.waitForTimeout(200);
  ok("open both trips, reload, open both again: the stored Carmel and sf-2026 trips are byte-identical", storedOpened.length > 2 && (await bothTrips()) === storedOpened);
  ok("…and their stamps are the bytes the fresh install wrote, before any card was drawn", logsFresh.length > 2 && (await bothLogs()) === logsFresh);
  ok("no console errors on the stamp rows", errors.length === 0, errors.join(" | "));
  });

  /* ---- (ae) a finished trip draws only the stamps it has (v25) ----
     Board ruling, Dec 11 2026: on a finished trip a leg with no stored time draws no row, on the start card
     too; a leg with a stored time draws its chip as before; a stamp's editor there offers Save and no Clear.
     "Finished" is more than one stop with the last one arrived, read from the stops and the log, never from
     the stored status. A trip that is not finished draws what it drew before. Each fixture check below fails
     by name when its fixture stops proving anything. */
  section("(ae) a finished trip draws only the stamps it has", async () => {
  errors.length = 0;
  const legControls = () => page.evaluate(() => [...document.querySelectorAll("#page-trip .tripstop")].map(c => ({
    stop: c.getAttribute("data-stop"),
    buttons: [...c.querySelectorAll(".rollrow > button.btn")].map(e => e.textContent.trim()),
    chips: [...c.querySelectorAll(".rollrow > .chipbtn")].map(e => e.textContent.trim()).filter(x => !/^Arrived\b/.test(x)),
    emptyRows: [...c.querySelectorAll(".rollrow")].filter(r => !r.children.length).length,
    arrivedRow: c.querySelectorAll(".check").length })));
  const tripFacts = () => page.evaluate(() => {
    const t = T(), st = RT.stops, last = st[st.length - 1];
    return { ids: st.map(s => s.id), lastArrived: !!t.log.arrived[last.id], storedStatus: JSON.parse(localStorage.getItem("mileMarker_v1")).trips[t.id].status,
      unstamped: st.filter((s, i) => i > 0 && !t.log.rolled[s.id]).map(s => s.id), stamped: st.filter((s, i) => i > 0 && !!t.log.rolled[s.id]).map(s => s.id) };
  });
  const editorButtons = id => page.evaluate(id => [...document.querySelectorAll('#page-trip .tripstop[data-stop="' + id + '"] .stampEd button')].map(b => b.textContent.trim()).join("+"), id);
  const drawing = lc => JSON.stringify(lc.filter(c => c.buttons.length || c.chips.length || c.emptyRows).map(c => [c.stop, c.chips.join("+"), c.buttons.join("+"), c.emptyRows]));
  const shotCard = async (id, name, tilde) => {
    for (const w of [390, 1194]) {
      await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
      await page.evaluate(id => document.querySelector('#page-trip .tripstop[data-stop="' + id + '"]').scrollIntoView({ block: "start" }), id);
      await page.waitForTimeout(300);
      await shot(page, `w${w}-17-${name}.png`);
      if (tilde) await noTilde(`${w} ${tilde}`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
  };
  /* 1. the SF trip on a fresh install: finished, and no leg has a stored time */
  await bootWith(null, null);
  await page.evaluate(() => openTrip("sf-2026"));
  await page.waitForTimeout(200);
  let tf = await tripFacts(), lc = await legControls();
  ok("sf-2026 fixture: finished (more than one stop, the last one arrived) with at least one leg that has no stored time", tf.ids.length > 1 && tf.lastArrived && tf.unstamped.length > 0, JSON.stringify(tf));
  eq("sf-2026: no card draws a Rolling or Leave button, a leg chip, or an empty stamp row", drawing(lc), "[]");
  ok("sf-2026: the start card has no Arrived row and every later card still has one", lc.length > 1 && lc.map(c => c.arrivedRow).join("") === "0" + "1".repeat(lc.length - 1), JSON.stringify(lc.map(c => [c.stop, c.arrivedRow])));
  await shotCard(tf.ids[0], "finished-sf-start", "finished sf-2026 stops");
  await shotCard(tf.ids[Math.min(3, tf.ids.length - 1)], "finished-sf-middle");
  await shotCard(tf.ids[tf.ids.length - 1], "finished-sf-last");
  /* 3. a marker time planted on one later leg: that leg alone draws, and its editor can change the time but not remove it */
  const pick = await page.evaluate(() => { const st = RT.stops, i = Math.min(3, st.length - 1); return i > 1 ? { id: st[i].id, from: st[i - 1].short || st[i - 1].name } : null; });
  ok("sf-2026 fixture: there is a later leg to plant a time on", !!pick, "fewer than three stops");
  await page.evaluate(id => { T().log.rolled[id] = "2099-01-02T03:04"; save(state); renderTripStops(); }, pick.id);
  lc = await legControls();
  eq("a time planted on one leg of a finished trip: that leg alone draws, as Left <stop left> <time> on the card it reaches", drawing(lc), JSON.stringify([[pick.id, "Left " + pick.from + " 3:04 AM", "", 0]]));
  ok("…above that card's Arrived row", ((await legPlacement()).legs.find(l => l.leg.split(">")[1] === pick.id) || {}).above === true);
  ok("…and its chip opens the editor", await tapIn(pick.id, ".chipbtn", "Left " + pick.from));
  eq("on a finished trip the leg's editor offers Save and no Clear", await editorButtons(pick.id), "Save");
  ok("…which saves a new time", await setStamp(pick.id, "05:06"));
  eq("Save writes the new time under the same stored key, keeping the stamp's date, and no other leg gains a time", JSON.stringify((await storedTrip()).log.rolled), JSON.stringify({ [pick.id]: "2099-01-02T05:06" }));
  const lastId = tf.ids[tf.ids.length - 1];
  ok("sf-2026 fixture: the last card has an Arrived time to open", await tapIn(lastId, ".chipbtn", "Arrived"));
  eq("on a finished trip the Arrived time's editor offers Save and no Clear", await editorButtons(lastId), "Save");
  await page.evaluate(() => renderTripStops());
  if (SHOTS_ON) for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    await page.evaluate(() => renderTripStops());
    await tapIn(pick.id, ".chipbtn", "Left " + pick.from);
    await page.evaluate(id => document.querySelector('#page-trip .tripstop[data-stop="' + id + '"]').scrollIntoView({ block: "center" }), pick.id);
    await page.waitForTimeout(300);
    await shot(page, `w${w}-17-finished-planted-editor.png`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  /* 2. the Carmel trip as seeded: finished, the first leg has no stored time and the drive home has one */
  await bootWith(null, null);
  await page.evaluate(() => openTrip("carmel-2026"));
  await page.waitForTimeout(200);
  tf = await tripFacts(); lc = await legControls(); sc = await stopCards();
  ok("Carmel as seeded, fixture: finished, no stored time for the first leg, a stored time for the drive home", tf.lastArrived && tf.unstamped.indexOf(tf.ids[1]) >= 0 && tf.stamped.indexOf(tf.ids[tf.ids.length - 1]) >= 0, JSON.stringify(tf));
  eq("Carmel as seeded: the start card keeps Wheels up and draws no stamp row and no button", [sc[0].wheels, sc[0].rows, sc[0].stamps].join(" / "), "1 / 0 / ");
  eq("…and the last card still reads Left Carmel, above its Arrived row, then the Arrived time", sc[sc.length - 1].order, "Left Carmel <time> > arrived-row > Arrived <time>");
  /* v27 retired the check of the Start card's closing air by ruling: with no stored time for the first leg the
     card now ends on its Add time row, so there is no card that ends on Wheels up to measure here */
  eq("…and that start card ends on the row that holds its Add time link", await page.evaluate(() => { const c = document.querySelector("#page-trip .tripstop"), l = c.lastElementChild; return l.classList.contains("rollrow") && l.querySelectorAll(".addtime").length; }), 1);
  await shotCard(tf.ids[0], "finished-carmel-seeded", "finished Carmel stops");
  /* 4. the stored status is not what decides: tick the last Arrived, then un-tick it. The stored status stays
        "done"; the trip is no longer finished, so its buttons must be back. */
  await page.evaluate(() => { const t = T(); t.log = { arrived: {}, arrivedAt: {}, rolled: { [RT.stops[1].id]: "2026-11-28T12:57" } }; t.status = "live"; save(state); refreshStatus(); renderTripStops(); });
  tf = await tripFacts(); lc = await legControls();
  const endId = tf.ids[tf.ids.length - 1];
  const inProgress = drawing(lc);
  ok("Carmel in progress, fixture: not finished, and the leg with no stored time draws its Leave button on the last card", !tf.lastArrived && tf.unstamped.length > 0 && lc[lc.length - 1].buttons.length === 1 && /^Leave /.test(lc[lc.length - 1].buttons[0]), inProgress);
  ok("the last card's Arrived row is there to tick", await tapIn(endId, ".check"));
  tf = await tripFacts(); lc = await legControls();
  ok("last stop ticked: the trip is finished and every button for a leg with no stored time is gone, the final leg's on that same card included", tf.lastArrived && lc.every(c => c.buttons.length === 0 && c.emptyRows === 0), drawing(lc));
  ok("…while the leg that has a stored time still draws its chip", lc[0].chips.length === 1 && /^Rolled \d+:\d\d [AP]M$/.test(lc[0].chips[0]), drawing(lc));
  ok("the last card's Arrived row is there to un-tick", await tapIn(endId, ".check"));
  tf = await tripFacts(); lc = await legControls();
  ok("un-ticked, fixture: the last stop is not arrived and the stored status still reads done (without that, the next check proves nothing)", !tf.lastArrived && tf.storedStatus === "done", JSON.stringify(tf));
  eq("un-ticked: the trip is not finished whatever its stored status says, so it draws exactly what it drew in progress", drawing(lc), inProgress);
  await shotCard(tf.ids[0], "unticked-carmel-in-progress");
  /* 5. a trip that is not finished keeps Clear, and Clear brings the button back */
  ok("in progress: the start card's Rolled chip opens its editor", await tapIn(tf.ids[0], ".chipbtn", "Rolled"));
  eq("in progress: the editor offers Save and Clear", await editorButtons(tf.ids[0]), "Save+Clear");
  ok("…and Clear is there to tap", await tapIn(tf.ids[0], ".stampEd .btn", "Clear"));
  lc = await legControls();
  eq("in progress: Clear removes the stored time and the Rolling button returns on the start card", JSON.stringify((await storedTrip()).log.rolled) + " / " + lc[0].buttons.join("+") + " / " + lc[0].chips.join("+"), "{} / Rolling / ");
  /* 6. drawing a finished trip writes nothing: both seeded trips keep the stamps the fresh install wrote */
  await bootWith(null, null);
  const stampsStored = () => page.evaluate(() => { const s = JSON.parse(localStorage.getItem("mileMarker_v1")); return JSON.stringify(["carmel-2026", "sf-2026"].map(id => { const l = s.trips[id].log; return [l.rolled, l.arrived, l.arrivedAt]; })); });
  const stampsFresh = await stampsStored();
  await page.evaluate(() => { openTrip("sf-2026"); openTrip("carmel-2026"); openTrip("sf-2026"); });
  await page.waitForTimeout(200);
  ok("opening both seeded trips writes no stamp: rolled, arrived and arrivedAt are byte-identical before and after", stampsFresh.length > 20 && (await stampsStored()) === stampsFresh, stampsFresh.length + " bytes before");
  ok("no console errors on a finished trip's cards", errors.length === 0, errors.join(" | "));
  });

  /* ---- (af) Add time (v27) ----
     Board ruling, Dec 12 2026: a leg or an arrival with no stored time offers a quiet "Add time" link. It opens
     the time editor empty and writes only on Save, dated to its own day: the day in the header of the card of
     the stop the leg reaches (for an arrival, that stop's own card), never the clock's date. A finished trip
     offers it for every missing time; a trip that is not finished only once that day is today or earlier. The
     link's own text is always "Add time"; its grey prefix is drawn by CSS. */
  section("(af) Add time", async () => {
  errors.length = 0;
  /* every Add time link on the page, by card: its text, its prefix, and what stands beside it in its row */
  const addLinks = () => page.evaluate(() => [...document.querySelectorAll("#page-trip .tripstop")].flatMap(c => [...c.querySelectorAll(".rollrow > .addtime")].map(e => ({
    stop: c.getAttribute("data-stop"), text: e.textContent.trim(), l: e.getAttribute("data-l") || "", aria: e.getAttribute("aria-label") || "",
    beside: [...e.parentNode.children].filter(x => x !== e).map(x => x.textContent.trim()).join("+"),
    aboveCheck: [...c.children].indexOf(e.parentNode) < [...c.children].findIndex(x => x.classList.contains("check")) }))));
  /* what the stored trip says should be offered, worked out here from the stops, the log and the calendar */
  const wantLinks = () => page.evaluate(() => {
    const t = T(), st = RT.stops, fin = st.length > 1 && !!t.log.arrived[st[st.length - 1].id], today = ymd(new Date()), out = [];
    const own = k => ymd(addDays(departDate(), RT.OFF[k] || 0));
    for (let k = 1; k < st.length; k++) {
      if (!(fin || own(k) <= today)) continue;
      const from = st[k - 1].short || st[k - 1].name;
      if (!t.log.rolled[st[k].id]) out.push({ stop: k === 1 ? st[0].id : st[k].id, l: fin ? (k === 1 ? "Rolled" : "Left " + from) : "" });
      if (!t.log.arrivedAt[st[k].id]) out.push({ stop: st[k].id, l: "Arrived" });
    }
    return { fin, want: out, missing: st.slice(1).reduce((n, s) => n + (t.log.rolled[s.id] ? 0 : 1) + (t.log.arrivedAt[s.id] ? 0 : 1), 0) };
  });
  const key = a => a.map(x => x.stop + ":" + x.l).sort().join(" | ");
  const tapLink = (id, l) => page.evaluate(([id, l]) => {
    const c = document.querySelector('#page-trip .tripstop[data-stop="' + id + '"]');
    const b = c && [...c.querySelectorAll(".rollrow > .addtime")].find(e => (e.getAttribute("data-l") || "") === l);
    if (!b) return false; b.click(); return true; }, [id, l]);
  const editor = id => page.evaluate(id => { const ed = document.querySelector('#page-trip .tripstop[data-stop="' + id + '"] .stampEd');
    return ed ? { value: ed.querySelector("input").value, buttons: [...ed.querySelectorAll("button")].map(b => b.textContent.trim()).join("+") } : null; }, id);
  const tapEd = (id, text) => page.evaluate(([id, text]) => { const ed = document.querySelector('#page-trip .tripstop[data-stop="' + id + '"] .stampEd');
    const b = ed && [...ed.querySelectorAll("button")].find(x => x.textContent.trim() === text); if (!b) return false; b.click(); return true; }, [id, text]);
  /* the date a stored time carries, and the date in the header of one card */
  const headerHolds = (iso, id) => page.evaluate(([iso, id]) => { const h = document.querySelector('#page-trip .tripstop[data-stop="' + id + '"] .sh .day').textContent;
    return /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(String(iso)) && h.indexOf(fmtDay(parseLocalISO(iso))) >= 0; }, [iso, id]);
  const storedState = () => page.evaluate(() => localStorage.getItem("mileMarker_v1"));
  const oneCard = async (id, name) => {
    for (const w of [390, 1194]) {
      await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
      await page.evaluate(id => document.querySelector('#page-trip .tripstop[data-stop="' + id + '"]').scrollIntoView({ block: "center" }), id);
      await page.waitForTimeout(300);
      await shot(page, `w${w}-18-${name}.png`);
      ok(`${w} ${name}: no horizontal scroll`, await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
    }
    await page.setViewportSize({ width: 390, height: 844 });
  };

  /* 1. the finished SF trip on a fresh install: a link for every missing time, and nothing else new */
  await bootWith(null, null);
  await page.evaluate(() => openTrip("sf-2026"));
  await page.waitForTimeout(200);
  let w = await wantLinks(), got = await addLinks();
  ok("sf-2026 fixture: finished, with missing leg times and missing arrival times", w.fin && w.missing > 1 && w.want.some(x => x.l === "Arrived") && w.want.some(x => /^Left /.test(x.l)), JSON.stringify(w));
  eq("sf-2026: one Add time link for every missing time, on the card of the stop it belongs to, and none where a time is stored", key(got), key(w.want));
  eq("…as many links as the stored trip has missing times", got.length, w.missing);
  ok("…each link's own text is exactly Add time, with its prefix kept out of the text", got.length > 0 && got.every(x => x.text === "Add time" && x.aria === "Add " + x.l + " time"), JSON.stringify(got.filter(x => x.text !== "Add time")));
  ok("…a leg's link sits above its card's Arrived row, an arrival's under it", got.filter(x => x.stop !== w.want[0].stop || x.l !== "Rolled").every(x => x.l === "Arrived" ? !x.aboveCheck : x.aboveCheck), JSON.stringify(got));
  eq("…and a finished trip still draws no Rolling or Leave button", await page.evaluate(() => document.querySelectorAll("#page-trip .tripstop .rollrow > button.btn").length), 0);
  const ids = await page.evaluate(() => RT.stops.map(s => s.id)), mid = ids[Math.min(3, ids.length - 1)];
  const midFrom = await page.evaluate(id => { const i = RT.stops.findIndex(s => s.id === id), f = RT.stops[i - 1]; return f.short || f.name; }, mid);
  await oneCard(ids[0], "addtime-sf-start");
  await oneCard(mid, "addtime-sf-middle");
  /* 2. the link opens an empty editor with Save and Cancel; nothing is written until Save has a time */
  const before = await storedState();
  ok("a later leg's link is there to tap", await tapLink(mid, "Left " + midFrom));
  eq("the editor opens empty, with Save and Cancel and no Clear", JSON.stringify(await editor(mid)), JSON.stringify({ value: "", buttons: "Save+Cancel" }));
  eq("…and opening it wrote nothing", await storedState(), before);
  ok("Save is there to tap with no time typed", await tapEd(mid, "Save"));
  eq("an empty Save writes nothing and leaves the editor open", [(await storedState()) === before, !!(await editor(mid))].join(" "), "true true");
  await oneCard(mid, "addtime-editor-open");
  if (!(await editor(mid))) await tapLink(mid, "Left " + midFrom);   /* a resize may redraw the card; the editor is reopened for the next step */
  ok("Cancel is there to tap", await tapEd(mid, "Cancel"));
  eq("Cancel writes nothing and the link is back", [(await storedState()) === before, key(await addLinks()) === key(w.want)].join(" "), "true true");
  await page.evaluate(() => renderTripStops());
  eq("a re-render writes nothing either", await storedState(), before);
  /* 3. Save on a leg: the stop the leg reaches, that card's own day, the typed time; nothing else changes */
  const tripBefore = await storedTrip();
  ok("the link opens again", await tapLink(mid, "Left " + midFrom));
  ok("…and saves 09:05", await setStamp(mid, "09:05"));
  let tr = await storedTrip();
  ok("a leg's Save writes log.rolled under the stop the leg reaches, dated to the day in that card's header, at the typed time", String(tr.log.rolled[mid]).slice(11) === "09:05" && await headerHolds(tr.log.rolled[mid], mid), String(tr.log.rolled[mid]));
  /* a Save refreshes the stored status, as a tick of Arrived does: the seed stores "live" for this finished trip */
  eq("…the stored status now reads what the trip is", tr.status, "done");
  delete tr.log.rolled[mid]; tr.status = tripBefore.status;
  eq("…and nothing else in the stored trip changes", JSON.stringify(tr), JSON.stringify(tripBefore));
  sc = await stopCards();
  ok("…the card now reads Left <stop> 9:05 AM and that link is gone", sc.find(c => c.stop === mid).stamps.indexOf("Left " + midFrom + " 9:05 AM") === 0 && !(await addLinks()).some(x => x.stop === mid && /^Left /.test(x.l)), JSON.stringify(sc.find(c => c.stop === mid)));
  /* 4. Save on an arrival that was ticked with no time */
  ok("an arrival's link is there to tap", await tapLink(ids[1], "Arrived"));
  ok("…and saves 17:45", await setStamp(ids[1], "17:45"));
  tr = await storedTrip();
  ok("an arrival's Save writes log.arrivedAt for that stop, dated to its own card's day, and the stop stays arrived", String(tr.log.arrivedAt[ids[1]]).slice(11) === "17:45" && await headerHolds(tr.log.arrivedAt[ids[1]], ids[1]) && tr.log.arrived[ids[1]] === true, JSON.stringify([tr.log.arrivedAt[ids[1]], tr.log.arrived[ids[1]]]));
  /* 5. a leg that leaves after two nights takes the day it is driven, not the day of the card it leaves */
  await bootWith(null, null);
  await page.evaluate(() => { openTrip("carmel-2026"); const t = T(), last = RT.stops[RT.stops.length - 1].id; delete t.log.rolled[last]; save(state); renderTripStops(); });
  w = await wantLinks(); got = await addLinks();
  const cIds = await page.evaluate(() => RT.stops.map(s => s.id)), cLast = cIds[cIds.length - 1];
  ok("Carmel fixture: finished, the stop before the last is a stay of more than one night, and the drive home has no time", w.fin && await page.evaluate(() => nightsOf(RT.stops[RT.stops.length - 2]) > 1 && !T().log.rolled[RT.stops[RT.stops.length - 1].id]), JSON.stringify(w));
  eq("Carmel: the links are the missing times", key(got), key(w.want));
  ok("the drive home's link is on the last card", await tapLink(cLast, "Left Carmel"));
  ok("…and saves 15:11", await setStamp(cLast, "15:11"));
  tr = await storedTrip();
  ok("a leg out of a two-night stay is dated to the day in the header of the card it reaches", String(tr.log.rolled[cLast]).slice(11) === "15:11" && await headerHolds(tr.log.rolled[cLast], cLast) && !(await headerHolds(tr.log.rolled[cLast], cIds[1])), String(tr.log.rolled[cLast]));
  ok("the first leg's link is on the start card, prefixed Rolled", await tapLink(cIds[0], "Rolled"));
  ok("…and saves 12:57", await setStamp(cIds[0], "12:57"));
  tr = await storedTrip();
  ok("the first leg's Save writes under the first stop reached, dated to that stop's day", String(tr.log.rolled[cIds[1]]).slice(11) === "12:57" && await headerHolds(tr.log.rolled[cIds[1]], cIds[1]), JSON.stringify(tr.log.rolled));
  /* 6. a trip in progress: the link stands beside the live button, and an arrival's Save also ticks the stop */
  await page.evaluate(() => { const t = T(); t.log = { arrived: {}, arrivedAt: {}, rolled: { [RT.stops[1].id]: "2026-11-28T12:57" } }; t.status = "live"; save(state); refreshStatus(); renderTripStops(); });
  w = await wantLinks(); got = await addLinks();
  ok("Carmel in progress, fixture: not finished, its days are not in the future", !w.fin && w.want.length > 0, JSON.stringify(w));
  eq("in progress: a link for every missing time whose day has come", key(got), key(w.want));
  ok("…the leg's link has no prefix and stands beside its Leave button", got.some(x => x.stop === cLast && x.l === "" && x.beside === "Leave Carmel"), JSON.stringify(got));
  await oneCard(cLast, "addtime-in-progress");
  ok("the unticked stop's arrival link is there", await tapLink(cIds[1], "Arrived"));
  ok("…and saves 16:05", await setStamp(cIds[1], "16:05"));
  tr = await storedTrip();
  ok("an arrival's Save on a stop that was never ticked stores the own-day time and ticks the stop", String(tr.log.arrivedAt[cIds[1]]).slice(11) === "16:05" && await headerHolds(tr.log.arrivedAt[cIds[1]], cIds[1]) && tr.log.arrived[cIds[1]] === true, JSON.stringify([tr.log.arrivedAt, tr.log.arrived]));
  ok("the leg's link beside Leave Carmel is there", await tapLink(cLast, ""));
  ok("…and saves 15:11", await setStamp(cLast, "15:11"));
  tr = await storedTrip(); sc = await stopCards();
  ok("in progress: the leg's Save stores the own-day time and the button gives way to the chip", String(tr.log.rolled[cLast]) === "2026-11-30T15:11" && sc[sc.length - 1].stamps.indexOf("Left Carmel 3:11 PM") === 0 && !/Leave/.test(sc[sc.length - 1].stamps), JSON.stringify([tr.log.rolled, sc[sc.length - 1].stamps]));
  ok("the last stop's arrival link is there", await tapLink(cLast, "Arrived"));
  ok("…and saves 18:20", await setStamp(cLast, "18:20"));
  tr = await storedTrip();
  eq("adding the last stop's arrival finishes the trip: arrived, its own-day time, stored status done", [tr.log.arrived[cLast], tr.log.arrivedAt[cLast], tr.status].join(" "), "true 2026-11-30T18:20 done");
  /* 7. the calendar rule on a trip that is not finished: no link before a leg's day; a status that follows the first time */
  const fx = (depart, status) => { const st = seed(); st.trips["t-fixture"] = { ...FIXTURE, departDate: depart, status, log: { arrived: {}, arrivedAt: {}, rolled: {} } }; return st; };
  await bootWith(fx("2099-01-05", "planning"), "t-fixture");
  await page.waitForSelector("#page-trip.active");
  eq("a trip whose days are all in the future draws its buttons and no Add time link", [(await addLinks()).length, await page.evaluate(() => document.querySelectorAll("#page-trip .tripstop .rollrow > button.btn").length) > 0].join(" "), "0 true");
  const todayS = await page.evaluate(() => ymd(new Date()));
  await bootWith(fx(todayS, "planning"), "t-fixture");
  await page.waitForSelector("#page-trip.active");
  w = await wantLinks(); got = await addLinks();
  ok("a trip that leaves today, fixture: its second day is tomorrow", await page.evaluate(() => RT.OFF[RT.stops.length - 1] > 0));
  eq("a trip that leaves today offers links for today's leg and arrival only", key(got), key(w.want));
  ok("…and none on tomorrow's card", got.length > 0 && !got.some(x => x.stop === "s-kc"), JSON.stringify(got));
  await bootWith(fx("2026-09-07", "planning"), "t-fixture");
  await page.waitForSelector("#page-trip.active");
  ok("a planning trip's first-leg link is there, beside Rolling", (await addLinks()).some(x => x.stop === "s-chi" && x.l === "" && x.beside === "Rolling") && await tapLink("s-chi", ""));
  ok("…and saves 08:00", await setStamp("s-chi", "08:00"));
  tr = await storedTrip();
  eq("a leg time added to a planning trip is stored on its own day and the stored status becomes live", [tr.log.rolled["s-stl"], tr.status].join(" "), "2026-09-07T08:00 live");
  ok("no console errors on Add time", errors.length === 0, errors.join(" | "));
  });

  /* ---- (ag) the list bar (v28; Stats joined it in v29) ----
     Board ruling, Dec 12 2026: the launch level has a bottom bar with Trips and Info. Sync and App data live on
     Info; the restore link stays on Trips; inside a trip the bar shows the trip's own four items. One list page
     is shown at a time and nothing else. */
  section("(ag) the list bar", async () => {
  errors.length = 0;
  const shown = el => el.getClientRects().length > 0;
  const surface = () => page.evaluate(() => {
    const vis = e => e.getClientRects().length > 0, nav = document.querySelector("nav").getBoundingClientRect();
    const active = [...document.querySelectorAll(".page.active")], sc = document.getElementById("scroll");
    sc.scrollTop = 1e6;
    const foot = document.getElementById("appVer").getBoundingClientRect();
    const out = { pages: active.filter(vis).map(p => p.id).join(","), activeCount: active.length,
      bar: [...document.querySelectorAll("nav button")].filter(vis).map(b => b.textContent.trim()).join(","),
      on: [...document.querySelectorAll("nav button.active")].filter(vis).map(b => b.id).join(","),
      clears: foot.bottom <= nav.top + 0.5, noHScroll: document.documentElement.scrollWidth <= document.documentElement.clientWidth };
    sc.scrollTop = 0; return out;
  });
  const stored = () => page.evaluate(() => JSON.stringify([localStorage.getItem("mileMarker_v1"), localStorage.getItem("mileMarkerActive")]));
  const tap = id => page.evaluate(id => document.getElementById(id).click(), id);
  /* a cold start with an active trip: the trip, and the trip's own bar */
  await bootWith(null, null);
  await page.waitForSelector("#page-trip.active");
  let sf = await surface();
  eq("a cold start with an active trip shows the trip page alone, under the trip's four items", [sf.pages, sf.activeCount, sf.bar, sf.on].join(" / "), "page-trip / 1 / Trips,Trip,Pack,Spend / nav-trip");
  const before = await stored();
  /* back to the list: Trips, with the two list items */
  await tap("nav-back");
  sf = await surface();
  eq("back from a trip lands on Trips alone, under the list's items, with Trips lit", [sf.pages, sf.activeCount, sf.bar, sf.on].join(" / "), "page-trips / 1 / Trips,Stats,Info / nav-trips");
  ok("…the end of the Trips page clears the bar, with no horizontal scroll", sf.clears && sf.noHScroll, JSON.stringify(sf));
  eq("the Trips page holds the trip list, the restore row and New trip, and neither card", await page.evaluate(() => ["tripsList", "restoreRow", "newTripBtn", "syncCard", "dataCard"].map(id => document.querySelector("#page-trips #" + id) ? 1 : 0).join("")), "11100");
  for (const w of [390, 1194]) { await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 }); await page.waitForTimeout(250); await shot(page, `w${w}-19-bar-trips.png`); await noTilde(`${w} Trips with the bar`);
    ok(`${w} Trips: one page, the bar's two items, no horizontal scroll`, await page.evaluate(() => document.querySelectorAll(".page.active").length === 1 && document.documentElement.scrollWidth <= document.documentElement.clientWidth)); }
  await page.setViewportSize({ width: 390, height: 844 });
  /* Info */
  await tap("nav-info");
  sf = await surface();
  eq("Info shows alone, with Info lit", [sf.pages, sf.activeCount, sf.bar, sf.on].join(" / "), "page-info / 1 / Trips,Stats,Info / nav-info");
  ok("…the end of the Info page clears the bar, with no horizontal scroll", sf.clears && sf.noHScroll, JSON.stringify(sf));
  eq("Info holds the Sync card and the App data card, in that order, under its own header", await page.evaluate(() => { const p = document.getElementById("page-info");
    return [...p.children].map(e => e.id || e.className).join(",") + " / " + [...p.querySelectorAll(".sign > *")].map(e => e.textContent.trim()).join(" | "); }), "sign,syncCard,dataCard / Mile Marker | Info | Sync and app data");
  ok("…and both cards can be seen and used there", await page.evaluate(() => ["syncGist", "syncStatus", "dataExport", "dataPaste", "dataImport"].every(id => document.getElementById(id).getClientRects().length > 0)));
  for (const w of [390, 1194]) { await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 }); await page.waitForTimeout(250); await shot(page, `w${w}-19-bar-info.png`); await noTilde(`${w} Info`);
    ok(`${w} Info: one page, no horizontal scroll`, await page.evaluate(() => document.querySelectorAll(".page.active").length === 1 && document.documentElement.scrollWidth <= document.documentElement.clientWidth)); }
  await page.setViewportSize({ width: 390, height: 844 });
  /* a toast on a list page sits above the bar */
  await page.evaluate(() => toast("Checking the bar"));
  await page.waitForTimeout(450);
  ok("a toast on a list page sits above the bar", await page.evaluate(() => { const t = document.getElementById("toast").getBoundingClientRect(), n = document.querySelector("nav").getBoundingClientRect(); return t.height > 0 && t.bottom <= n.top; }));
  /* visiting both items writes nothing */
  await tap("nav-trips"); await tap("nav-info"); await tap("nav-trips");
  eq("visiting Trips and Info writes nothing: the stored state and the active trip are byte-identical", await stored(), before);
  /* an sf-move paste is made on Info and stays there */
  await toInfo();
  await page.locator("#dataPaste").fill(sfExport);
  await page.locator("#dataImport").click();
  await page.waitForFunction(() => /merged/.test(document.getElementById("dataStatus").textContent));
  sf = await surface();
  eq("an sf-move paste is made on Info and leaves Info showing", [sf.pages, sf.activeCount].join(" / "), "page-info / 1");
  /* Trips → a trip → back never leaves Info showing underneath */
  await toTrips();
  await sfCardLoc().click();
  await page.waitForSelector("#page-trip.active");
  sf = await surface();
  eq("opening a trip from the list shows the trip alone, under its own items", [sf.pages, sf.activeCount, sf.bar].join(" / "), "page-trip / 1 / Trips,Trip,Pack,Spend");
  await tap("nav-pack"); await tap("nav-back");
  sf = await surface();
  eq("back from Pack lands on Trips alone", [sf.pages, sf.activeCount, sf.bar, sf.on].join(" / "), "page-trips / 1 / Trips,Stats,Info / nav-trips");
  /* no trips at all: the empty Trips page still has its bar, and the restore row is on Trips */
  await bootWith({ trips: {}, meta: { touched: {}, stamped: true, sfSeededV1: true, carmelSeededV1: true } }, null);
  await page.waitForSelector("#page-trips.active");
  sf = await surface();
  eq("with no trips the list still shows Trips alone under the list's items", [sf.pages, sf.activeCount, sf.bar].join(" / "), "page-trips / 1 / Trips,Stats,Info");
  ok("…and the restore row is offered on Trips, not on Info", await page.evaluate(() => { const r = document.querySelector("#page-trips #restoreRow"); return !!r && !r.hidden && r.getClientRects().length > 0 && !document.querySelector("#page-info #restoreRow"); }));
  ok("no console errors on the list bar", errors.length === 0, errors.join(" | "));
  });

  /* ---- (ah) Stats: all trips combined (v29) ----
     Board ruling, Dec 12 2026: the list bar's third item. One row per trip and one total: miles · days · sessions ·
     charging $, with kWh and total spend on a line under. Miles, days and total spend are the trip card's own
     numbers; sessions, kWh and charging $ are what that trip's own Stats counts. A trip that was never opened
     counts the same as one that was, the total adds raw figures, and looking at the page writes nothing. */
  section("(ah) Stats: all trips combined", async () => {
  errors.length = 0;
  const statRows = () => page.evaluate(() => [...document.querySelectorAll("#allStats .asrow")].map(r => ({
    id: r.getAttribute("data-trip") || "TOTAL", name: r.querySelector(".an").textContent.trim(),
    cells: [...r.querySelectorAll(".asgrid > div")].map(d => d.querySelector("b").textContent.trim() + " " + d.querySelector("span").textContent.trim()).join(" | "),
    under: r.querySelector(".au").textContent.trim(), taps: r.querySelectorAll("button, a").length })));
  const cardLine = id => page.evaluate(id => document.querySelector('.trcard[data-trip="' + id + '"] .tst').textContent.trim(), id);
  const tap = id => page.evaluate(id => document.getElementById(id).click(), id);
  const toStats = async () => { await page.evaluate(() => { if (!document.body.classList.contains("listview")) document.getElementById("nav-back").click(); document.getElementById("nav-stats").click(); }); await page.waitForSelector("#page-stats.active"); };
  const stored = () => page.evaluate(() => JSON.stringify([localStorage.getItem("mileMarker_v1"), localStorage.getItem("mileMarkerActive")]));
  /* what the row must read, built from the trip card's own text and from figures handed in */
  const want = (card, sessions, kwh, charging) => { const [mi, days, spend] = card.split(" · ");
    return { cells: [mi.replace(/ mi$/, "") + " mi", days.replace(/ days?$/, "") + " days", sessions + " sessions", (charging > 0 ? "$" + Math.round(charging).toLocaleString() : "—") + " charging"].join(" | "),
      under: (kwh > 0 ? Math.round(kwh).toLocaleString() : "—") + " kWh · " + spend + " total spend" }; };
  /* a fresh install: the SF trip is open, Carmel has never been opened */
  await bootWith(null, null);
  await page.waitForSelector("#page-trip.active");
  const before = await stored();
  const rtBefore = await page.evaluate(() => JSON.stringify([activeTripId, RT.stops.map(s => s.id), RT.TOTAL]));
  await toStats();
  const sf0 = await page.evaluate(() => { const vis = e => e.getClientRects().length > 0; return { pages: [...document.querySelectorAll(".page.active")].filter(vis).map(p => p.id).join(","), n: document.querySelectorAll(".page.active").length,
    bar: [...document.querySelectorAll("nav button")].filter(vis).map(b => b.textContent.trim()).join(","), on: [...document.querySelectorAll("nav button.active")].filter(vis).map(b => b.id).join(","),
    head: [...document.querySelectorAll("#page-stats .sign > *")].map(e => e.textContent.trim()).join(" | "), text: document.getElementById("page-stats").innerText }; });
  eq("Stats shows alone, as the middle of three list items, lit", [sf0.pages, sf0.n, sf0.bar, sf0.on].join(" / "), "page-stats / 1 / Trips,Stats,Info / nav-stats");
  eq("its header", sf0.head, "All trips | Stats | Every trip in the app, added up.");
  ok("the page never says lifetime", !/lifetime/i.test(sf0.text), sf0.text.slice(0, 120));
  const fresh = await statRows();
  eq("the total comes first, then one row per trip in the Trips list's order", fresh.map(r => r.id).join(","), "TOTAL," + (await page.evaluate(() => sortedTrips().map(t => t.id).join(","))));
  ok("the SF trip is one of the rows", fresh.some(r => r.id === "sf-2026"), fresh.map(r => r.id).join(","));
  ok("no row is a button or a link", fresh.length > 1 && fresh.every(r => r.taps === 0));
  eq("looking at Stats writes nothing and leaves the open trip alone", [(await stored()) === before, (await page.evaluate(() => JSON.stringify([activeTripId, RT.stops.map(s => s.id), RT.TOTAL]))) === rtBefore].join(" "), "true true");
  for (const w of [390, 1194]) { await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 }); await page.waitForTimeout(250); await shot(page, `w${w}-20-stats.png`); await noTilde(`${w} Stats`);
    ok(`${w} Stats: one page, no horizontal scroll, every figure inside its card`, await page.evaluate(() => { const c = [...document.querySelectorAll("#allStats .ascard")];
      return document.querySelectorAll(".page.active").length === 1 && document.documentElement.scrollWidth <= document.documentElement.clientWidth && c.length === 2 &&
        c.every(k => [...k.querySelectorAll("b, .au, .an")].every(e => { const a = e.getBoundingClientRect(), b = k.getBoundingClientRect(); return a.left >= b.left - 0.5 && a.right <= b.right + 0.5 && e.scrollWidth <= e.clientWidth + 1; })); })); }
  /* the total is the same four-column row as a trip's: each of its figures starts where the trip rows' figures start, at both widths */
  for (const w of [390, 1194]) { await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 }); await page.waitForTimeout(200);
    ok(`${w} Stats: the total's four figures line up with the trip rows' and its line under sits below them`, await page.evaluate(() => { const rows = [...document.querySelectorAll("#allStats .asrow")];
      const xs = r => [...r.querySelectorAll(".asgrid > div")].map(d => Math.round(d.getBoundingClientRect().left)).join(",");
      const t = rows[0], g = t.querySelector(".asgrid").getBoundingClientRect(), n = t.querySelector(".an").getBoundingClientRect(), u = t.querySelector(".au").getBoundingClientRect();
      return rows.length > 1 && rows.every(r => r.querySelectorAll(".asgrid > div").length === 4 && xs(r) === xs(t)) && n.bottom <= g.top + 0.5 && u.top >= g.bottom - 0.5; })); }
  await page.setViewportSize({ width: 390, height: 844 });
  ok("the end of the Stats page clears the bar", await page.evaluate(() => { const sc = document.getElementById("scroll"); sc.scrollTop = 1e6; const r = document.getElementById("appVer").getBoundingClientRect().bottom <= document.querySelector("nav").getBoundingClientRect().top + 0.5; sc.scrollTop = 0; return r; }));
  /* each row against the trip card and against that trip's own Stats, once the trip is opened */
  await toTrips();
  const tripIds = fresh.filter(r => r.id !== "TOTAL").map(r => r.id), cardsBefore = {}, own = {};
  for (const id of tripIds) cardsBefore[id] = await cardLine(id);
  for (const id of tripIds) {
    await page.evaluate(id => openTrip(id), id); await page.waitForTimeout(250);
    own[id] = await page.evaluate(() => { const r = realCharges(); return { n: r.length, kwh: r.reduce((a, c) => a + (+c.kwh || 0), 0), cost: r.reduce((a, c) => a + (+c.cost || 0), 0), statsCost: tripStats().cost }; });
    await toTrips();
  }
  ok("fixture: the two seeded trips have real charging sessions to count", tripIds.length >= 2 && tripIds.every(id => own[id].n > 0 && own[id].cost > 0), JSON.stringify(own));
  for (const id of tripIds) {
    const row = fresh.find(r => r.id === id), w = want(cardsBefore[id], own[id].n, own[id].kwh, own[id].cost);
    eq(`${id}: the row read before the trip was opened shows the trip card's miles, days and spend, and the sessions and charging $ its own Stats counts`, row.cells + " // " + row.under, w.cells + " // " + w.under);
    ok(`${id}: …and that charging figure is its own Stats' charging spend`, Math.abs(own[id].cost - own[id].statsCost) < 0.005, JSON.stringify(own[id]));
  }
  await toStats();
  const opened = await statRows();
  eq("opening the trips changes no figure on Stats", JSON.stringify(opened), JSON.stringify(fresh));
  /* the total adds raw figures, then formats; planned and zero-kWh charges are not sessions */
  const mk = (id, name, charges) => ({ ...FIXTURE, id, name, status: "planning", charges, log: { arrived: {}, arrivedAt: {}, rolled: {} } });
  const chg = (id, o) => ({ id, name: "St. Louis, MO", addr: "St. Louis, MO", lat: 38.627, lng: -90.1994, date: "2026-09-07", time: "12:30", kwh: 0.4, rate: 1, cost: 0.4, min: 5, stopId: "s-stl", ...o });
  const two = seed();
  two.trips = { "t-a": mk("t-a", "Alpha Run", [chg("a1", {}), chg("a2", { planned: true, kwh: 50, cost: 20 }), chg("a3", { kwh: 0, cost: 9 })]), "t-b": mk("t-b", "Bravo Run", [chg("b1", {})]) };
  await bootWith(two, null);
  await page.waitForSelector("#page-trips.active");
  await toStats();
  const rr = await statRows(), ra = rr.find(r => r.id === "t-a"), rb = rr.find(r => r.id === "t-b"), rt = rr.find(r => r.id === "TOTAL");
  eq("a planned charge and a charge with no kWh are not sessions and add nothing to charging $ or kWh", [ra.cells.split(" | ")[2], ra.cells.split(" | ")[3], ra.under.split(" · ")[0]].join(" / "), "1 sessions / $0 charging / 0 kWh");
  eq("two rows of $0.40 each read $0 and $0, and the total reads $1: raw figures are added, then formatted", [ra.cells.split(" | ")[3], rb.cells.split(" | ")[3], rt.cells.split(" | ")[3], rt.under.split(" · ")[0]].join(" / "), "$0 charging / $0 charging / $1 charging / 1 kWh");
  eq("the total's miles, days and sessions are the rows' added up", rt.cells.split(" | ").slice(0, 3).join(" | "), [(num2(ra, 0) + num2(rb, 0)).toLocaleString() + " mi", (num2(ra, 1) + num2(rb, 1)) + " days", (num2(ra, 2) + num2(rb, 2)) + " sessions"].join(" | "));
  eq("the total row is named All trips", rt.name, "All trips");
  /* no trips */
  await bootWith({ trips: {}, meta: { touched: {}, stamped: true, sfSeededV1: true, carmelSeededV1: true } }, null);
  await page.waitForSelector("#page-trips.active");
  await toStats();
  eq("with no trips Stats says so and draws no total", await page.evaluate(() => document.getElementById("allStats").innerText.trim() + " / " + document.querySelectorAll("#allStats .asrow, #allStats .ascard").length), "No trips to add up yet. / 0");
  ok("no console errors on Stats", errors.length === 0, errors.join(" | "));
  });

  /* ---- (ai) the trip card's end date (v30) ----
     Board ruling, Dec 12 2026: a finished trip with no end date shows the day of its last arrival on its card,
     when that day is on or after the depart date. The day is read from the stored local time as written, never
     as an instant, so it is the same in every time zone. Display only. */
  section("(ai) the trip card's end date", async () => {
  errors.length = 0;
  const cardDates = async (over, log) => {
    const st = seed();
    st.trips["t-fixture"] = { ...FIXTURE, status: "live", endDate: "", ...over, log: { arrived: {}, arrivedAt: {}, rolled: {}, ...log } };
    await bootWith(st, null);
    await page.waitForSelector("#page-trips.active");
    return page.evaluate(() => document.querySelector('.trcard[data-trip="t-fixture"] .tdt').textContent.trim());
  };
  const done = { "s-stl": true, "s-kc": true };
  eq("fixture: the trip leaves Sept 7 2026 and its last stop is s-kc", FIXTURE.departDate + " " + FIXTURE.stops[FIXTURE.stops.length - 1].id, "2026-09-07 s-kc");
  eq("finished, no end date, last arrival two days on: the card ends on that day", await cardDates({}, { arrived: done, arrivedAt: { "s-kc": "2026-09-09T21:40" } }), "Sept 7 – Sept 9, 2026");
  for (const w of [390, 1194]) { await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 }); await page.waitForTimeout(250); await shot(page, `w${w}-21-card-end-date.png`);
    ok(`${w} the date line stays on one line above the figures, with no horizontal scroll`, await page.evaluate(() => { const c = document.querySelector('.trcard[data-trip="t-fixture"]'), d = c.querySelector(".tdt"), s = c.querySelector(".tst");
      return d.getClientRects().length === 1 && d.getBoundingClientRect().bottom <= s.getBoundingClientRect().top + 0.5 && document.documentElement.scrollWidth <= document.documentElement.clientWidth; })); }
  await page.setViewportSize({ width: 390, height: 844 });
  eq("an arrival on the depart date itself counts", await cardDates({}, { arrived: done, arrivedAt: { "s-kc": "2026-09-07T10:00" } }), "Sept 7 – Sept 7, 2026");
  eq("a last arrival dated before departure shows no end", await cardDates({}, { arrived: done, arrivedAt: { "s-kc": "2026-09-05T10:00" } }), "Sept 7 – …");
  eq("finished with no arrival time shows no end", await cardDates({}, { arrived: done }), "Sept 7 – …");
  eq("a trip that is not finished shows no end, even with an earlier stop's time stored", await cardDates({}, { arrived: { "s-stl": true }, arrivedAt: { "s-stl": "2026-09-07T16:00" } }), "Sept 7 – …");
  /* a trip of one stop is never finished, whatever old arrival data that stop carries */
  eq("a one-stop trip shows no end, even when its only stop carries an arrival time", await cardDates({ stops: [FIXTURE.stops[0]], charges: [] }, { arrived: { "s-chi": true }, arrivedAt: { "s-chi": "2026-09-09T21:40" } }), "Sept 7 – …");
  eq("a time late at night is that same day", await cardDates({}, { arrived: done, arrivedAt: { "s-kc": "2026-09-09T23:30" } }), "Sept 7 – Sept 9, 2026");
  eq("a time just after midnight is that same day", await cardDates({}, { arrived: done, arrivedAt: { "s-kc": "2026-09-09T00:30" } }), "Sept 7 – Sept 9, 2026");
  eq("a trip that has an end date keeps it, whatever its arrival time says", await cardDates({ endDate: "2026-09-12" }, { arrived: done, arrivedAt: { "s-kc": "2026-09-09T21:40" } }), "Sept 7 – Sept 12, 2026");
  eq("a trip with no depart date still says so", await cardDates({ departDate: "" }, { arrived: done, arrivedAt: { "s-kc": "2026-09-09T21:40" } }), "No dates yet");
  /* the seeded trips: SF has no end date and an arrival time for its last stop; Carmel has an end date */
  await bootWith(null, null);
  await toTrips();
  const seeded = await page.evaluate(() => { const o = {}; ["sf-2026", "carmel-2026"].forEach(id => { const t = state.trips[id], st = t.stops.filter(s => !s.retired), last = st[st.length - 1];
    o[id] = { card: document.querySelector('.trcard[data-trip="' + id + '"] .tdt').textContent.trim(), end: t.endDate, at: t.log.arrivedAt[last.id] || "", depart: t.departDate, stored: JSON.stringify(t) }; }); return o; });
  const fmt = d => { const [y, m, dd] = d.split("-").map(Number); return ["Jan", "Feb", "Mar", "Apr", "May", "June", "July", "Aug", "Sept", "Oct", "Nov", "Dec"][m - 1] + " " + dd; };
  ok("sf-2026 fixture: no end date, and an arrival time for the last stop on or after the depart date", seeded["sf-2026"].end === "" && seeded["sf-2026"].at.slice(0, 10) >= seeded["sf-2026"].depart, JSON.stringify([seeded["sf-2026"].end, seeded["sf-2026"].at]));
  eq("sf-2026: the card ends on the day of its last arrival, built here from the stored time", seeded["sf-2026"].card, fmt(seeded["sf-2026"].depart) + " – " + fmt(seeded["sf-2026"].at.slice(0, 10)) + ", " + seeded["sf-2026"].at.slice(0, 4));
  eq("carmel-2026: its own end date is what the card shows", seeded["carmel-2026"].card, fmt(seeded["carmel-2026"].depart) + " – " + fmt(seeded["carmel-2026"].end) + ", " + seeded["carmel-2026"].end.slice(0, 4));
  eq("drawing the cards stored nothing: sf-2026 still has no end date", await page.evaluate(() => JSON.parse(localStorage.getItem("mileMarker_v1")).trips["sf-2026"].endDate), "");
  ok("no console errors on the trip card's end date", errors.length === 0, errors.join(" | "));
  });

  /* ---- (w) the Carmel road line (v11): in the seed for a fresh install, patched once onto a trip seeded earlier ---- */
  section("(w) Carmel road line and road miles", async () => {
  errors.length = 0;
  /* the trip as v9/v10 left it on the phone: adopted (own id, seed marker), 120-mile estimates, no route, a rolled stamp */
  const preV11 = over => page.evaluate(over => {
    const t = IMPORT_CARMEL();
    t.id = "tphone1";
    t.stops.forEach(x => { delete x.route; if (x.id !== "home") { x.mi = 120; x.miSrc = "est"; } });
    t.log = { arrived: {}, arrivedAt: {}, rolled: { carmel: "2026-11-28T12:57" } };
    t.status = "live";
    (over || []).forEach(([id, k, v]) => { t.stops.find(x => x.id === id)[k] = v; });
    return t;
  }, over);
  const tripJSON = id => page.evaluate(id => JSON.stringify(JSON.parse(localStorage.getItem("mileMarker_v1")).trips[id]), id);
  const legs = t => t.stops.slice(1).map(x => [x.id, x.mi, x.miSrc, (x.route || []).length].join(":")).join(" ");
  const SEEDED = { touched: {}, stamped: true, sfSeededV1: true, carmelSeededV1: true, carmelHomeLegV1: true };   /* carmelHomeLegV1: these scenarios predate the drive home (v20) */
  let phone = await preV11();
  const phoneBefore = JSON.parse(JSON.stringify(phone));
  await bootWith({ trips: { tphone1: phone }, meta: SEEDED }, "tphone1");
  await page.waitForTimeout(250);
  let wSt = await lsState(), wT = wSt.trips.tphone1;
  const want = await page.evaluate(() => ({ down: JSON.stringify(CARMEL_ROUTE_DOWN), back: JSON.stringify(CARMEL_ROUTE_BACK), mi: CARMEL_MI }));
  eq("a trip seeded before v11 gains both routes and 123 road miles each way", legs(wT), "carmel:123:osrm:32 home-return:123:osrm:32");
  ok("…the routes are the seed's two lines, down and back", JSON.stringify(wT.stops[1].route) === want.down && JSON.stringify(wT.stops[2].route) === want.back);
  eq("…the trip total reads 246", await page.evaluate(() => RT.TOTAL + " " + document.getElementById("tripProg").innerText.includes("246 mi")), "246 true");
  eq("…its rolled stamp, log, expenses, dates, name, id and seed marker are untouched",
    JSON.stringify([wT.log, wT.expenses, wT.departDate, wT.endDate, wT.name, wT.id, wT.seed, wT.status, wT.stops[0]]),
    JSON.stringify([phoneBefore.log, phoneBefore.expenses, phoneBefore.departDate, phoneBefore.endDate, phoneBefore.name, phoneBefore.id, phoneBefore.seed, phoneBefore.status, phoneBefore.stops[0]]));
  const keepKeys = x => { const o = { ...x }; delete o.route; delete o.mi; delete o.miSrc; return JSON.stringify(o); };
  eq("…and nothing else on the two patched stops changed", keepKeys(wT.stops[1]) + keepKeys(wT.stops[2]), keepKeys(phoneBefore.stops[1]) + keepKeys(phoneBefore.stops[2]));
  eq("…the active trip is still the phone's trip and the patch is recorded", (await page.evaluate(() => localStorage.getItem("mileMarkerActive"))) + " " + wSt.meta.carmelRouteV1, "tphone1 true");
  const afterFirst = await tripJSON("tphone1");
  await page.reload(); await page.waitForSelector("#page-trip.active"); await page.waitForTimeout(250);
  ok("a second load changes nothing on the trip", (await tripJSON("tphone1")) === afterFirst);
  /* a hand-edited mile value and an existing route both survive; the estimate beside them is still replaced */
  phone = await preV11([["carmel", "mi", 131], ["carmel", "miSrc", "manual"], ["home-return", "route", [[36.9, -121.9], [37.3, -122.0]]]]);
  await bootWith({ trips: { tphone1: phone }, meta: SEEDED }, "tphone1");
  wT = (await lsState()).trips.tphone1;
  eq("a hand-edited mile value survives the patch and still gains its route", legs(wT).split(" ")[0], "carmel:131:manual:32");
  eq("a stop that already has a route keeps it, and its estimate becomes road miles", legs(wT).split(" ")[1] + " " + JSON.stringify(wT.stops[2].route), "home-return:123:osrm:2 [[36.9,-121.9],[37.3,-122]]");
  /* the patch runs once: with the flag set an old-shaped trip is left alone */
  phone = await preV11();
  await bootWith({ trips: { tphone1: phone }, meta: { ...SEEDED, carmelRouteV1: true } }, "tphone1");
  eq("with the flag set the patch does not run again", legs((await lsState()).trips.tphone1), "carmel:120:est:0 home-return:120:est:0");
  /* only the seeded Carmel trip: a trip of the user's own with a stop called "carmel" is not patched */
  phone = await preV11();
  delete phone.seed; phone.id = "tmine"; phone.name = "Big Sur";
  await bootWith({ trips: { tmine: phone }, meta: SEEDED }, "tmine");
  wSt = await lsState();
  eq("a trip without the seed marker is not patched, and the flag is still set", legs(wSt.trips.tmine) + " " + wSt.meta.carmelRouteV1, "carmel:120:est:0 home-return:120:est:0 true");
  /* a fresh install gets it all from the seed */
  await bootWith(null, null);
  await page.evaluate(() => openTrip("carmel-2026"));
  await page.waitForTimeout(300);
  wSt = await lsState();
  const fresh = await page.evaluate(() => ({ total: RT.TOTAL, wp: RT.WP.length, perLeg: [RT.STOPW[1] - RT.STOPW[0] - 1, RT.STOPW[2] - RT.STOPW[1] - 1].join(","),
    badges: [...document.querySelectorAll("#page-trip .tripstop .sptag")].map(b => b.textContent).join(","), own: T().stops[1].route !== CARMEL_ROUTE_DOWN,
    head: document.getElementById("page-trip").innerText.includes("246 mi") }));
  eq("fresh install: Carmel shows 246 road miles with the road badge and the patch flag set", [fresh.total, fresh.head, fresh.badges, wSt.meta.carmelRouteV1].join(" "), "246 true road,road true");
  ok("…and each leg draws a road line of more than two points", fresh.perLeg.split(",").every(n => +n > 2) && fresh.wp > 40, fresh.perLeg + " / " + fresh.wp);
  eq("…stored on the trip: 32 points a leg, copied from the seed", legs(wSt.trips["carmel-2026"]) + " " + fresh.own, "carmel:123:osrm:32 home-return:123:osrm:32 true");
  for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    await page.evaluate(() => { document.getElementById("scroll").scrollTop = 0; });
    await page.waitForTimeout(500);
    await shot(page, `w${w}-10-carmel-road.png`);
    await noTilde(`${w} Carmel with its road line`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  ok("no console errors on the Carmel road line", errors.length === 0, errors.join(" | "));
  });

  /* ---- (x) the trip map opens fitted to the route (v12) ----
     HOME is a scale + translate on the zoom layer: every stop and route point inside the visible box
     with room for pins and labels. Reset returns to it. proj(), the route model and the stored trip
     are not involved. */
  section("(x) trip map opens fitted to the route", async () => {
  errors.length = 0;
  await bootWith(null, null);
  /* the visible box in map units, and how the route sits in it */
  const mapView = () => page.evaluate(() => {
    const b = vb(), v = { x: (b.x - Z.tx) / Z.s, y: (b.y - Z.ty) / Z.s, w: b.w / Z.s, h: b.h / Z.s };
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    RT.PTS.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    const inBox = p => p.x >= v.x && p.x <= v.x + v.w && p.y >= v.y && p.y <= v.y + v.h;
    const stopPts = RT.stops.map((st, k) => RT.PTS[RT.STOPW[k]]);
    const base = document.querySelector("#routeG .rt-base"), abbr = document.querySelector("#mapAbbr text");
    return { z: [Z.s, Z.tx, Z.ty].map(n => +n.toFixed(2)).join(" "), s: Z.s, home: atHome(), pts: RT.PTS.length,
      allIn: RT.PTS.every(inBox), stopsIn: stopPts.every(inBox),
      margin: Math.min(...stopPts.map(p => Math.min(p.x - v.x, v.x + v.w - p.x, p.y - v.y, v.y + v.h - p.y) * Z.s)),
      span: Math.max(x1 - x0, y1 - y0) * Z.s / Math.min(b.w, b.h),
      off: Math.max(Math.abs(v.x + v.w / 2 - (x0 + x1) / 2), Math.abs(v.y + v.h / 2 - (y0 + y1) / 2)) * Z.s,
      reset: document.getElementById("mapReset").classList.contains("show"), zoomedCls: document.getElementById("tripSvg").classList.contains("zoomed"),
      lineOnScreen: base ? +(parseFloat(getComputedStyle(base).strokeWidth) * Z.s).toFixed(2) : null,
      abbr: abbr.getAttribute("transform").replace(/.*scale\(([^)]+)\).*/, "$1") + " vs " + (1 / Z.s).toFixed(4) };
  });
  const openFits = {};
  for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    await page.evaluate(() => { openTrip("sf-2026"); document.getElementById("scroll").scrollTop = 0; });
    await page.waitForTimeout(500);
    const sv = await mapView();
    ok(`${w} sf-2026: opens with every stop and route point in view`, sv.allIn && sv.stopsIn && sv.home, JSON.stringify(sv));
    ok(`${w} sf-2026: fitted to its cross-country route — it spans the map's shorter side, zoom ${sv.s.toFixed(3)}`, sv.span > 0.9 && sv.s >= 1 && sv.s < 1.2, JSON.stringify(sv));
    ok(`${w} sf-2026: no Reset button on the opening view`, sv.reset === false && sv.zoomedCls === false);
    await shot(page, `w${w}-11-map-sf.png`);
    await page.evaluate(() => { openTrip("carmel-2026"); document.getElementById("scroll").scrollTop = 0; });
    await page.waitForTimeout(500);
    const cv = await mapView();
    openFits[w] = cv;
    ok(`${w} Carmel: the opening view contains every stop and all ${cv.pts} route points`, cv.allIn && cv.stopsIn && cv.pts > 40, JSON.stringify(cv));
    ok(`${w} Carmel: the route spans most of the map's shorter side (${Math.round(cv.span * 100)}%)`, cv.span > 0.6 && cv.span <= 1, JSON.stringify(cv));
    ok(`${w} Carmel: every pin keeps room for its label (${cv.margin.toFixed(1)} map units from the edge)`, cv.margin >= 20, JSON.stringify(cv));
    ok(`${w} Carmel: the box of stops AND route points is centred in the view`, cv.off < 1, "off centre by " + cv.off.toFixed(2));
    ok(`${w} Carmel: opens zoomed well past the whole-US view, with no Reset button`, cv.s > 8 && cv.home && cv.reset === false && cv.zoomedCls === false, JSON.stringify(cv));
    eq(`${w} Carmel: the road line keeps its 2.6 weight on screen and the state labels their size`, cv.lineOnScreen + " / " + cv.abbr, "2.6 / " + (1 / cv.s).toFixed(4) + " vs " + (1 / cv.s).toFixed(4));
    await shot(page, `w${w}-11-map-carmel.png`);
    await noTilde(`${w} Carmel fitted map`);
    /* a live fix at Gilroy: the position dot and the driven line keep their size at the fitted zoom */
    const live = await page.evaluate(() => {
      tripPos = { lat: 37.0237, lng: -121.5631 }; updateTripMap();
      const dot = document.querySelector("#posG .dot"), done = document.querySelector("#routeG .rt-done"), b = vb();
      const m = /translate\(([-\d.]+)px,\s*([-\d.]+)px\)/.exec(document.getElementById("posG").style.transform), v = { x: (b.x - Z.tx) / Z.s, y: (b.y - Z.ty) / Z.s, w: b.w / Z.s, h: b.h / Z.s };
      return { dotScale: dot.getAttribute("transform"), want: "scale(" + (1 / Z.s).toFixed(4) + ")", op: document.getElementById("posG").getAttribute("opacity"),
        inView: !!m && +m[1] > v.x && +m[1] < v.x + v.w && +m[2] > v.y && +m[2] < v.y + v.h,
        doneOnScreen: +(parseFloat(getComputedStyle(done).strokeWidth) * Z.s).toFixed(2) };
    });
    eq(`${w} Carmel: the live dot is in view at its normal size and the driven line keeps its 2.8 weight`, [live.dotScale, live.op, live.inView, live.doneOnScreen].join(" "), [live.want, "1", true, 2.8].join(" "));
    await page.waitForTimeout(250);
    await shot(page, `w${w}-11-map-carmel-live.png`);
    await page.evaluate(() => { tripPos = null; updateTripMap(); });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => { openTrip("carmel-2026"); document.getElementById("scroll").scrollTop = 0; });
  await page.waitForTimeout(400);
  const homeZ = (await mapView()).z;
  /* one finger on the opening view scrolls the page, it does not pan the map */
  const drag = dx => page.evaluate(dx => {
    const svg = document.getElementById("tripSvg"), r = svg.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const ev = (type, px, id) => svg.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: "touch", clientX: px, clientY: y, bubbles: true, isPrimary: true }));
    const tx0 = Z.tx;
    ev("pointerdown", x, 1); ev("pointermove", x + dx / 2, 1); ev("pointermove", x + dx, 1);
    const moved = +(Z.tx - tx0).toFixed(2), unitsPerPx = vb().w / r.width;
    ev("pointerup", x + dx, 1); stopAnim();
    return { moved, want: +(dx * unitsPerPx).toFixed(2) };
  }, dx);
  let dr = await drag(40);
  eq("one finger on the opening view does not pan the map", dr.moved + " " + (await mapView()).z, "0 " + homeZ);
  /* pinch out from the middle: zooms about the fingers, and now the view is away from home */
  const pinched = await page.evaluate(() => {
    const svg = document.getElementById("tripSvg"), r = svg.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const ev = (type, px, id) => svg.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: "touch", clientX: px, clientY: y, bubbles: true }));
    const s0 = Z.s;
    ev("pointerdown", x - 20, 1); ev("pointerdown", x + 20, 2); ev("pointermove", x - 40, 1); ev("pointermove", x + 40, 2);
    const ratio = +(Z.s / s0).toFixed(2);
    ev("pointerup", x - 40, 1); ev("pointerup", x + 40, 2); stopAnim();
    return { ratio, max: +(ZMAX / s0).toFixed(1) };
  });
  let pv = await mapView();
  eq("a pinch doubles the zoom about the fingers, within five times the opening view", pinched.ratio + " of " + pinched.max, "2 of 5");
  ok("…and away from the opening view the Reset button shows", pv.reset && pv.zoomedCls && !pv.home, JSON.stringify(pv));
  dr = await drag(40);
  eq("…where one finger pans the map by the distance dragged", dr.moved, dr.want);
  /* Reset after a pan returns to the same fitted view */
  await page.locator("#mapReset").click();
  await page.waitForFunction(() => !Z.anim && !Z.raf, null, { timeout: 5000 });   /* the spring settles to the exact target; a fixed wait can read it a hair early */
  pv = await mapView();
  eq("Reset after a pinch and a pan returns to the opening view", pv.z + " " + pv.home + " " + pv.reset, homeZ + " true false");
  /* zooming OUT to the whole map is also away from home, and Reset comes back from there too */
  await page.evaluate(() => { stopAnim(); Z.s = 1; Z.tx = 0; Z.ty = 0; applyZoom(); });
  pv = await mapView();
  ok("zoomed out to the whole US: Reset shows", pv.reset && !pv.home, JSON.stringify(pv));
  await page.evaluate(() => resetMapZoom(false));
  eq("…and Reset returns to the fitted view, not the whole-US view", (await mapView()).z, homeZ);
  /* a re-render keeps a zoom the user made; on the opening view it stays there */
  await page.evaluate(() => { Z.s = HOME.s * 2; const t = clampZ(Z.s, Z.tx, Z.ty); Z.tx = t.tx; Z.ty = t.ty; applyZoom(); });
  const userZ = (await mapView()).z;
  await page.evaluate(() => renderAll());
  eq("a re-render does not undo the user's zoom", (await mapView()).z, userZ);
  /* a different trip opens on its own fit, even from a zoomed view */
  await page.evaluate(() => openTrip("sf-2026"));
  await page.waitForTimeout(300);
  pv = await mapView();
  ok("opening another trip from a zoomed view fits that trip", pv.home && pv.allIn && pv.s < 1.2, JSON.stringify(pv));
  /* fewer than two stops: today's whole-map view */
  const few = await page.evaluate(() => {
    const mk = (id, stops) => { state.trips[id] = normalizeTrip({ id, name: id, status: "planning", departDate: "2026-12-05", endDate: "", stops }); };
    mk("t-none", []); mk("t-one", [{ id: "only", name: "Carmel, CA", short: "Carmel", lat: 36.5, lng: -121.9, mi: 0 }]);
    const out = [];
    for (const id of ["t-none", "t-one"]) { openTrip(id); out.push([Z.s, Z.tx, Z.ty].join(",") + " " + atHome() + " " + document.getElementById("mapReset").classList.contains("show")); }
    delete state.trips["t-none"]; delete state.trips["t-one"]; openTrip("sf-2026"); save(state);
    return out.join(" | ");
  });
  eq("a trip with no stops, or one stop, keeps the whole-map view", few, "1,0,0 true false | 1,0,0 true false");
  ok("no console errors on the fitted map", errors.length === 0, errors.join(" | "));
  });

  /* ---- (y) Carmel charging sessions (v13): one line per session in CARMEL_CHARGES, delivered to a trip already seeded ---- */
  section("(y) Carmel charging sessions", async () => {
  errors.length = 0;
  ALL_FLAGS = { touched: {}, stamped: true, sfSeededV1: true, carmelSeededV1: true, carmelRouteV1: true, carmelHomeLegV1: true };
  /* the trip as v12 left it on the phone: adopted (own id, seed marker), road line, a rolled stamp, no charges */
  const v12Phone = over => page.evaluate(over => {
    const t = IMPORT_CARMEL();
    t.id = "tphone1"; t.charges = []; t.log = { arrived: {}, arrivedAt: {}, rolled: { carmel: "2026-11-28T12:57" } }; t.status = "live";
    Object.assign(t, over || {});
    return t;
  }, over);
  const seedRow = await page.evaluate(() => JSON.stringify(CARMEL_CHARGES[0]));
  eq("the seed list's first session is Gilroy, in the SF charges' shape", seedRow,
    JSON.stringify({ id: "chg-001", name: "Gilroy, CA – Arroyo Cir", addr: "8155 Arroyo Cir, Gilroy, CA 95020", lat: 37.026, lng: -121.564, date: "2026-11-28", time: "14:49", kwh: 40.64, rate: 0.49, cost: 19.91, min: 23 }));
  let yPhone = await v12Phone();
  const yBefore = JSON.parse(JSON.stringify(yPhone));
  await bootWith({ trips: { tphone1: yPhone }, meta: ALL_FLAGS }, "tphone1");
  await page.waitForTimeout(250);
  await page.reload(); await page.waitForSelector("#page-trip.active"); await page.waitForTimeout(250);
  let ySt = await lsState(), yT = ySt.trips.tphone1;
  eq("the phone-shaped trip has exactly one Gilroy charge after two loads", yT.charges.filter(c => c.id === "chg-001").map(c => c.id + ":" + c.name).join(" | "), "chg-001:Gilroy, CA – Arroyo Cir");
  eq("…and it is the seed list's row, field for field", JSON.stringify(yT.charges.find(c => c.id === "chg-001")), seedRow);
  eq("…stamps, stops, miles, routes, expenses, dates, id and seed marker are untouched",
    JSON.stringify([yT.log, yT.stops, yT.expenses, yT.departDate, yT.endDate, yT.id, yT.seed, yT.name]),
    JSON.stringify([yBefore.log, yBefore.stops, yBefore.expenses, yBefore.departDate, yBefore.endDate, yBefore.id, yBefore.seed, yBefore.name]));
  eq("…the active trip is unchanged", await page.evaluate(() => localStorage.getItem("mileMarkerActive")), "tphone1");
  const dayOne = () => page.evaluate(() => {
    const d = dayStats(1), ts = tripStats(), tiles = [...document.querySelectorAll("#tripProg .tptiles > div")].map(e => e.innerText.replace(/\s+/g, " ").trim());
    document.getElementById("nav-spend").click();
    const rows = T().spend.entries.filter(e => e.cat === "charging" && e.day === 1);
    const out = { n: d ? d.ch.length : 0, min: d ? d.chMin : null, cost: d ? d.cost : null, kwh: d ? d.kwh : null, longest: d && d.longest !== null ? Math.round(d.longest) : null,
      tripCost: +ts.cost.toFixed(2), tripKwh: +ts.kwh.toFixed(2), days: ts.days.map(r => r.d).join(","),
      row: document.querySelector("#chgRow .chgh").innerText.replace(/\s+/g, " ").trim(), tile: tiles.find(x => /Charging/.test(x)) || "", pos: Math.round(chargeLoc(T().charges.find(c => c.id === "chg-001")).miles),
      prog: document.getElementById("tripProg").innerText.replace(/\s+/g, " "),
      spend: rows.map(e => [e.id, e.amount, e.day, e.stopId, e.kwh, e.planned].join(":")).join(" | "), allRows: T().spend.entries.filter(e => !/^(exp-carmel-|chg-)/.test(e.id)).map(e => e.id).sort().join(","),
      day1: document.querySelector('#spendDays .spday[data-day="1"] .dayh b').textContent };
    document.getElementById("nav-trip").click();
    return out;
  });
  let y1 = await dayOne();
  eq("Stats, Day 1: one charging stop, 23 min, $19.91, 40.64 kWh", [y1.n, y1.min, y1.cost, y1.kwh].join(" "), "1 23 19.91 40.64");
  eq("…the trip totals are the list's three sessions: $49.15 and 98.39 kWh", y1.tripCost + " " + y1.tripKwh, "49.15 98.39");
  ok("…the charging row reads 3 stops · 98.4 kWh · $49.15", /Charging · 3 stops · 98\.4 kWh · \$49\.15/.test(y1.row), y1.row);
  ok("…the Trip progress tile reads 57m over 3 stops", /57m/.test(y1.tile) && /3 stops/.test(y1.tile), y1.tile);
  eq("Spend: one charging row from the Gilroy session, on Day 1 at Carmel, and no separate spend row beside the seeded ones", y1.spend + " / " + y1.allRows, "chg-001:19.91:1:carmel:40.64:false / ");
  eq("…Day 1 totals the hotel, the charge and the dinner", y1.day1, "$963");
  /* the session sits on the way DOWN (Day 1), not on the way home that shares its road */
  ok("the Day 1 session sits about 78 miles in, on the way down — progress does not jump to the drive home", y1.pos > 70 && y1.pos < 85 && y1.longest > 70 && y1.longest < 85, JSON.stringify([y1.pos, y1.longest]));
  const legs2 = await page.evaluate(() => {
    const c = T().charges[0], at = date => { const l = chargeLoc({ ...c, date }); return l.leg + ":" + Math.round(l.miles); };
    const raw = locate({ lat: +c.lat, lng: +c.lng });
    return { d1: at("2026-11-28"), d3: at("2026-11-30"), rest: at("2026-11-29") === raw.leg + ":" + Math.round(raw.miles), undated: chargeLoc({ ...c, date: "" }).miles === raw.miles };
  });
  eq("the same charger dated Day 3 resolves to the drive home; a rest-day or undated session keeps the nearest point", [legs2.d1, legs2.d3, legs2.rest, legs2.undated].join(" "), "0:78 1:168 true true");
  /* the next session is a one-line addition to the list */
  const nextLine = await page.evaluate(() => {
    const n = () => T().charges.filter(c => c.id === "chg-099").length;
    CARMEL_CHARGES.push({ id: "chg-099", name: "Test, CA – Next St", addr: "1 Next St, Test, CA 95020", lat: 37.026, lng: -121.564, date: "2026-11-30", time: "12:10", kwh: 30, rate: 0.5, cost: 15, min: 18 });
    const first = syncCarmelCharges(), a = n(), second = syncCarmelCharges(), b = n();
    buildRoute(); const home = Math.round(chargeLoc(T().charges.find(c => c.id === "chg-099")).miles);
    CARMEL_CHARGES.pop(); T().charges = T().charges.filter(c => c.id !== "chg-099"); buildRoute(); save(state);
    return [first, a, second, b, home].join(" ");
  });
  eq("a new line in the list reaches the trip once, and lands on the drive home", nextLine, "1 1 0 1 168");
  /* an existing row with that id is never replaced; other charges and other trips are left alone */
  yPhone = await v12Phone({ charges: [{ id: "chg-001", name: "Edited by hand", addr: "x", lat: 37.0, lng: -121.5, date: "2026-11-28", time: "15:00", kwh: 1, rate: 1, cost: 1, min: 1, retired: true },
    { id: "chg-local", name: "Logged on the phone", addr: "y", lat: 36.9, lng: -121.55, date: "2026-11-28", time: "16:00", kwh: 5, rate: 0.4, cost: 2, min: 6 }] });
  const mine = await v12Phone({ id: "tmine", name: "Big Sur", seed: undefined });
  await bootWith({ trips: { tphone1: yPhone, tmine: mine }, meta: ALL_FLAGS }, "tphone1");
  ySt = await lsState();
  eq("a row already holding the id is left as it is, and a phone-logged charge is kept", ySt.trips.tphone1.charges.filter(c => c.id === "chg-001" || c.id === "chg-local").map(c => c.id + ":" + c.name + ":" + !!c.retired).join(" | "), "chg-001:Edited by hand:true | chg-local:Logged on the phone:false");
  eq("a trip without the seed marker gets no charge", ySt.trips.tmine.charges.length, 0);
  /* a fresh install shows the same */
  await bootWith(null, null);
  await page.evaluate(() => openTrip("carmel-2026"));
  await page.waitForTimeout(300);
  y1 = await dayOne();
  eq("fresh install: the same Day 1 — one stop, 23 min, $19.91, one Spend row, about 78 miles in",
    [y1.n, y1.min, y1.cost, y1.spend, y1.pos > 70 && y1.pos < 85].join(" "), "1 23 19.91 chg-001:19.91:1:carmel:40.64:false true");
  eq("…and the stored trip holds the list's three charges, once each", (await lsState()).trips["carmel-2026"].charges.map(c => c.id).join(","), "chg-001,chg-002,chg-003");
  /* a one-way trip is untouched by the day rule: every SF session sits where the nearest point puts it */
  const sfSame = await page.evaluate(() => { openTrip("sf-2026"); const diff = T().charges.filter(c => !c.planned && c.date && isFinite(+c.lat)).filter(c => chargeLoc(c).miles !== locate({ lat: +c.lat, lng: +c.lng }).miles).map(c => c.id); return T().charges.length + " sessions, moved: " + (diff.join(",") || "none"); });
  ok("sf-2026: no session moves under the day rule", /moved: none$/.test(sfSame), sfSame);
  for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    await page.evaluate(() => { openTrip("carmel-2026"); document.getElementById("scroll").scrollTop = 0; });
    await page.waitForTimeout(500);
    await shot(page, `w${w}-12-carmel-charge.png`);
    await noTilde(`${w} Carmel with its charge`);
    await onDay(1, () => { document.getElementById("nav-spend").click(); document.querySelector('#spendDays .spday[data-day="1"]').scrollIntoView({ block: "start" }); });
    await page.waitForTimeout(300);
    await shot(page, `w${w}-12-carmel-charge-spend.png`);
    await page.evaluate(() => document.getElementById("nav-trip").click());
  }
  await page.setViewportSize({ width: 390, height: 844 });
  ok("no console errors on the Carmel charges", errors.length === 0, errors.join(" | "));
  });

  /* ---- (z) Carmel receipts (v14, v15): one line per receipt in CARMEL_EXPENSES, delivered to a trip already seeded.
     Every assertion names the receipt it is about, so the next line in the list moves none of them. ---- */
  section("(z) Carmel receipts", async () => {
  errors.length = 0;
  const DINNER = "exp-carmel-dinner-1128", BREAKFAST = "exp-carmel-breakfast-1129", FLAHERTYS = "exp-carmel-flahertys-1129", ANTON = "exp-carmel-antonmichel-1129", SAFEWAY = "exp-carmel-safeway-1129", WAVE = "exp-carmel-wavestreet-1130";
  const hotelSpendRow = { id: "exp-carmel-hotel", amount: 768.52, cat: "hotel", note: "Carmel River Inn & Cottages · booked Orbitz", day: 1, ts: 1795824000000, planned: false, billsLater: false, auto: true, stopId: "carmel" };
  /* the trip as v13 left it on the phone: adopted, road line, a rolled stamp, the Gilroy charge, the hotel receipt and its Spend row — no later receipt */
  const v13Phone = (extraRows, over) => page.evaluate(({ extraRows, over, hotelSpendRow }) => {
    const t = IMPORT_CARMEL();
    t.id = "tphone1"; t.log = { arrived: {}, arrivedAt: {}, rolled: { carmel: "2026-11-28T12:57" } }; t.status = "live";
    t.expenses = t.expenses.filter(x => x.id === "exp-carmel-hotel");
    t.spend.entries = [hotelSpendRow].concat(extraRows || []);
    Object.assign(t, over || {});
    return t;
  }, { extraRows, over, hotelSpendRow });
  const receipts = JSON.parse(await page.evaluate(() => JSON.stringify(CARMEL_EXPENSES)));
  const line = id => JSON.stringify(receipts.find(x => x.id === id));
  eq("the receipt list opens with the hotel, then the dinner in the hotel row's shape, under Food", JSON.stringify(receipts.slice(0, 2)), JSON.stringify([
    { id: "exp-carmel-hotel", cat: "hotel", amount: 768.52, note: "Carmel River Inn & Cottages · booked Orbitz", date: "2026-11-28" },
    { id: DINNER, cat: "food", amount: 174.49, note: "Nicolas · dinner", date: "2026-11-28" }]));
  eq("the breakfast line: Food, $84.41, From Scratch · breakfast, Nov 29", line(BREAKFAST), JSON.stringify({ id: BREAKFAST, cat: "food", amount: 84.41, note: "From Scratch · breakfast", date: "2026-11-29" }));
  eq("the Flaherty's line: Food, $105.86 with the tip in it, Nov 29", line(FLAHERTYS), JSON.stringify({ id: FLAHERTYS, cat: "food", amount: 105.86, note: "Flaherty's · oysters and lunch", date: "2026-11-29" }));
  eq("the Anton & Michel line: Food, $223.54 with the tip in it, Nov 29", line(ANTON), JSON.stringify({ id: ANTON, cat: "food", amount: 223.54, note: "Anton & Michel · dinner", date: "2026-11-29" }));
  eq("the Safeway line: Groceries, $27.56, Nov 29", line(SAFEWAY), JSON.stringify({ id: SAFEWAY, cat: "groceries", amount: 27.56, note: "Safeway · Carmel", date: "2026-11-29" }));
  eq("the Wave Street line: Food, $69.90 with the tip in it, Nov 30", line(WAVE), JSON.stringify({ id: WAVE, cat: "food", amount: 69.9, note: "Wave Street Cafe · lunch, Monterey", date: "2026-11-30" }));
  /* what the list itself says a day should total, so a day's assertions follow the list instead of a typed sum */
  const listed = date => +receipts.filter(x => x.date === date).reduce((a, x) => a + x.amount, 0).toFixed(2);
  const listedFood = +receipts.filter(x => x.cat === "food").reduce((a, x) => a + x.amount, 0).toFixed(2);
  ok("every line has the same five fields, a known category and its own id", receipts.every(x => Object.keys(x).join(",") === "id,cat,amount,note,date" && ["hotel", "food", "groceries", "kane", "tolls", "parking", "misc"].includes(x.cat) && x.amount > 0 && /^\d{4}-\d\d-\d\d$/.test(x.date))
    && new Set(receipts.map(x => x.id)).size === receipts.length, JSON.stringify(receipts.map(x => x.id)));
  ok("…with no card number or other long digit run in the list", !/\d{7,}/.test(JSON.stringify(receipts)) && !/card|visa|amex|mastercard/i.test(JSON.stringify(receipts)), JSON.stringify(receipts));
  /* one receipt's Spend row, and the totals of the day it sits on */
  const spendOf = (id, day) => page.evaluate(({ id, day }) => {
    document.getElementById("nav-spend").click();
    const rows = T().spend.entries.filter(e => e.day === day && !e.planned), mine = T().spend.entries.filter(e => e.id === id), el = document.querySelector('#spendDays .sprow[data-id="' + id + '"]');
    const card = document.querySelector('#spendDays .spday[data-day="' + day + '"]');
    const out = { total: +rows.reduce((a, e) => a + e.amount, 0).toFixed(2), receiptsTotal: +rows.filter(e => e.cat !== "charging").reduce((a, e) => a + e.amount, 0).toFixed(2), header: card.querySelector(".dayh b").textContent, label: card.querySelector(".dayh small").textContent,
      row: mine.map(e => [e.id, e.amount, e.day, e.stopId, e.planned, e.auto].join(":")).join(" | "), cat: mine.map(e => e.cat).join(","),
      dom: document.querySelectorAll('#spendDays .sprow[data-id="' + id + '"]').length, inCard: !!el && el.closest(".spday").getAttribute("data-day"),
      text: el ? el.innerText.replace(/\s+/g, " ") : "", receipts: T().expenses.filter(x => x.id === id).length,
      others: T().spend.entries.filter(e => !/^(exp-carmel-|chg-)/.test(e.id)).map(e => [e.id, e.amount, e.day].join(":")).join(" | "),
      foodSum: +T().spend.entries.filter(e => e.cat === "food" && !e.planned).reduce((a, e) => a + e.amount, 0).toFixed(2), byCat: +(spendTotals().byCat.food || 0).toFixed(2),
      restStats: day === 2 ? dayStats(2) === null && isRestDay(2) : null };
    document.getElementById("nav-trip").click();
    return out;
  }, { id, day });
  let zPhone = await v13Phone();
  const zBefore = JSON.parse(JSON.stringify(zPhone));
  const day1Before = 768.52 + 19.91;   /* the hotel row and the Gilroy charge the phone already shows */
  await bootWith({ trips: { tphone1: zPhone }, meta: ALL_FLAGS }, "tphone1");
  await page.waitForTimeout(250);
  await page.reload(); await page.waitForSelector("#page-trip.active"); await page.waitForTimeout(250);
  let z1 = await spendOf(DINNER, 1), zSt = await lsState(), zT = zSt.trips.tphone1;
  eq("the phone-shaped trip has exactly one dinner receipt and one dinner row after two loads", [z1.receipts, z1.row, z1.dom].join(" / "), "1 / " + DINNER + ":174.49:1:carmel:false:true / 1");
  eq("Day 1's Spend total rises by exactly 174.49", (z1.total - day1Before).toFixed(2) + " " + z1.total + " " + z1.header, "174.49 962.92 $963");
  ok("…the row reads Nicolas · dinner at $174.49, counted under Food", /Nicolas · dinner/.test(z1.text) && /174\.49/.test(z1.text) && z1.cat === "food" && z1.byCat === z1.foodSum, z1.text + " / " + z1.cat + " / " + z1.byCat + " vs " + z1.foodSum);
  /* v15: the breakfast, dated Nov 29 — Day 2, the rest day at Carmel */
  const zb = await spendOf(BREAKFAST, 2);
  eq("the phone-shaped trip has exactly one breakfast receipt and one breakfast row after two loads, on Day 2 under Carmel",
    [zb.receipts, zb.row, zb.dom, zb.inCard, zb.label.replace(/^.* · /, "")].join(" / "), "1 / " + BREAKFAST + ":84.41:2:carmel:false:true / 1 / 2 / Carmel");
  eq("Day 2's Spend total is what the list holds for Nov 29, and Day 1 is still 962.92", zb.total + " / " + z1.total, listed("2026-11-29") + " / 962.92");
  ok("…the row reads From Scratch · breakfast at $84.41, counted under Food", /From Scratch · breakfast/.test(zb.text) && /84\.41/.test(zb.text) && zb.cat === "food" && zb.byCat === listedFood, zb.text + " / " + zb.cat + " / " + zb.byCat + " vs " + listedFood);
  /* v16: Flaherty's, dated Nov 29 — Day 2 again */
  const zfl = await spendOf(FLAHERTYS, 2);
  eq("the phone-shaped trip has exactly one Flaherty's receipt and one Flaherty's row after two loads, on Day 2 under Carmel",
    [zfl.receipts, zfl.row, zfl.dom, zfl.inCard, zfl.label.replace(/^.* · /, "")].join(" / "), "1 / " + FLAHERTYS + ":105.86:2:carmel:false:true / 1 / 2 / Carmel");
  eq("…and Day 2's Spend total is still what the list holds for Nov 29", zfl.total, listed("2026-11-29"));
  /* v17: Anton & Michel (Food) and Safeway (Groceries), both dated Nov 29 — Day 2 */
  const zan = await spendOf(ANTON, 2), zsw = await spendOf(SAFEWAY, 2);
  eq("the phone-shaped trip has exactly one Anton & Michel receipt and one row after two loads, on Day 2 under Carmel",
    [zan.receipts, zan.row, zan.dom, zan.inCard, zan.label.replace(/^.* · /, "")].join(" / "), "1 / " + ANTON + ":223.54:2:carmel:false:true / 1 / 2 / Carmel");
  eq("the phone-shaped trip has exactly one Safeway receipt and one row after two loads, on Day 2 under Carmel",
    [zsw.receipts, zsw.row, zsw.dom, zsw.inCard, zsw.label.replace(/^.* · /, "")].join(" / "), "1 / " + SAFEWAY + ":27.56:2:carmel:false:true / 1 / 2 / Carmel");
  eq("Day 2's Spend total is 441.37 (84.41 + 105.86 + 223.54 + 27.56)", zsw.total + " " + zsw.header, "441.37 $441");
  ok("…Anton & Michel reads with its ampersand intact at $223.54, under Food", /Anton & Michel · dinner/.test(zan.text) && !/&amp;/.test(zan.text) && /223\.54/.test(zan.text) && zan.cat === "food", zan.text + " / " + zan.cat);
  ok("…Safeway reads Safeway · Carmel at $27.56, under Groceries", /Safeway · Carmel/.test(zsw.text) && /27\.56/.test(zsw.text) && zsw.cat === "groceries", zsw.text + " / " + zsw.cat);
  eq("…Groceries totals the Safeway receipt and Food is untouched by it", (await page.evaluate(() => { const b = spendTotals().byCat; return +(b.groceries || 0).toFixed(2) + " " + +(b.food || 0).toFixed(2); })), "27.56 " + listedFood);
  /* v19: Wave Street Cafe, dated Nov 30 — Day 3, the drive home */
  const zwv = await spendOf(WAVE, 3);
  eq("the phone-shaped trip has exactly one Wave Street receipt and one row after two loads, on Day 3",
    [zwv.receipts, zwv.row, zwv.dom, zwv.inCard, zwv.label.replace(/^.* · /, "")].join(" / "), "1 / " + WAVE + ":69.9:3:home-return:false:true / 1 / 3 / Home");
  eq("Day 3's receipts total 69.90", zwv.receiptsTotal, 69.9);
  eq("…and Days 1 and 2 are unchanged: 963 and 441.37", [z1.total, z1.header, zsw.total, zsw.header].join(" "), "962.92 $963 441.37 $441");
  ok("…the row reads Wave Street Cafe · lunch, Monterey at $69.90, under Food", /Wave Street Cafe · lunch, Monterey/.test(zwv.text) && /69\.90/.test(zwv.text) && zwv.cat === "food", zwv.text + " / " + zwv.cat);
  ok("…the row reads Flaherty's · oysters and lunch at $105.86, apostrophe intact, counted under Food", /Flaherty's · oysters and lunch/.test(zfl.text) && /105\.86/.test(zfl.text) && zfl.cat === "food", zfl.text + " / " + zfl.cat);
  ok("…and a receipt does not turn the rest day into a driven day", zb.restStats === true);
  eq("…stamps, stops, charges, dates, id, seed marker and the hotel receipt are untouched",
    JSON.stringify([zT.log, zT.stops, zT.charges, zT.departDate, zT.endDate, zT.id, zT.seed, zT.name, zT.expenses[0], zT.spend.entries.find(e => e.id === "exp-carmel-hotel"), zT.spend.dismissed]),
    JSON.stringify([zBefore.log, zBefore.stops, zBefore.charges, zBefore.departDate, zBefore.endDate, zBefore.id, zBefore.seed, zBefore.name, zBefore.expenses[0], hotelSpendRow, {}]));
  eq("…and the active trip is unchanged", await page.evaluate(() => localStorage.getItem("mileMarkerActive")), "tphone1");
  /* a re-priced receipt (the pending charge posts with its tip): the row with that id takes the new amount, once */
  const repriced = await page.evaluate(id => {
    const L = CARMEL_EXPENSES.find(x => x.id === id), row = () => T().spend.entries.filter(e => e.id === id).map(e => e.amount).join(","), rec = () => T().expenses.filter(x => x.id === id).map(x => x.amount).join(",");
    L.amount = 201.37;
    const first = syncCarmelExpenses(), a = rec() + "/" + row(), second = syncCarmelExpenses(), b = rec() + "/" + row();
    /* a Spend row the user edited by hand keeps its amount; the receipt still follows the list */
    T().spend.entries.find(e => e.id === id).auto = false;
    L.amount = 210;
    const third = syncCarmelExpenses(), c = rec() + "/" + row();
    L.amount = 174.49;
    const t = T(); t.expenses.find(x => x.id === id).amount = 174.49; const e = t.spend.entries.find(x => x.id === id); e.amount = 174.49; e.auto = true; save(state);
    return [first, a, second, b, third, c].join(" ");
  }, DINNER);
  eq("a changed list amount updates the receipt and its Spend row once; a hand-edited Spend row keeps its own amount", repriced, "1 201.37/201.37 0 201.37/201.37 1 210/201.37");
  /* the next receipt is a one-line addition */
  const nextReceipt = await page.evaluate(() => {
    const n = () => T().expenses.filter(x => x.id === "exp-carmel-test-1130").length;
    CARMEL_EXPENSES.push({ id: "exp-carmel-test-1130", cat: "groceries", amount: 23.4, note: "Test market", date: "2026-11-30" });
    const first = syncCarmelExpenses(), a = n(), second = syncCarmelExpenses(), b = n();
    CARMEL_EXPENSES.pop(); const t = T(); t.expenses = t.expenses.filter(x => x.id !== "exp-carmel-test-1130"); save(state);
    return [first, a, second, b].join(" ");
  });
  eq("a new line in the list reaches the trip once", nextReceipt, "1 1 0 1");
  /* a hand-typed Food row for 174.49 on that day already covers the dinner: no second row */
  const hand = (amount, day, cat) => ({ id: "e-dinner", amount, cat: cat || "food", note: "Nicolas", day, stopId: "carmel", ts: 5, planned: false, billsLater: false });
  zPhone = await v13Phone([hand(174.49, 1)]);
  await bootWith({ trips: { tphone1: zPhone }, meta: ALL_FLAGS }, "tphone1");
  await page.waitForTimeout(250);
  await page.reload(); await page.waitForSelector("#page-trip.active"); await page.waitForTimeout(250);
  z1 = await spendOf(DINNER, 1); zSt = await lsState();
  eq("a hand-typed Food row for 174.49 on that day is not doubled: no seeded dinner row, the hand-typed one kept, the same Day 1 total",
    [z1.row, z1.dom, z1.others, z1.total, zSt.trips.tphone1.spend.dismissed[DINNER]].join(" / "), " / 0 / e-dinner:174.49:1 / 962.92 / true");
  /* near misses are not "already there": a different amount, another day, another category */
  const misses = [];
  for (const row of [hand(170, 1), hand(174.49, 2), hand(174.49, 1, "groceries")]) {
    zPhone = await v13Phone([row]);
    await bootWith({ trips: { tphone1: zPhone }, meta: ALL_FLAGS }, "tphone1");
    await page.waitForTimeout(200);
    z1 = await spendOf(DINNER, 1);
    misses.push(z1.dom + ":" + ((await lsState()).trips.tphone1.spend.dismissed[DINNER] === true));
  }
  eq("a hand-typed row with another amount, day or category does not block the dinner", misses.join(" "), "1:false 1:false 1:false");
  /* a dinner row the user deleted from Spend stays deleted; a trip without the marker gets nothing */
  zPhone = await v13Phone([], { });
  zPhone.expenses.push({ id: DINNER, cat: "food", amount: 174.49, note: "Nicolas · dinner", date: "2026-11-28" });
  zPhone.spend.dismissed[DINNER] = true;
  const zMine = await v13Phone([], { id: "tmine", name: "Big Sur", seed: undefined });
  await bootWith({ trips: { tphone1: zPhone, tmine: zMine }, meta: ALL_FLAGS }, "tphone1");
  await page.waitForTimeout(200);
  z1 = await spendOf(DINNER, 1); zSt = await lsState();
  eq("a dinner row deleted from Spend stays deleted", [z1.dom, z1.row, z1.receipts].join(" / "), "0 /  / 1");
  eq("a trip without the seed marker gets no receipt", zSt.trips.tmine.expenses.map(x => x.id).join(","), "exp-carmel-hotel");
  /* a fresh install shows the same */
  await bootWith(null, null);
  await page.evaluate(() => openTrip("carmel-2026"));
  await page.waitForTimeout(300);
  z1 = await spendOf(DINNER, 1);
  eq("fresh install: one dinner row on Day 1 at Carmel and the same Day 1 total", [z1.row, z1.dom, z1.total + " " + z1.header].join(" / "), DINNER + ":174.49:1:carmel:false:true / 1 / 962.92 $963");
  const zf = await spendOf(BREAKFAST, 2);
  eq("fresh install: one breakfast row on Day 2 at Carmel", [zf.row, zf.dom].join(" / "), BREAKFAST + ":84.41:2:carmel:false:true / 1");
  const zff = await spendOf(FLAHERTYS, 2);
  eq("fresh install: one Flaherty's row on Day 2 at Carmel", [zff.row, zff.dom].join(" / "), FLAHERTYS + ":105.86:2:carmel:false:true / 1");
  const zfa = await spendOf(ANTON, 2), zfs = await spendOf(SAFEWAY, 2);
  const zfw = await spendOf(WAVE, 3);
  eq("fresh install: one Wave Street row on Day 3, and Day 3 totals 69.90", [zfw.row, zfw.dom, zfw.receiptsTotal].join(" / "), WAVE + ":69.9:3:home-return:false:true / 1 / 69.9");
  eq("fresh install: one Anton & Michel row and one Safeway row on Day 2 at Carmel, and Day 2 totals 441.37",
    [zfa.row, zfa.dom, zfs.row, zfs.dom, zfs.total + " " + zfs.header].join(" / "), ANTON + ":223.54:2:carmel:false:true / 1 / " + SAFEWAY + ":27.56:2:carmel:false:true / 1 / 441.37 $441");
  for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    await page.evaluate(() => openTrip("carmel-2026"));
    await onDay(2, () => { document.getElementById("nav-spend").click(); document.getElementById("scroll").scrollTop = 0; });
    await page.waitForTimeout(300);
    await shot(page, `w${w}-13-carmel-receipts-spend.png`);
    await noTilde(`${w} Carmel Spend with its receipts`);
    await onDay(2, () => { document.querySelector('#spendDays .spday[data-day="1"]').scrollIntoView({ block: "start" }); });
    await page.waitForTimeout(250);
    await shot(page, `w${w}-13-carmel-receipts-day1.png`);
    await onDay(3, () => { renderSpend(); document.querySelector('#spendDays .spday[data-day="3"]').scrollIntoView({ block: "start" }); });
    await page.waitForTimeout(250);
    await shot(page, `w${w}-13-carmel-receipts-day3.png`);
    await page.evaluate(() => document.getElementById("nav-trip").click());
  }
  await page.setViewportSize({ width: 390, height: 844 });
  ok("no console errors on the Carmel receipts", errors.length === 0, errors.join(" | "));
  });

  /* ---- (aa) the v18 leave caption is gone (v21) ----
     Board ruling, Dec 11 2026: each later leg now sits on the card for the day it happened, so the
     "Leave <stop> · <date> · Day n" caption that explained the old placement was removed, and the section
     that asserted its text and dates was retired with it. What is left to prove is that it stays gone. */
  section("(aa) no leave caption", async () => {
  errors.length = 0;
  await bootWith(null, null);
  const capLeft = await page.evaluate(() => Object.keys(state.trips).map(id => { openTrip(id); return { id, caps: document.querySelectorAll(".leavecap").length, cards: document.querySelectorAll("#page-trip .tripstop").length }; }));
  ok("every seeded trip was opened and drew its stop cards", capLeft.length > 0 && capLeft.every(c => c.cards > 0), JSON.stringify(capLeft));
  ok("no trip draws a .leavecap element", capLeft.length > 0 && capLeft.every(c => c.caps === 0), JSON.stringify(capLeft));
  eq("leaveCaption() is no longer defined", await page.evaluate(() => typeof leaveCaption), "undefined");
  const appSrc = readFileSync(join(ROOT, "index.html"), "utf8");
  ok("the page source carries neither the class nor the function", appSrc.length > 0 && !/leavecap|leaveCaption/i.test(appSrc));
  ok("no console errors with the caption gone", errors.length === 0, errors.join(" | "));
  });

  /* ---- (ab) the drive home (v20): two more sessions and the home-leg times, delivered once ---- */
  section("(ab) Carmel drive home", async () => {
  errors.length = 0;
  const PRE_V20 = { touched: {}, stamped: true, sfSeededV1: true, carmelSeededV1: true, carmelRouteV1: true };
  /* the trip as v19 left it on the phone: Gilroy only, Day 1 stamps, and a Rolled stamp already tapped for the leg home */
  const v19Phone = over => page.evaluate(over => {
    const t = IMPORT_CARMEL();
    t.id = "tphone1"; t.status = "live";
    t.charges = t.charges.filter(c => c.id === "chg-001");
    t.log = { arrived: { home: true, carmel: true }, arrivedAt: { carmel: "2026-11-28T16:05" }, rolled: { carmel: "2026-11-28T12:57", "home-return": "2026-11-30T11:02" } };
    Object.assign(t, over || {});
    return t;
  }, over);
  const homeLeg = () => page.evaluate(() => {
    const t = T(), d1 = dayStats(1), d3 = dayStats(3), ts = tripStats();
    const cards = [...document.querySelectorAll("#page-trip .tripstop")].map(c => [...c.querySelectorAll(".rollrow > :not(.addtime)")].map(e => e.textContent.trim()).join("+")).join(" ; ");
    const row = document.querySelector("#chgRow .chgh").innerText.replace(/\s+/g, " ").trim();
    document.getElementById("nav-spend").click();
    const dayTotal = d => +t.spend.entries.filter(e => e.day === d && !e.planned).reduce((a, e) => a + e.amount, 0).toFixed(2);
    const out = { charges: t.charges.map(c => c.id + "@day" + dayForDate(parseYMD(c.date)) + "/leg" + chargeLoc(c).leg).join(" "),
      names: t.charges.map(c => c.name.split(",")[0]).join(","), totals: [realCharges().length, +ts.kwh.toFixed(2), +ts.cost.toFixed(2)].join(" "), row,
      status: tripStatus(t), home: [t.log.rolled["home-return"], t.log.arrivedAt["home-return"], t.log.arrived["home-return"]].join(" "),
      day1: [t.log.rolled.carmel, t.log.arrivedAt.carmel].join(" "),
      d3: d3 ? [fmtTime(d3.rolled), fmtTime(d3.arrived), d3.d2d, hm(d3.d2d), d3.chMin, Math.round(d3.chMin / d3.d2d * 100) + "%", d3.ch.length, Math.round(d3.drive)].join(" | ") : "none",
      d1: d1 ? [d1.rolled && fmtTime(d1.rolled), d1.arrived && fmtTime(d1.arrived)].join(" | ") : "none", d2: dayStats(2) === null,
      spend: [dayTotal(1), dayTotal(2), dayTotal(3)].join(" "), cards, flag: state.meta.carmelHomeLegV1,
      sane: [d3 && d3.d2d > 0, d3 && d3.drive > 0, d3 && d3.mph > 20 && d3.mph < 80, d3 && d3.longest > 0, ts.driveMin > 0].join(","), miles: Math.round(routePos()) + "/" + RT.TOTAL };
    document.getElementById("nav-trip").click();
    return out;
  });
  const seededSessions = await page.evaluate(() => JSON.stringify(CARMEL_CHARGES.slice(1)));
  eq("the list's two new sessions: Seaside and East Palo Alto, Nov 30, in the SF charges' shape", seededSessions, JSON.stringify([
    { id: "chg-002", name: "Seaside, CA – Fremont Blvd", addr: "1523 Fremont Blvd, Seaside, CA 93955", lat: 36.61, lng: -121.848, date: "2026-11-30", time: "14:58", kwh: 23.66, rate: 0.53, cost: 12.54, min: 13 },
    { id: "chg-003", name: "East Palo Alto, CA – East Bayshore Rd", addr: "1700 East Bayshore Road, East Palo Alto, CA 94303", lat: 37.461, lng: -122.139, date: "2026-11-30", time: "16:47", kwh: 34.09, rate: 0.49, cost: 16.7, min: 21 }]));
  ok("…with no invoice or card number in the charge list", !/\d{7,}/.test(await page.evaluate(() => JSON.stringify(CARMEL_CHARGES))));
  let hPhone = await v19Phone();
  await bootWith({ trips: { tphone1: hPhone }, meta: PRE_V20 }, "tphone1");
  await page.waitForTimeout(250);
  await page.reload(); await page.waitForSelector("#page-trip.active"); await page.waitForTimeout(250);
  let hl = await homeLeg();
  eq("the phone-shaped trip has exactly three charges after two loads: Gilroy on Day 1 on the way down, Seaside and East Palo Alto on Day 3 on the way home",
    hl.charges + " / " + hl.names, "chg-001@day1/leg0 chg-002@day3/leg1 chg-003@day3/leg1 / Gilroy,Seaside,East Palo Alto");
  eq("charging totals: 3 stops, 98.39 kWh, $49.15", hl.totals, "3 98.39 49.15");
  ok("…and the charging row reads 3 stops · 98.4 kWh · $49.15", /Charging · 3 stops · 98\.4 kWh · \$49\.15/.test(hl.row), hl.row);
  eq("the trip reads Done, all 246 miles", hl.status + " " + hl.miles, "done 246/246");
  eq("the phone's own Rolled stamp for the leg home (11:02) is overwritten: Rolled 15:11, Arrived 18:20, final stop arrived, flag set",
    hl.home + " " + hl.flag, "2026-11-30T15:11 2026-11-30T18:20 true true");
  eq("Day 3 reads Rolled 3:11 PM, Arrived 6:20 PM, door to door 3h 09m", hl.d3.split(" | ").slice(0, 4).join(" | "), "3:11 PM | 6:20 PM | 189 | 3h 09m");
  eq("…with 34 min at its two chargers (18% of the day) and 155 min driving, nothing negative", hl.d3.split(" | ").slice(4).join(" | ") + " / " + hl.sane, "34 | 18% | 2 | 155 / true,true,true,true,true");
  eq("Day 1's stamps are the phone's own, untouched, and Day 2 is still undriven", hl.day1 + " / " + hl.d1 + " / " + hl.d2, "2026-11-28T12:57 2026-11-28T16:05 / 12:57 PM | 4:05 PM / true");
  eq("Day 1 and Day 2 spend unchanged (962.92 and 441.37); Day 3 is lunch plus the two charges", hl.spend, "962.92 441.37 99.14");
  ok("the stop cards show it on the last card (v21): Left Carmel 3:11 PM, then Arrived 6:20 PM, and nothing about the drive home on the Carmel card",
    hl.cards.split(" ; ")[2] === "Left Carmel 3:11 PM+Arrived 6:20 PM" && !/Left|Leave|Roll/.test(hl.cards.split(" ; ")[1]), hl.cards);
  /* once: a hand edit made after the patch survives a reload */
  await page.evaluate(() => { const t = T(); t.log.rolled["home-return"] = "2026-11-30T15:30"; t.log.arrivedAt["home-return"] = "2026-11-30T18:45"; save(state); });
  await page.reload(); await page.waitForSelector("#page-trip.active"); await page.waitForTimeout(250);
  hl = await homeLeg();
  eq("a later hand edit of those times survives a reload: the patch ran once", hl.home + " / " + hl.d3.split(" | ").slice(0, 2).join(" | "), "2026-11-30T15:30 2026-11-30T18:45 true / 3:30 PM | 6:45 PM");
  /* only the seeded Carmel trip; a trip without the marker keeps its stamps */
  hPhone = await v19Phone({ id: "tmine", name: "Big Sur", seed: undefined });
  await bootWith({ trips: { tmine: hPhone }, meta: PRE_V20 }, "tmine");
  const hMine = (await lsState());
  eq("a trip without the seed marker keeps its own stamps, and the flag is still set", [hMine.trips.tmine.log.rolled["home-return"], hMine.trips.tmine.log.arrivedAt["home-return"], hMine.meta.carmelHomeLegV1].join(" "), "2026-11-30T11:02  true");
  /* a fresh install gets the same values from the seed */
  await bootWith(null, null);
  await page.evaluate(() => openTrip("carmel-2026"));
  await page.waitForTimeout(300);
  hl = await homeLeg();
  eq("fresh install: the same three charges, totals, Done, and the same home-leg times from the seed",
    [hl.charges, hl.totals, hl.status, hl.home, hl.flag].join(" / "), "chg-001@day1/leg0 chg-002@day3/leg1 chg-003@day3/leg1 / 3 98.39 49.15 / done / 2026-11-30T15:11 2026-11-30T18:20 true / true");
  eq("fresh install: Day 3 reads the same, and Days 1 to 3 spend 962.92, 441.37, 99.14", hl.d3.split(" | ").slice(0, 4).join(" | ") + " / " + hl.spend, "3:11 PM | 6:20 PM | 189 | 3h 09m / 962.92 441.37 99.14");
  for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    await page.evaluate(() => { openTrip("carmel-2026"); document.getElementById("scroll").scrollTop = 0; });
    await page.waitForTimeout(500);
    await shot(page, `w${w}-15-carmel-home-trip.png`);
    await noTilde(`${w} Carmel, home`);
    await page.evaluate(() => document.querySelector("#tripStats").scrollIntoView({ block: "start" }));
    await page.waitForTimeout(250);
    await shot(page, `w${w}-15-carmel-home-stats.png`);
    await page.evaluate(() => document.querySelector("#page-trip .tripstop").scrollIntoView({ block: "start" }));
    await page.waitForTimeout(250);
    await shot(page, `w${w}-15-carmel-home-stops.png`);
    await page.evaluate(() => { document.getElementById("nav-spend").click(); document.querySelector('#spendDays .spday[data-day="3"]').scrollIntoView({ block: "start" }); });
    await page.waitForTimeout(300);
    await shot(page, `w${w}-15-carmel-home-spend-day3.png`);
    await noTilde(`${w} Carmel Spend, home`);
    await page.evaluate(() => document.getElementById("nav-trip").click());
  }
  await page.setViewportSize({ width: 390, height: 844 });
  ok("no console errors on the drive home", errors.length === 0, errors.join(" | "));
  });

  /* ---- (ac) the SF seed follows the Carmel rule (v22) ----
     Board ruling, Dec 11 2026: a stop with no hotel is city-level, with no detail line, no note and no
     maps link, on both seeded trips; a trip already stored is brought forward, and no path can write
     the older shape back. The fixtures here carry SENTINELS, never a real value: marker strings in the
     three fields and coordinates no real place has. After every path, nothing that was planted may be
     left in storage. */
  section("(ac) the SF seed follows the Carmel rule", async () => {
  errors.length = 0;
  const MARKS = ["SENTINEL", "12.34567", "98.76543", "123456789012"];
  /* the rule itself, on the two seeds or on every trip in storage */
  const carmelRule = which => page.evaluate(which => {
    const dp = v => { const s = String(v), i = s.indexOf("."); return i < 0 ? 0 : s.length - i - 1; };
    const check = (label, t) => {
      const bad = []; let stops = 0;
      (t.stops || []).forEach(s => {
        stops++;
        if (!s.hotel) {
          ["detail", "mapsUrl", "note"].forEach(f => { if (s[f] !== undefined) bad.push(label + " " + s.id + " carries " + f); });
          ["lat", "lng"].forEach(f => { if (typeof s[f] === "number" && dp(s[f]) > 2) bad.push(label + " " + s.id + " " + f + " has " + dp(s[f]) + " decimals"); });
        }
        if (s.note !== undefined && /\d{9,}/.test(String(s.note))) bad.push(label + " " + s.id + " note has a long digit run");
      });
      [["charge", t.charges], ["expense", t.expenses], ["spend row", t.spend && t.spend.entries]].forEach(([k, list]) => (list || []).forEach(r => {
        if (r && r.note !== undefined && /\d{9,}/.test(String(r.note))) bad.push(label + " " + k + " " + r.id + " note has a long digit run");
      }));
      return { stops, bad };
    };
    const stored = which === "stored" ? JSON.parse(localStorage.getItem("mileMarker_v1") || "{}").trips || {} : null;
    const src = stored ? Object.keys(stored).map(id => ["stored " + id, stored[id]]) : [["IMPORT_SF", IMPORT_SF()], ["IMPORT_CARMEL", IMPORT_CARMEL()]];
    const res = src.map(([l, t]) => check(l, t));
    return { trips: src.length, stops: res.reduce((a, r) => a + r.stops, 0), bad: res.flatMap(r => r.bad) };
  }, which);
  const marksLeft = () => page.evaluate(marks => { const raw = localStorage.getItem("mileMarker_v1") || ""; return marks.filter(x => raw.indexOf(x) >= 0); }, MARKS);
  const cleanAfter = async label => {
    const left = await marksLeft(), r = await carmelRule("stored");
    eq(`${label}: nothing that was planted is left in storage`, left.join(","), "");
    ok(`${label}: every stored stop with no hotel is city-level with no detail, note or maps link`, r.stops > 0 && r.bad.length === 0, r.stops ? r.bad.join(" | ") : "no stored stop was examined");
  };
  /* a trip in the shape a phone held before v22: the older revision, the three fields and fine coordinates on
     every stop with no hotel, and one stop a later seed dropped. Built in the page from the seed itself. */
  const plantedState = () => page.evaluate(() => {
    const t = JSON.parse(JSON.stringify(IMPORT_SF()));
    const plant = (s, tag) => { s.detail = "SENTINEL-DETAIL " + tag; s.mapsUrl = "https://maps.apple.com/?q=SENTINEL-MAPS-" + tag; s.note = "SENTINEL-NOTE 123456789012"; s.lat = 12.34567; s.lng = -98.76543; if (tag !== "old") s.short = "SENTINEL-SHORT " + tag; };
    t.seedRev = "sf-move v118 a0489f4";
    t.stops.filter(s => !s.hotel).forEach(s => plant(s, s.id));
    const old = { id: "zz-old", name: "Old Town", short: "Old", mi: 10, miSrc: "manual" }; plant(old, "old"); t.stops.push(old);
    t.log.arrived["zz-old"] = true; t.log.arrivedAt["zz-old"] = "2026-09-08T16:30";
    return { planted: t.stops.filter(s => /SENTINEL/.test(String(s.detail))).map(s => s.id).join(","),
      state: { settings: JSON.parse(JSON.stringify(state.settings)), templates: { base: [], byType: {} }, trips: { "sf-2026": t },
        meta: { touched: {}, stamped: true, sfSeededV1: true, carmelSeededV1: true, carmelRouteV1: true, carmelHomeLegV1: true } } };
  });
  /* (1) the seeds themselves */
  await bootWith(null, null);
  const seedRule = await carmelRule("seeds");
  ok("both seeds were examined", seedRule.trips === 2 && seedRule.stops > 0, JSON.stringify([seedRule.trips, seedRule.stops]));
  eq("seed rule: no stop without a hotel carries a detail, a note or a maps link, none is finer than 2 decimals, and no note has a long digit run", seedRule.bad.join(" | "), "");
  await cleanAfter("fresh install");
  /* the cards: a stop with no maps link draws no maps button; the hotel cards keep theirs */
  await page.evaluate(() => openTrip("sf-2026"));
  await page.waitForTimeout(200);
  const mapBtns = await page.evaluate(() => RT.stops.map(s => {
    const c = document.querySelector('#page-trip .tripstop[data-stop="' + s.id + '"]');
    return { id: s.id, hotel: !!s.hotel, links: c ? [...c.querySelectorAll("a.btn")].map(a => a.textContent.trim()).filter(x => /Apple Maps$/.test(x)) : ["(no card)"] };
  }));
  ok("the SF trip has cards with and without a hotel to compare", mapBtns.some(b => b.hotel) && mapBtns.some(b => !b.hotel), JSON.stringify(mapBtns));
  ok("a card whose stop has no hotel draws no Apple Maps button", mapBtns.filter(b => !b.hotel).every(b => b.links.length === 0), JSON.stringify(mapBtns.filter(b => !b.hotel)));
  ok("every hotel card still draws its Hotel button", mapBtns.filter(b => b.hotel).every(b => b.links.join() === "Hotel in Apple Maps"), JSON.stringify(mapBtns.filter(b => b.hotel)));
  for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    for (const [id, tag] of [["moms", "moms-card"], ["sf", "sf-card"]]) {
      await page.evaluate(id => document.querySelector('#page-trip .tripstop[data-stop="' + id + '"]').scrollIntoView({ block: "center" }), id);
      await page.waitForTimeout(300);
      await shot(page, `w${w}-17-${tag}.png`);
    }
    await page.evaluate(() => { document.getElementById("scroll").scrollTop = 0; });
    await page.waitForTimeout(400);
    await shot(page, `w${w}-17-sf-map.png`);
    await noTilde(`${w} sf-2026 after the seed revision`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  /* (2) boot: a stored trip in the older shape is brought forward on one load, and a second load changes no byte */
  let planted = await plantedState();
  eq("the planted trip carries the markers on every stop with no hotel, and on one stop the seed has dropped", planted.planted, "start,moms,sf,zz-old");
  ok("…and all four kinds of marker are in it", MARKS.every(x => JSON.stringify(planted.state).indexOf(x) >= 0));
  await bootWith(planted.state, "sf-2026");
  await page.waitForTimeout(250);
  await cleanAfter("boot with a trip stored before v22");
  const broughtForward = await page.evaluate(() => { const t = JSON.parse(localStorage.getItem("mileMarker_v1")).trips["sf-2026"], o = t.stops.find(s => s.id === "zz-old") || {};
    return { rev: t.seedRev === IMPORT_SF.rev, old: [o.retired, o.name, o.lat, o.lng, t.log.arrived["zz-old"], t.log.arrivedAt["zz-old"]].join(" "), stops: JSON.stringify(t.stops.filter(s => !s.retired)) === JSON.stringify(IMPORT_SF().stops) }; });
  ok("…its revision is the seed's, and its live stops are the seed's stops", broughtForward.rev && broughtForward.stops, JSON.stringify([broughtForward.rev, broughtForward.stops]));
  eq("…the dropped stop is retired and keeps its id, name and stamps, with coarse coordinates", broughtForward.old, "true Old Town 12.3 -98.8 true 2026-09-08T16:30");
  const shortsNow = await page.evaluate(() => ({ stored: JSON.parse(localStorage.getItem("mileMarker_v1")).trips["sf-2026"].stops.filter(s => !s.retired).map(s => s.short).join("|"), seed: IMPORT_SF().stops.map(s => s.short).join("|") }));
  ok("…and every live stop's short label is the seed's own, none of them a marker (v24)", shortsNow.stored.length > 0 && shortsNow.stored === shortsNow.seed && shortsNow.stored.indexOf("SENTINEL") < 0, shortsNow.stored);
  const afterOne = await page.evaluate(() => localStorage.getItem("mileMarker_v1"));
  await page.reload(); await page.waitForSelector("#page-trip.active, #page-trips.active"); await page.waitForTimeout(250);
  ok("a second load changes no byte of the stored state", afterOne.length > 2 && (await page.evaluate(() => localStorage.getItem("mileMarker_v1"))) === afterOne);
  /* a trip stored at the revision the previous build shipped, carrying the same markers: it is brought forward too.
     Without this a build that changes the seed and forgets the revision would leave such a trip as it was (v24). */
  planted = await plantedState();
  planted.state.trips["sf-2026"].seedRev = "sf-move v118 a0489f4 r2";
  await bootWith(planted.state, "sf-2026");
  await page.waitForTimeout(250);
  await cleanAfter("boot with a trip stored at the previous revision");
  /* (3) a Mile Marker export made before v22, pasted through Import: replaced, reloaded, brought forward */
  await bootWith(null, null);
  planted = await plantedState();
  dialogs.length = 0; dialogAction = "accept";
  await page.evaluate(txt => { document.getElementById("dataPaste").value = txt; document.getElementById("dataImport").click(); }, JSON.stringify(planted.state));
  await page.waitForTimeout(400);
  await page.waitForSelector("#page-trip.active, #page-trips.active"); await page.waitForTimeout(250);
  dialogAction = "dismiss";
  ok("the older export was taken in (the app asked before replacing)", /Replace everything/.test(dialogs[0] || "") && await page.evaluate(() => (state.trips["sf-2026"].stops || []).some(s => s.id === "zz-old")), dialogs.join(" | "));
  await cleanAfter("an older Mile Marker export pasted through Import");
  /* (4) a sync merge. A stop is one leaf, so a merge either keeps the local stop or takes the remote one whole. */
  const mergeCase = mode => page.evaluate(mode => {
    const rs = JSON.parse(JSON.stringify(state)), t = rs.trips["sf-2026"], ids = [];
    const plant = (s, tag) => { s.detail = "SENTINEL-DETAIL " + tag; s.mapsUrl = "https://maps.apple.com/?q=SENTINEL-MAPS-" + tag; s.note = "SENTINEL-NOTE 123456789012"; s.lat = 12.34567; s.lng = -98.76543; if (tag !== "old") s.short = "SENTINEL-SHORT " + tag; };
    t.seedRev = "sf-move v118 a0489f4";
    t.stops.filter(s => !s.hotel).forEach(s => { plant(s, s.id); ids.push(s.id); });
    if (mode === "higher") { const old = { id: "zz-old", name: "Old Town", short: "Old", mi: 10, miSrc: "manual" }; plant(old, "old"); t.stops.push(old); ids.push("zz-old"); }
    rs.meta = { touched: {} };
    const paths = ids.map(id => "trips.sf-2026.stops." + id);
    if (mode === "equal") paths.forEach(p => { state.meta.touched[p] = 5; rs.meta.touched[p] = 5; });
    if (mode === "higher") paths.forEach(p => { rs.meta.touched[p] = (state.meta.touched[p] || 0) + 1000; });
    const n = mergeRemote(rs); persistQuiet();
    const again = mergeRemote(JSON.parse(JSON.stringify(rs))); persistQuiet();
    return { planted: ids.join(","), n, again, memory: JSON.stringify(state.trips).indexOf("SENTINEL") >= 0 };
  }, mode);
  for (const [mode, label] of [["none", "a sync merge with no stamps on either side"], ["equal", "a sync merge with equal stamps"]]) {
    await bootWith(null, null);
    const m = await mergeCase(mode);
    eq(`${label}: the remote carried the markers on every stop with no hotel, and none was taken`, m.planted + " / " + m.n + " " + m.memory, "start,moms,sf / 0 false");
    await cleanAfter(label);
  }
  await bootWith(null, null);
  const mHigh = await mergeCase("higher");
  ok("a sync merge where the remote stops are newer: the merge took them", mHigh.planted === "start,moms,sf,zz-old" && mHigh.n > 0, JSON.stringify(mHigh));
  ok("…and the seed's stops were put straight back, in memory too", mHigh.memory === false);
  await cleanAfter("a sync merge where the remote stops are newer");
  eq("…a second pull of the same remote changes nothing", mHigh.again, 0);
  eq("…and the stop the seed has dropped arrives retired, with coarse coordinates", await page.evaluate(() => { const o = state.trips["sf-2026"].stops.find(s => s.id === "zz-old") || {}; return [o.retired, o.name, o.lat, o.lng].join(" "); }), "true Old Town 12.3 -98.8");
  /* (5) an sf-move export pasted through Import writes stamps, pack and spend rows, never a stop field */
  await bootWith(null, null);
  const stopsBefore = await page.evaluate(() => JSON.stringify(state.trips["sf-2026"].stops));
  await page.evaluate(txt => { document.getElementById("dataPaste").value = txt; document.getElementById("dataImport").click(); }, sfExport);
  await page.waitForTimeout(400);
  ok("an sf-move export pasted through Import: it was taken in, and no stop field changed", /sf-move|Imported|stamps|rows/i.test(await page.evaluate(() => document.getElementById("dataStatus").textContent)) && stopsBefore.length > 2 && (await page.evaluate(() => JSON.stringify(state.trips["sf-2026"].stops))) === stopsBefore, await page.evaluate(() => document.getElementById("dataStatus").textContent));
  await cleanAfter("an sf-move export pasted through Import");
  /* (6) Restore the SF trip: rebuilt from the seed */
  await bootWith({ settings: (await plantedState()).state.settings, templates: { base: [], byType: {} }, trips: {},
    meta: { touched: {}, stamped: true, sfSeededV1: true, carmelSeededV1: true, carmelRouteV1: true, carmelHomeLegV1: true } }, null);
  const restored = await page.evaluate(() => { const row = document.getElementById("restoreRow"); if (!row || row.hidden) return "no restore link"; document.getElementById("restoreSF").click();
    const t = state.trips["sf-2026"]; return t ? String(t.seedRev === IMPORT_SF.rev) : "no trip"; });
  eq("Restore rebuilds the SF trip on the seed's revision", restored, "true");
  await cleanAfter("Restore the SF trip");
  ok("no console errors on the seed rule", errors.length === 0, errors.join(" | "));
  });

  /* ---- (ad) stored pack rows read the catalogue's label (v23) ----
     Board ruling, Dec 11 2026: the catalogue reads kinds of things and no longer carries a documents group.
     A stored row whose id is in the catalogue takes the catalogue's label; a row with any other id is left
     exactly as it is, with its group and its tick. Fixtures carry markers, never a label the catalogue had. */
  section("(ad) stored pack rows read the catalogue's label", async () => {
  errors.length = 0;
  await bootWith(null, null);
  const catRule = await page.evaluate(() => { const ids = SF_PACK_CATALOGUE.map(r => r[0]);
    return { n: ids.length, dupes: ids.length - new Set(ids).size, empty: SF_PACK_CATALOGUE.filter(r => typeof r[1] !== "string" || !r[1].trim()).length, docs: ids.filter(i => /^d-/.test(i)).length }; });
  ok("the catalogue was examined", catRule.n > 0, "no rows");
  eq("catalogue rule: every id is unique, every label is a non-empty string, and no id is in the documents group", [catRule.dupes, catRule.empty, catRule.docs].join(" "), "0 0 0");
  /* a fresh install has no pack rows, so the pass has nothing to write: the stored SF trip is the same bytes after a reload */
  const freshSf = await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("mileMarker_v1")).trips["sf-2026"]));
  await page.reload(); await page.waitForSelector("#page-trip.active, #page-trips.active"); await page.waitForTimeout(250);
  ok("a fresh install's stored SF trip is byte-identical after a reload, pack rows empty", freshSf.length > 2 && (await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("mileMarker_v1")).trips["sf-2026"]))) === freshSf && JSON.parse(freshSf).pack.items.length === 0);
  /* three stored rows, each with marker text and a tick: one catalogue id, one typed on the trip, one the catalogue does not carry */
  const packPlant = () => page.evaluate(() => {
    const st = JSON.parse(localStorage.getItem("mileMarker_v1")), t = st.trips["sf-2026"], catId = SF_PACK_CATALOGUE[0][0];
    t.pack.items = [{ id: catId, t: "SENTINEL-PACK catalogue row", group: "car" }, { id: "pi-1700000000000", t: "KEEPMARK typed row", group: "This trip" }, { id: "zz-kept", t: "KEEPMARK uncatalogued row", group: "ship" }];
    t.pack.packed = {}; t.pack.items.forEach(i => { t.pack.packed[i.id] = true; });
    return { state: st, catId };
  });
  const packNow = () => page.evaluate(() => { const t = JSON.parse(localStorage.getItem("mileMarker_v1")).trips["sf-2026"], title = {}; SF_PACK_CATALOGUE.forEach(r => { title[r[0]] = r[1]; });
    return { rows: t.pack.items.map(i => i.id + "|" + i.group).join(","), ticks: JSON.stringify(t.pack.packed, Object.keys(t.pack.packed).sort()),
      cat: t.pack.items.filter(i => title[i.id] !== undefined).map(i => i.t === title[i.id]), kept: t.pack.items.filter(i => title[i.id] === undefined).map(i => i.t).join(" / "),
      sentinel: (localStorage.getItem("mileMarker_v1") || "").indexOf("SENTINEL-PACK") >= 0 }; });
  const pp = await packPlant();
  const wantRows = pp.state.trips["sf-2026"].pack.items.map(i => i.id + "|" + i.group).join(","), wantTicks = JSON.stringify(pp.state.trips["sf-2026"].pack.packed, Object.keys(pp.state.trips["sf-2026"].pack.packed).sort());
  ok("the planted store carries the marker label on a catalogue row", JSON.stringify(pp.state).indexOf("SENTINEL-PACK") >= 0 && typeof pp.catId === "string");
  await bootWith(pp.state, "sf-2026");
  await page.waitForTimeout(250);
  let pk = await packNow();
  ok("boot: the stored catalogue row reads the catalogue's label, and the marker label is gone from storage", pk.cat.length === 1 && pk.cat[0] === true && pk.sentinel === false, JSON.stringify(pk));
  eq("boot: the typed row and the row the catalogue does not carry keep their own text", pk.kept, "KEEPMARK typed row / KEEPMARK uncatalogued row");
  eq("boot: ids, groups and order are unchanged", pk.rows, wantRows);
  eq("boot: every tick is unchanged", pk.ticks, wantTicks);
  const packOnce = await page.evaluate(() => localStorage.getItem("mileMarker_v1"));
  await page.reload(); await page.waitForSelector("#page-trip.active, #page-trips.active"); await page.waitForTimeout(250);
  ok("boot: a second load changes no byte of the stored state", packOnce.length > 2 && (await page.evaluate(() => localStorage.getItem("mileMarker_v1"))) === packOnce);
  /* a sync merge where the remote copy of the catalogue row is newer and carries a marker label */
  const packMerge = await page.evaluate(catId => {
    const rs = JSON.parse(JSON.stringify(state)), row = rs.trips["sf-2026"].pack.items.find(i => i.id === catId), p = "trips.sf-2026.pack.items." + catId;
    row.t = "SENTINEL-PACK remote label"; rs.meta = { touched: {} }; rs.meta.touched[p] = (state.meta.touched[p] || 0) + 1000;
    const n = mergeRemote(rs); persistQuiet();
    const again = mergeRemote(JSON.parse(JSON.stringify(rs))); persistQuiet();
    return { n, again, memory: JSON.stringify(state.trips).indexOf("SENTINEL-PACK") >= 0 };
  }, pp.catId);
  pk = await packNow();
  ok("sync merge with a newer remote row: the merge took it, and the row reads the catalogue's label again, in memory and in storage", packMerge.n > 0 && packMerge.memory === false && pk.cat.length === 1 && pk.cat[0] === true && pk.sentinel === false, JSON.stringify([packMerge, pk]));
  eq("sync merge: the other rows, the groups, the order and the ticks are unchanged, and a second pull changes nothing", [pk.kept, pk.rows === wantRows, pk.ticks === wantTicks, packMerge.again].join(" · "), "KEEPMARK typed row / KEEPMARK uncatalogued row · true · true · 0");
  /* an sf-move export pasted through Import: rows the paste builds carry catalogue labels; the kept rows and every tick stay */
  await page.evaluate(txt => { document.getElementById("dataPaste").value = txt; document.getElementById("dataImport").click(); }, sfExport);
  await page.waitForTimeout(400);
  pk = await packNow();
  ok("sf-move paste: it built catalogue rows, and every one reads the catalogue's label", pk.cat.length > 0 && pk.cat.every(Boolean) && pk.sentinel === false, JSON.stringify(pk.cat));
  eq("sf-move paste: the typed row and the uncatalogued row are still there with their own text", pk.kept, "KEEPMARK typed row / KEEPMARK uncatalogued row");
  ok("sf-move paste: no tick was lost", Object.keys(JSON.parse(wantTicks)).every(id => JSON.parse(pk.ticks)[id] === true), pk.ticks);
  for (const w of [390, 1194]) {
    await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 });
    await page.evaluate(() => { document.getElementById("nav-pack").click(); const r = document.querySelector("#page-pack .pcheck"); if (r) (r.closest(".card") || r).scrollIntoView({ block: "start" }); });
    await page.waitForTimeout(400);
    await shot(page, `w${w}-18-pack-after-paste.png`);
    await noTilde(`${w} Pack after an sf-move paste`);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => document.getElementById("nav-trip").click());
  ok("no console errors on the pack labels", errors.length === 0, errors.join(" | "));
  });

  /* ---- sf-2026 is exactly what it was before Build v8 ---- */
  section("sf-2026 pin", async () => {
  const sfCap = await captureSf(browser);
  const sfParts = {};
  Object.entries(JSON.parse(sfCap)).forEach(([w, o]) => Object.entries(o).forEach(([k, v]) => { sfParts[w + "." + k] = sha256(String(v)).slice(0, 12); }));
  const sfDiff = Object.keys(SF_PIN_PARTS).filter(k => SF_PIN_PARTS[k] !== sfParts[k]);
  ok("sf-2026: stored trip JSON and rendered Trip, Stats and Spend at 390 and 1194 equal the pinned capture",
    sha256(sfCap) === SF_PIN, "changed: " + (sfDiff.join(", ") || "none of the parts — the capture shape itself"));
  });

  /* ---- (s) footer rule (port #9): version + build date, no hash. v31 (board ruling, Dec 12 2026): the version
     lives in ONE constant; the footer and three header stamps read it. The footer check compares with the page's
     own constant, so no build edits a literal here again. A stamp is an attribute drawn by CSS: it is not part
     of the page's text, so re-rendering a sub line cannot wipe it and the SF pin never sees it. ---- */
  section("(s) footer", async () => {
  errors.length = 0;
  const footer = await page.evaluate(() => document.getElementById("appVer").innerText);
  const app = await page.evaluate(() => ({ v: APP.v, build: APP.build }));
  ok("the one constant holds a whole version number and a build date", Number.isInteger(app.v) && app.v > 0 && /^\d{4}-\d{2}-\d{2}$/.test(String(app.build)), JSON.stringify(app));
  eq("#appVer reads the constant's version and build date", footer, `Mile Marker v${app.v} · build ${app.build}`);
  ok("…and nothing else: no third segment, no hash", /^Mile Marker v\d+ · build \d{4}-\d{2}-\d{2}$/.test(footer), footer);
  const source = readFileSync(join(ROOT, "index.html"), "utf8");
  ok("the footer element is empty in the source: its text comes from the constant", /<div class="appver" id="appVer"><\/div>/.test(source));
  eq("no line of the source spells out a version and build", (source.match(/v\d+ · build/g) || []).length, 0);
  /* the three stamps */
  const stamps = () => page.evaluate(() => ({ ids: [...document.querySelectorAll("[data-ver]")].map(e => e.id).sort().join(","),
    drawn: ["tripsSub", "tripSub", "infoSub"].map(id => getComputedStyle(document.getElementById(id), "::after").content.replace(/^"|"$/g, "")).join(" | "),
    text: ["tripsSub", "tripSub", "infoSub"].map(id => document.getElementById(id).innerText).join(" | ") }));
  await bootWith(null, null);
  await page.waitForSelector("#page-trip.active");
  let st = await stamps();
  eq("the stamp is on the launch header, the Trip sub line and Info, and nowhere else", st.ids, "infoSub,tripSub,tripsSub");
  eq("each draws the constant's number last on its line, after a dot", st.drawn, [1, 2, 3].map(() => " · v" + app.v).join(" | "));
  ok("the stamp is not part of any sub line's own text", !new RegExp("v" + app.v + "\\b").test(st.text) && /^\d+ trips? \| .+ \| Sync and app data$/.test(st.text), st.text);
  for (const w of [390, 1194]) { await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 }); await page.evaluate(() => { document.getElementById("scroll").scrollTop = 0; }); await page.waitForTimeout(250);
    await shot(page, `w${w}-22-stamp-trip.png`);
    ok(`${w} the Trip sub line with its stamp stays on one line, with no horizontal scroll`, await page.evaluate(() => { const e = document.getElementById("tripSub"), cs = getComputedStyle(e); return e.getBoundingClientRect().height < parseFloat(cs.fontSize) * 2 && document.documentElement.scrollWidth <= document.documentElement.clientWidth; })); }
  await page.setViewportSize({ width: 390, height: 844 });
  /* re-rendering the lines keeps the stamp */
  await page.evaluate(() => { renderTripHead(); renderTrips(); renderAll(); });
  eq("re-rendering the Trip head and the Trips list keeps every stamp", JSON.stringify(await stamps()), JSON.stringify(st));
  await toTrips();
  eq("the launch sub line reads the trip count and nothing after it", await page.evaluate(() => document.getElementById("tripsSub").innerText), (await page.evaluate(() => Object.keys(state.trips).length)) + " trips");
  for (const w of [390, 1194]) { await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 }); await page.waitForTimeout(250); await shot(page, `w${w}-22-stamp-trips.png`); await noTilde(`${w} Trips with the stamp`); }
  await page.setViewportSize({ width: 390, height: 844 });
  await toInfo();
  for (const w of [390, 1194]) { await page.setViewportSize({ width: w, height: w === 390 ? 844 : 834 }); await page.waitForTimeout(250); await shot(page, `w${w}-22-stamp-info.png`); }
  await page.setViewportSize({ width: 390, height: 844 });
  /* no trips: the sub line is a sentence, so the stamp follows it with no dot */
  await bootWith({ trips: {}, meta: { touched: {}, stamped: true, sfSeededV1: true, carmelSeededV1: true } }, null);
  await page.waitForSelector("#page-trips.active");
  eq("with no trips the launch line keeps its sentence and the stamp follows it without a dot", await page.evaluate(() => document.getElementById("tripsSub").innerText + " /" + getComputedStyle(document.getElementById("tripsSub"), "::after").content.replace(/^"|"$/g, "") + "/"), "Every trip, its route, its pack list and what it cost. / v" + app.v + "/");
  ok("no console errors on the footer and stamps", errors.length === 0, errors.join(" | "));
  });

  /* ---- fixture determinism: the generator's page clock is pinned, so two runs are byte-identical ---- */
  section("fixture generator determinism", async () => {
  if (existsSync(SF_MOVE_SRC)) {
    const dir = mkdtempSync(join(tmpdir(), "mm-fixture-"));
    const sha = f => createHash("sha256").update(readFileSync(f)).digest("hex");
    const outs = [];
    for (const n of [1, 2]) {
      const out = join(dir, `run${n}.json`);
      execFileSync(process.execPath, [FIXTURE_GEN], { cwd: ROOT, env: { ...process.env, FIXTURE_OUT: out }, stdio: "pipe" });
      outs.push(sha(out));
    }
    eq("two generator runs share one sha256", outs[0], outs[1]);
    eq("and it is the committed fixture's", outs[0], sha(SF_EXPORT));
  } else {
    console.log(`  skip  ${SF_MOVE_SRC} is not cloned (git clone https://github.com/epicminds-eng/sf-move /tmp/sf-move && git -C /tmp/sf-move checkout a0489f4)`);
  }
  });

  await runSections();
  try { await browser.close(); } catch (e) { fail++; console.log(`  FAIL closing the browser threw — ${firstLine(e)}`); }
  /* Port #13: a routine run leaves the tree exactly as it found it */
  if (!SHOTS_ON) {
    const gitAfter = gitState();
    if (gitBefore === null) console.log("  skip  git cleanliness (not a checkout)");
    else eq("a run without SHOTS=1 changes nothing outside shots/", gitAfter, gitBefore);
    eq("and takes no screenshots", shotCount, 0);
  } else {
    ok(`SHOTS=1 wrote ${shotCount} screenshots`, shotCount > 0);
  }
  if (threw.length) console.log(`\nthrew: ${threw.join(" · ")}`);
  console.log(`${threw.length ? "" : "\n"}${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
};

/* a throw in setup or in the tail: nothing can run past it, but the run still says so by name and prints its last line */
run().catch(e => {
  fail++;
  console.log(`  FAIL setup or tail threw — ${firstLine(e)}`);
  const st = stackOf(e); if (st) console.log(st);
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(1);
});
