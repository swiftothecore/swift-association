// The last of what the December slices suspected, once each had been traced to something real.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift, liftSource } from "./helpers/lift.mjs";
import { ACHIEVEMENTS, MODES, MODE_ORDER } from "../js/config.js";
import { goalNote } from "../js/lineupgoals.js";

const APP = "../../js/app.js";
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
const has = (name) => { try { liftSource(APP, name); return true; } catch { return false; } };
const on = (active) => new Proxy({}, { get: (_, k) => ({ classList: { contains: () => k === active } }) });
const cut = (from, to) => { const a = app.indexOf(from); assert.ok(a >= 0, from); return app.slice(a, app.indexOf(to, a)); };
// eslint-disable-next-line no-new-func
const run = (env, src) => new Function("env", `with (env) {${src}}`)(env);

test("a Daily picked up again still knows what its early pages found", () => {
  const helpers = ["runFindsSnapshot", "restoreRunFinds"].filter(has);
  const env = { newlyUnlocked: ["streak-5", "gone"], newlyFound: [{ kind: "polaroid", id: "seven" }], earnedAchievements: { "streak-5": "x" },
    roundResults: [true], roundAlbums: [], roundWords: [], roundSongs: [], roundVerseTier: [], roundTimes: [], roundRejects: [],
    roundTyped: [], roundFirstPick: [], usedWords: [], recentEras: [], roundAnswerAlbums: [], verseKeepsake: [], lyricAnswerSongs: [] };
  const fns = lift(APP, ["dailyProgressSnapshot", ...helpers], env);
  const saved = JSON.parse(JSON.stringify(fns.dailyProgressSnapshot("2026-12-19")));
  env.newlyUnlocked = []; env.newlyFound = [];   // resetRunState, as the Daily is dealt again
  if (fns.restoreRunFinds) fns.restoreRunFinds(saved);
  assert.deepEqual(env.newlyUnlocked, ["streak-5"]);
  assert.deepEqual(env.newlyFound, [{ kind: "polaroid", id: "seven" }]);
});
test("startDaily hands those finds back, on page one's record too", () => {
  const src = cut("  const progress = loadDailyProgress(dateStr);\n  const settled", "  // The current page is dealt again after a return");
  for (const round of [0, 4]) {
    let got = null;
    run({ loadDailyProgress: () => ({ startDate: "d", round, roundResults: [] }), dateStr: "d", TOTAL_ROUNDS: 13,
      restoreDailyProgress() {}, restoreRunFinds: (p) => { got = p.round; }, dailyRng: { seek() {} } }, src);
    assert.equal(got, round);
  }
});

test("a setting pressed while a restored backup reopens the notebook does not survive it", () => {
  const store = {}, timers = [];
  let atReload = null;
  lift(APP, "restoreBackup", { importData: (o) => { Object.assign(store, o); return 1; }, notifyNote() {},
    setTimeout: (f) => timers.push(f), location: { reload: () => { atReload = store.settings; } } }).restoreBackup({ settings: "restored" });
  store.settings = "the old notebook's";
  timers.forEach((f) => f());
  assert.equal(atReload, "restored");
});

test("browser back closes a dialog along with the page it was open over", () => {
  const src = cut('window.addEventListener("popstate"', "// Boot: open the panel a deep link asked for.");
  const closed = [], env = { settings: { firstRunDone: true }, screens: on("songbook"), currentRouteSlug: () => "", clearRoute() {}, bonusEnded: false, routing: false, goingHome: false, leavingForRun: false,
    history: { state: null }, BOARD_PAGES: {}, stepBackToEnding: () => false, activeScreenName: () => "songbook", scrollBackToAuto() {}, steppingBack: false,
    backToScreen: (s) => closed.push(s), leaveBonusGame() {}, frontPageAtTop() {}, liveRunScreen: () => (env.screens.game.classList.contains("active") ? env.screens.game : null),
    backInRun: () => closed.push("asked"), window: { addEventListener: (_, f) => { env.pop = f; } } };
  for (const f of ["closeFullSong", "closeCustomModal", "closeKeepsakes", "closeSettings", "closeFirstRun"]) env[f] = () => closed.push(f);
  run(env, src);
  env.pop();
  assert.deepEqual(closed, ["closeFullSong", "closeCustomModal", "closeKeepsakes", "closeSettings", "closeFirstRun", "start"]);
  closed.length = 0; env.screens = on("game");
  env.pop();
  assert.deepEqual(closed, ["asked"], "a live run still holds everything, and asks");
  closed.length = 0; env.history.state = { spent: true };
  env.pop();
  assert.deepEqual(closed, [], "and says nothing as it lands on its own step again");
});

test("So Many Signs does not open over another zine picked while its pictures load", async () => {
  for (const [pick, starts] of [["redacted", 0], ["so-many-signs", 1]]) {
    let arrive, began = 0;
    const env = { signsLoaded: () => false, bonusStartHeld: false, bonusPick: "so-many-signs", bonusGame: null, activeScreenName: () => "bonus",
      loadSigns: () => new Promise((r) => { arrive = r; }), disarmBonusQuit: () => { began++; } };
    lift(APP, "startBonusGame", env).startBonusGame({ id: "so-many-signs" });
    env.bonusPick = pick;
    arrive(); await new Promise((r) => setTimeout(r, 0));
    assert.equal(began, starts, pick);
  }
});

test("a print finishing on the keepsakes wall leaves the keyboard on its cell", () => {
  const doc = { activeElement: null };
  const cell = () => { const c = { dataset: { id: "seven" }, closest: () => c, focus: () => { doc.activeElement = c; } }; return c; };
  let now = cell(); doc.activeElement = now;
  const body = { contains: (n) => n === now || n === first, querySelector: () => now }, first = now;
  lift(APP, "refreshKeepsakes", { document: doc, $: (id) => (id === "keepsakesBody" ? body : id === "keepsakesModal" ? { classList: { contains: () => true } } : null),
    renderKeepsakesPage: () => { now = cell(); doc.activeElement = null; }, settingsKeepsakesShowing: () => false, CSS: { escape: String } }).refreshKeepsakes();
  assert.equal(doc.activeElement, now);
});

test("a Ruthless run's last verdict turns to the results, a shelf game's to the back cover", () => {
  const src = cut("  const last = bonusEndless ? bonusDead", "  resetLyricReveals();");
  const label = (over) => run({ bonusEndless: false, bonusDead: false, bonusRound: 10, BONUS_ROUNDS: 10, ruthlessLensId: null, settings: { autoAdvance: true },
    countdownAdvance: (t) => t, turnSlip: (_, t) => t, ...over }, src + "\nreturn advanceUI;");
  assert.equal(label({ ruthlessLensId: "chorus" }), "the results");
  assert.equal(label({}), "the back cover");
  assert.equal(label({ ruthlessLensId: "chorus", bonusRound: 9 }), "next page");
});

test("one wrong guess in Track by Track is one false start", () => {
  const src = cut("  const remark = best ?", "  const chase = best");
  const say = (trackWrong, rec = { isBest: true }, secs = 61.48) => run({ trackWrong, best: false, rec, secs, roundHundredth: (n) => Math.round(n * 100) / 100, trackSecsSaid: (n) => `${n} seconds` }, src + "\nreturn remark;");
  assert.match(say(1), /^One false start,/);
  assert.match(say(2), /^A couple of false starts,/);
  // With a best to stand against, the line answers the clock first.
  assert.equal(say(1, { isBest: false, best: 61.48 }, 68.26), "6.78 seconds slower than your best.");
  assert.equal(say(0, { isBest: false, best: 61.48 }), "Level with your best.");
});

test("Settings refits a measured page to a new text size, and redraws an album's own page", () => {
  const did = (page, key, over = {}) => {
    const calls = [];
    lift(APP, "redrawUnderSettings", { SETTINGS_DRAWN_IN: new Set(["colorBlindAlbums"]), screens: on(page), isTrackRun: () => true, afSelectedAlbum: "Red",
      fitRuthlessDoc: () => calls.push("fit"), snapTrackGrid: () => calls.push("snap"), renderAlbumDetail: (a) => calls.push(a), ...over }).redrawUnderSettings(key);
    return calls;
  };
  assert.deepEqual(did("ruthless", "textSize"), ["fit"]);
  assert.deepEqual(did("bonusplay", "textSize"), ["snap"]);
  assert.deepEqual(did("bonusplay", "textSize", { isTrackRun: () => false }), []);
  assert.deepEqual(did("albumdetail", "colorBlindAlbums"), ["Red"]);
});

test("Enter never trades the lit card for an unreleased song's initials", () => {
  const start = app.includes("        const named = ") ? "        const named = " : "        const typedExact = ";
  const src = cut(start, "        const offList");
  const typed = (song) => run({ ddSteered: false, line: "and", typedTitleSong: () => song }, src + "\nreturn typedExact;");
  assert.equal(typed({ title: "All Night Diner", _unreleased: true, _acronym: "and" }), null);
  const atw = { title: "All Too Well", _acronym: "and" };
  assert.equal(typed(atw), atw);
});

test("the word forms note stays off Title...?, where a form is refused", () => {
  const note = (rule) => lift(APP, ["wordFormsNote", "sungForm"], { coachmarkSeen: () => false, gameType: "challenge", currentChallenge: { rule }, currentWord: "nothing",
    matchedVariant: () => "nothin", lyricCardLine: () => "", escapeHtml: String, censor: String }).wordFormsNote({ title: "Sweet Nothing" });
  assert.equal(note("titleHas"), "");
  assert.match(note("vanishing"), /“nothing” found “nothin”\. Longer forms of the word count, shorter ones don't\./);
});

test("the goal to beat your own best deals a board that has a best to beat", () => {
  const { earn } = ACHIEVEMENTS.find((a) => a.id === "beat-personal-best-score");
  const deals = (bests) => lift(APP, ["goalEntries", "goalDoors"].filter(has), { MODES, TOTAL_ROUNDS: 13, buildRandomPool: () => MODE_ORDER.map((mode) => ({ cat: "difficulty", mode })),
    loadRecords: (m) => (bests[m] ? [{ score: bests[m] }] : []) }).goalEntries(earn).map((e) => e.mode);
  assert.deepEqual(deals({ hard: 9, easy: 13 }), ["hard"]);
  assert.equal(deals({}).length, MODE_ORDER.length, "with nothing to beat yet, any board sets one");
});

test("the lineup's strip reads a page two artists share the way the judge does", () => {
  const ctx = { pages: 13, shelf: ["Taylor Swift", "Ann", "Bea", "Cyd"], home: "Taylor Swift", named: [], admitted: [] };
  const pages = (...who) => who.map((artists) => ({ artists }));
  const note = (id, ...who) => goalNote({ id }, pages(...who), ctx);
  assert.equal(note("two-of-us", ["Ann", "Bea"]), "", "neither is settled by a page they share");
  assert.equal(note("two-of-us", ["Ann"], ["Ann", "Bea"]), "Ann");
  assert.equal(note("two-of-us", ["Ann"], ["Bea"]), "Ann + Bea");
  assert.equal(note("one-and-done", ["Ann"], ["Ann", "Bea"]), "not Bea next", "Ann had the page before, so this one was Bea's");
  assert.equal(note("one-and-done", ["Ann", "Bea"]), "");
});

test("a sound context a phone call interrupted is woken by the next sound", async () => {
  let woke = 0;
  const node = { gain: {}, connect() {} };
  const had = [globalThis.window, globalThis.fetch];
  globalThis.window = { addEventListener() {}, removeEventListener() {}, AudioContext: class { constructor() { this.state = "interrupted"; } createGain() { return node; } resume() { woke++; return Promise.resolve(); } } };
  globalThis.fetch = () => Promise.reject(new Error("offline"));
  try {
    const { sfx } = await import("../js/sound.js?interrupted");
    sfx.play("correct", { force: true });
    assert.equal(woke, 1);
  } finally { [globalThis.window, globalThis.fetch] = had; }
});

test("the first game's notes lie under every dialog, and say what a page needs", () => {
  const z = (sel) => +css.match(new RegExp(`\\n\\s*\\.${sel} \\{[^}]*?z-index: (\\d+)`))[1];
  assert.ok(z("coachmark") < Math.min(z("settings-modal"), z("song-modal"), z("firstrun")));
  const note = cut("  guideMatch: {", "    got: null");
  assert.doesNotMatch(note, /every song on the page/i);
});
