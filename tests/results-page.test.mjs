// The results page as a place: leaving it and coming back to it, and what it keeps while it is up, on every kind of ending.
// What each kind says on it is in results-challenges, results-bonus, and results-hints, and what it sounds like in results-sound.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { tab, source } from "./helpers/tab.mjs";
import { escapeHtml } from "../js/util.js";

const APP = "../../js/app.js";
const classes = (...on) => { const set = new Set(on); return { set, contains: (c) => set.has(c), add: (...c) => c.forEach((x) => set.add(x)), remove: (...c) => c.forEach((x) => set.delete(x)),
  toggle: (c, on = !set.has(c)) => (on ? set.add(c) : set.delete(c)) }; };

/* ---------- Browser back ---------- */

test("back off a page opened from a reopened Daily is that day again, and only then the calendar", () => {
  const t = tab();
  t.stats();
  t.env.openArchivedDaily("2026-12-16"); t.settle();
  t.env.openRecords("results"); t.settle();
  assert.deepEqual(t.back(), ["results", "/stats"]);
  assert.equal(t.env.history.state.daily, "2026-12-16", "its entry says which day, or a reload would open Stats");
  t.env.under = "results";
  t.env.routeTo("charms", "results"); t.env.flipAwayToScreen("achievements");
  t.env.under = "achievements";
  t.env.routeTo("glossary", "achievements"); t.env.flipAwayToScreen("glossary");
  assert.deepEqual(t.back(), ["achievements", "/charms"], "two pages deep, one page a press, and the address follows");
  t.env.under = "results";
  assert.deepEqual(t.back(), ["results", "/stats"]);
  assert.deepEqual(t.back(), ["stats", "/stats"]);
  assert.deepEqual(t.back(), ["start", "/"]);
});

test("a day opened off the Stats page that stood over a run goes back to that Stats page first", () => {
  const t = tab();
  t.env.flipInToScreen("results");
  t.env.statsBackTarget = "results"; t.env.routeTo("stats", "results"); t.env.flipAwayToScreen("stats");
  t.env.openArchivedDaily("2026-12-16");
  assert.deepEqual(t.settle(), ["results", "/"], "a run's Stats page has no address, so neither has the day");
  assert.deepEqual(t.back(), ["stats", "/"], "it went past its own calendar to the front page");
  assert.equal(t.env.landed, "2026-12-16");
  assert.deepEqual(t.back(), ["start", "/"], "the day was drawn over the run, so there is no run to go back to");
});

test("a page an ending's key opened goes home by its own way back once, and forward opens it again", () => {
  const t = tab();
  t.env.flipInToScreen("results");
  t.env.openRecords("start");   // as CHALLENGES, ALBUM FOCUS, and GUEST SHELF do: the run is left, and the step is the page's own
  assert.deepEqual(t.settle(), ["records", "/records"]);
  assert.equal(t.env.overEnding, true);
  t.env.closeRecords();
  assert.deepEqual(t.settle(), ["start", "/"]);
  assert.equal(t.env.goingHome, false, "it has arrived");
  assert.deepEqual(t.forward(), ["records", "/records"]);
  assert.deepEqual(t.back(), ["start", "/"]);
});

test("back with the drawer open over an ending shuts the drawer and nothing else", () => {
  for (const reopened of [false, true]) {
    const t = tab();
    if (reopened) { t.stats(); t.env.openArchivedDaily("2026-12-16"); } else t.env.flipInToScreen("results");
    const at = t.settle();
    t.env.modal = true;
    t.env.window.scrollY = 700;
    t.entries.at(-2).scroll = 120;   // where the page beneath was when it was left
    assert.deepEqual(t.back(), at);
    assert.equal(t.env.modal, false);
    assert.equal(t.env.window.scrollY, 700, "the results jumped to where the front page had been");
    assert.deepEqual(t.back(), reopened ? ["stats", "/stats"] : ["start", "/"]);
  }
});

test("a page looked at off an ending gives it back at the height it was left, whatever place the entry beneath had kept", () => {
  // A phone turns no pages, so the page is placed at once, and the browser's own restoring comes after that.
  for (const reopened of [false, true]) {
    const t = tab();
    if (reopened) { t.stats(); t.env.openArchivedDaily("2026-12-16"); } else t.env.flipInToScreen("results");
    t.settle();
    t.entries.at(-2).scroll = 120;
    t.env.placeWindowAfterTurn = (top) => { t.env.window.scrollY = top; };
    t.env.noteDoor = (page) => { t.env.doorScrollY[page] = t.env.window.scrollY; };
    t.env.window.scrollY = 700;
    t.env.openRecords("results"); t.settle();
    t.env.window.scrollY = 0;   // Records opens at its top
    assert.equal(t.back()[0], "results");
    assert.equal(t.env.window.scrollY, 700, reopened ? "a reopened Daily" : "a run begun from a panel");
  }
});

test("a page knows it stands over an ending from door to door, until a run or the front page", () => {
  const SCREENS = ["start", "game", "results", "records", "achievements", "bonusplay", "challenges"], style = { removeProperty() {} };
  const screens = Object.fromEntries(SCREENS.map((n) => [n, { classList: classes(...(n === "game" ? ["active"] : [])), style }]));
  const door = {}, env = { screens, overEnding: false, resultsDoor: door, turningToEnding: false, setTimeout() {}, clearTimeout() {}, quitTimer: 0,
    document: { body: { dataset: {}, getAttribute: () => "" }, fonts: {} }, window: { scrollTo() {} },
    activeScreenName: () => SCREENS.find((n) => screens[n].classList.contains("active")) };
  const { showScreen } = lift(APP, "showScreen", env);
  const over = (...names) => names.map((n) => { showScreen(n); return env.overEnding; });
  assert.deepEqual(over("results", "records", "achievements", "records", "results"), [false, true, true, true, false]);
  assert.deepEqual(over("bonusplay", "achievements", "bonusplay"), [false, true, false], "a back cover is an ending too");
  assert.deepEqual(over("start", "records"), [false, false]);
  // The button the keyboard left by is kept for the way back, and a new run's ending starts with none.
  showScreen("game"); showScreen("results");
  assert.equal(env.resultsDoor, null);
  env.resultsDoor = door;
  showScreen("records"); showScreen("results");
  assert.equal(env.resultsDoor, door);
});

test("the keyboard comes back to the button it left an ending by, if that is still there", () => {
  const focused = [], thing = (name, over = {}) => ({ name, isConnected: true, getClientRects: () => [1], focus: () => focused.push(name), ...over });
  const env = { screens: { results: thing("page"), records: thing("records") }, ROUTE_SLUGS: {}, document: { querySelector: () => null }, resultsDoor: thing("records tile") };
  const { focusScreen } = lift(APP, "focusScreen", env);
  focusScreen("records");
  focusScreen("results");
  for (const gone of [null, thing("x", { isConnected: false }), thing("x", { getClientRects: () => [] })]) { env.resultsDoor = gone; focusScreen("results"); }
  assert.deepEqual(focused, ["records", "records tile", "page", "page", "page"]);
});

test("the ink tray opened off an album's ending turns back to the height it was left at", () => {
  const went = [], env = { window: { scrollY: 231 }, activeScreenName: () => "results", doorScrollY: {}, inkTrayOver: null, steppedBackOver: () => false, backToPlace: (to, top) => went.push([to, top]) };
  const { openInkTrayOver, closeInkTray } = lift(APP, ["openInkTrayOver", "closeInkTray", "noteDoor"], env);
  openInkTrayOver("results");
  env.window.scrollY = 0;   // the tray opens at its own top
  closeInkTray();
  assert.deepEqual(went, [["results", 231]]);
});

/* ---------- While it is up ---------- */

test("an ending is held still for its whole moment, whatever is pressed inside it", () => {
  let now = 0;
  const timers = new Map(), held = [];
  const env = { settlesAt: 0, settlingTimer: 0, performance: { now: () => now }, SECOND_TAP_MS: 350, holdPageStill: (on) => held.push(on),
    setTimeout: (fn, ms) => { const id = timers.size + 1; timers.set(id, [fn, now + ms]); return id; }, clearTimeout: (id) => timers.delete(id) };
  const { holdEnding } = lift(APP, ["holdEnding", "letPageSettle"], env);
  const at = (t) => { now = t; for (const [id, [fn, due]] of [...timers]) if (due <= now) { timers.delete(id); fn(); } return held.at(-1); };
  holdEnding(600);
  now = 100; env.letPageSettle(350);   // the second press of a double click
  assert.equal(at(500), true, "it cut the hold short, and the third press landed on PLAY AGAIN");
  assert.equal(at(600), false);
  holdEnding(600);
  now = 1100; env.letPageSettle(350);
  assert.equal(at(1300), true, "a press late in it is held to its own end");
  assert.equal(at(1450), false);
});

test("a finished Track by Track sheet is held still like every other ending, with what it found under the keys", () => {
  const card = { style: {}, querySelectorAll: () => [], querySelector: () => null }, held = [], worn = [];
  const env = { performance, ENDING_STILL_MS: 600, holdEnding: (ms) => held.push(ms), $: () => ({ style: {}, addEventListener() {}, prepend() {} }),
    document: { body: { classList: { add: (c) => worn.push(c) } }, createElement: () => card }, endRow: () => "<keys>", window: { scrollTo() {} } };
  const { closeTrackSheet } = lift(APP, "closeTrackSheet", env);
  closeTrackSheet("<head>", "<charms>");
  assert.deepEqual(held, [600], "its keys land where the last track was being written");
  assert.deepEqual(worn, ["run-over"], "a phone's settings gear goes under the paper, off the tracks and the keys");
  assert.match(card.innerHTML, /<head>[^]*<keys>[^]*<charms>/);
  closeTrackSheet("<head>");
  assert.doesNotMatch(card.innerHTML, /undefined|charms/, "and a sheet given up has nothing to show");
});

test("how long a stamp waits for the page to turn is not kept for the next ending, which may not turn", () => {
  const style = () => { const set = new Map(); return { set, setProperty: (k, v) => set.set(k, v), removeProperty: (k) => set.delete(k) }; };
  const page = (id) => ({ id, style: style(), classList: { toggle() {}, add() {}, remove() {}, contains: () => false }, querySelectorAll: () => [], querySelector: () => null });
  const env = { screens: { start: page("screen-start"), results: page("screen-results") }, turningToEnding: true };
  const { showScreen } = lift(APP, "showScreen", env);
  env.screens.results.style.setProperty("--press-wait", "0.5s");
  showScreen("results");
  assert.equal(env.screens.results.style.set.get("--press-wait"), "0.5s", "the ending being turned to keeps its wait");
  env.turningToEnding = false;
  showScreen("results");
  assert.equal(env.screens.results.style.set.has("--press-wait"), false, "an ending with no turn stamped late");
});

test("a perfect score keeps its gold until another score is written, and only its stars are for once", () => {
  const card = { classList: classes("perfect"), querySelectorAll: () => stars.splice(0) }, stars = [{ remove: () => gone++ }, { remove: () => gone++ }];
  let gone = 0;
  const blank = () => ({ style: {}, classList: classes(), closest: () => ({ classList: classes() }) });
  const env = { $: (id) => (id === "screen-results" ? card : blank()), tallyLabel: () => ({}) };
  const { clearPerfectFX, setFinalTally } = lift(APP, ["clearPerfectFX", "setFinalTally"], env);
  const leaving = source.slice(source.indexOf("\nfunction showScreen("), source.indexOf("\n}\n", source.indexOf("\nfunction showScreen("))).match(/clearPerfectFX\((.*?)\);/)[1];
  clearPerfectFX(leaving === "true");
  assert.deepEqual([gone, card.classList.contains("perfect")], [2, true], "a look at Records took the prize away");
  setFinalTally(9, [], { of: 13 });
  assert.equal(card.classList.contains("perfect"), false);
});

test("every page of a long run is in the list, thirteen at a time, from the last thirteen back to page one", () => {
  const nodes = {}, node = (id) => (nodes[id] ||= { on: {}, addEventListener(_, fn) { this.on.click = fn; }, focus() { doc.activeElement = this; } });
  const recap = { querySelector: () => null, classList: classes() }, doc = { querySelector: () => null, activeElement: null };
  const n = 30, results = Array.from({ length: n }, (_, i) => i % 9 !== 8);
  const env = { $: (id) => (id === "braceletRecap" ? recap : id.startsWith("recap") ? node(id) : null), document: doc, TOTAL_ROUNDS: 13, escapeHtml, gameType: "infinite", friendOn: () => null, recapPool: [], roundHinted: [],
    BG_ARROW_L: "", BG_ARROW_R: "", IMPOSTOR_ACTS: {}, roundImpostorAct: [], roundMultiNamed: [], roundPrompts: [], BRACELET_FINISH_COPY: {}, BRACELET_TRINKET_COPY: {}, albumPalette: () => ({}), currentMode: { seconds: 10 },
    braceletFilledCount: (r) => r.length, roundWords: results.map((_, i) => "word" + (i + 1)), roundSongs: results.map(() => "Mine"), roundTimes: [], wroteOnMisses: () => [],
    commonRuleActive: () => false, comboRuleActive: () => false, newSongRuleActive: () => false };
  lift(APP, ["renderBraceletDetails", "recapSong"], env).renderBraceletDetails(results, [], {});
  const pages = (html) => { const v = [...html.matchAll(/ value="(\d+)"/g)].map((m) => +m[1]); return [v[0], v.at(-1), v.length]; };
  assert.deepEqual(pages(recap.innerHTML), [18, 30, 13]);
  assert.match(recap.innerHTML, />pages 18 to 30 of 30</);
  const turned = (which) => { doc.activeElement = node(which); node(which).on.click(); return [...pages(node("recapPages").innerHTML), node("recapPagerLabel").textContent]; };
  assert.deepEqual(turned("recapEarlier"), [5, 17, 13, "pages 5 to 17 of 30"]);
  assert.deepEqual(turned("recapEarlier"), [1, 4, 4, "pages 1 to 4 of 30"]);
  assert.equal(node("recapEarlier").disabled, true);
  assert.equal(doc.activeElement, node("recapLater"), "an arrow that runs out hands the keyboard to the other");
  assert.deepEqual(turned("recapLater").slice(0, 2), [5, 17]);
});

/* ---------- Its picture ---------- */

test("a run on a phone hands its button back before the share sheet is answered", async () => {
  const said = [], label = [];
  let answer;
  const env = { keepsakeSaveBusy: false, dailyResultIsSealed: () => false, buildCardMeta: () => ({ filename: "x.png" }), SHARE_LABEL: "Share picture",
    $: () => ({ innerHTML: "a strand" }), setKeepsakeLabel: (_, text) => label.push(text), renderCardPng: async () => "png",
    sharePicture: () => new Promise((done) => { answer = done; }), sayKept: (w) => said.push(w), saveBraceletPNG: (_, how) => said.push(how), unlock: (id) => said.push(id), setTimeout() {} };
  const { shareBraceletPNG } = lift(APP, "shareBraceletPNG", env);
  let press = shareBraceletPNG();
  await new Promise(setImmediate);
  assert.equal(env.keepsakeSaveBusy, false, "a sheet the phone never answers for would shut every picture button on the page");
  assert.deepEqual(label, ["Drawing…", "Share picture"]);
  answer("shared"); await press;
  assert.deepEqual([label.at(-1), said], ["Shared", ["save-first-bracelet-keepsake", "Picture shared."]]);
  said.length = 0;
  press = shareBraceletPNG(); await new Promise(setImmediate); answer("closed"); await press;
  assert.deepEqual([label.at(-1), said], ["Share picture", []], "a sheet closed again says nothing and earns nothing");
  press = shareBraceletPNG(); await new Promise(setImmediate); answer("failed"); await press;
  assert.deepEqual(said, ["download"], "one that would not open saves the picture");
});

test("records voided over the results page take NEW BEST off the picture too", () => {
  const banner = { hidden: false };
  const base = { gameType: "classic", runBeatBest: true, currentMode: { label: "Normal", seconds: 10 }, roundResults: [], roundTimes: [], currentSongs: [],
    TOTAL_ROUNDS: 13, GAMETYPE_LABELS: {}, GUESTS: [], ruthlessCard: null, challengeCard: null, todayKey: () => "2026-12-28", Date,
    dailyRunDate: null, window: {}, document: { documentElement: { dataset: {} }, body: { dataset: {} } }, settings: {},
    $: (id) => (id === "newBestBanner" ? banner : { innerHTML: "", textContent: "" }) };
  const meta = () => lift(APP, "buildCardMeta", { ...base }).buildCardMeta();
  assert.ok(meta().newBest, "a run that beat its best says so");
  banner.hidden = true;
  assert.ok(!meta().newBest, "the board has no best any more");
});

/* ---------- The Daily's ---------- */

test("the tag on a sealed Daily only opens it, and what was copied before is still there", async () => {
  const made = [], copied = [], opened = [];
  const el = () => { const e = { dataset: {}, style: {}, classList: classes(), on: {}, attrs: {}, append() {}, addEventListener(k, fn) { this.on[k] = fn; }, setAttribute(k, v) { this.attrs[k] = v; } }; made.push(e); return e; };
  const env = { $: () => ({ after() {} }), document: { createElement: el, body: { dataset: { reduceMotion: "on" } } }, ResizeObserver: undefined, tradeTagAnchor: () => null, todayKey: () => "2026-12-28", shareScoreLine: () => "9/13",
    tagFace: (side, words) => `[${side} ${words}]`, buildShareString: () => "result", friendLink: () => "link", setTimeout() {}, clearTimeout() {}, copyToClipboard: async (t) => { copied.push(t); return true; },
    revealDailyResult: (day, { opened: done }) => { opened.push(day); done(); } };
  lift(APP, ["renderShareButton", "hangTag"], env).renderShareButton("2026-12-28", true);
  const btn = made[1];
  assert.match(btn.innerHTML, /\[front open\]/);
  assert.equal(btn.attrs["aria-label"], "Open today's result", "the score is not in it");
  await btn.on.click();
  assert.deepEqual([opened, copied], [["2026-12-28"], []]);
  assert.match(btn.innerHTML, /\[front copy\]/);
  await btn.on.click();
  assert.deepEqual([opened.length, copied], [1, ["result\nlink"]]);
});

test("past midnight the blue stamp is the way in to today's Daily, until that one is finished too", () => {
  const inked = [], el = { innerHTML: "", hidden: true };
  const env = { document: { querySelector: () => el }, setInterval: () => 0, clearInterval() {}, msUntilDailyReset: () => 3600000, gameType: "daily", archivedDailyDate: null, replayRun: null, pickedMode: { label: "Normal" }, TOTAL_ROUNDS: 13,
    todayKey: () => env.day, loadDailyResult: (d) => env.done?.includes(d) || null, inkStamp: (_btn, _art, _sub, word) => inked.push(word) };
  const { startPassCountdown, paintKeepWriting } = lift(APP, ["startPassCountdown", "paintKeepWriting", "paintTodaysDaily"], env);
  const look = (day, over = {}) => { Object.assign(env, { day, archivedDailyDate: null, done: ["2026-12-28"] }, over); startPassCountdown("2026-12-28"); return [inked.at(-1), env.replayRun.type]; };
  paintKeepWriting();
  assert.deepEqual(look("2026-12-28"), ["KEEP WRITING", "classic"]);
  assert.deepEqual(look("2026-12-29"), ["TODAY’S DAILY", "daily"]);
  assert.deepEqual(look("2026-12-29", { done: ["2026-12-28", "2026-12-29"] }), ["KEEP WRITING", "classic"], "finished in another tab");
  assert.deepEqual(look("2026-12-29", { archivedDailyDate: "2026-12-28" }), ["KEEP WRITING", "classic"], "a day off the calendar is a look back");
  assert.equal(inked.length, 3, "and it is only inked again when it changes");
});

test("a Daily is told against the best day before it, and never while it is sealed or off the calendar", () => {
  const said = (day, over = {}) => {
    let cells = null;
    const env = { score: 9, dailyRunDate: day, todayKey: () => "2026-12-28", TOTAL_ROUNDS: 13, dailyShareTime: null, hintsUsed: 0, verseBonus: 0, gameType: "daily", settings: {}, runLogVoided: () => false, dailyResultIsSealed: () => false,
      dailyPlayedDates: () => ({ "2026-12-20": 7, "2026-12-26": 12, "2026-12-28": 9 }), setFinalTally: (n, c) => { cells = [n, ...(c || []).filter(Boolean).map((x) => `${x.v} ${x.l}`)]; }, ...over };
    lift(APP, ["renderDailyTally", "dailyBestCell", "dailyBest", "bestCell", "tallyTail"], env).renderDailyTally();
    return cells;
  };
  assert.deepEqual(said("2026-12-28"), [9, "12 your best Daily"]);
  assert.deepEqual(said("2026-12-28", { score: 13 }), [13, "12 old best Daily"]);
  assert.deepEqual(said("2026-12-28", { dailyPlayedDates: () => ({ "2026-12-28": 9 }) }), [9], "a first Daily is not its own best");
  assert.deepEqual(said("2026-12-20"), [9]);
  assert.deepEqual(said("2026-12-28", { dailyResultIsSealed: () => true }), ["?"]);
});

/* ---------- The head of the page ---------- */

test("the longest news of a best clears the stamp beside it, and a full row of figures stays on the paper", () => {
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8").replace(/\/\*[^]*?\*\//g, "");
  const wide = css.match(/@media \(min-width: 769px\) \{\s*[^{}]*:has\(> \.run-stamp\) > \.new-best-banner\.is-long \{([^}]*)\}/);
  assert.match(wide?.[1] || "", /max-width: 9\.4em/, "\"a new best time, 12 seconds faster\" ran under CLEAN COPY on a computer");
  assert.match(css.match(/\n  \.new-best-banner \{([^}]*)\}/)[1], /text-wrap: balance/, "and wrapped with no stamp it leaves no word alone");
  assert.match(css, /\.tally-ledger:has\(> :nth-child\(5\)\) \.gloss-word \{ white-space: normal;/, "\"verse bonus\" breaks like the labels beside it");
  assert.match(css, /@media \(max-width: 380px\) \{\s*body\[data-text-size="large"\] \.tally-ledger:has\(> :nth-child\(3\)\) \.gloss-word \{ white-space: normal; width: min-content; \}\s*body[^{}]*:has\(\.gloss-word\) \.cell \{ padding-inline: 6px; \}/, "and in a row of three on a small phone with large text");
});
