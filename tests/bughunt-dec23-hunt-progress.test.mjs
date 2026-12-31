// What a run writes and what reads it back: the finds of a run left part-way, the charms read off
// the catalogue tally, the pinned goal's door and the Daily's seal. Each drives the real function.
import test from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";
import * as feats from "../js/charmfeats.js";

const APP = "../../js/app.js";

function memory(seed = {}) {
  const values = new Map(Object.entries(seed));
  return {
    get length() { return values.size; }, key: (i) => [...values.keys()][i] ?? null,
    getItem: (k) => values.get(k) ?? null, setItem: (k, v) => { values.set(k, String(v)); }, removeItem: (k) => { values.delete(k); },
  };
}
globalThis.localStorage = memory();
const storage = await import("../js/storage.js");

/* ---------- A challenge left part-way ---------- */

const doubleTrouble = (over = {}) => ({
  devNoLog: false, runFolded: false, gameType: "challenge", runCarry: null, runProgressId: "c1", challengeRunActive: true,
  currentChallenge: { id: "double-trouble", rule: "multi" }, currentMode: { id: "medium" }, score: 1,
  roundResults: [true, false], roundSongs: ["Fifteen", null], roundAlbums: ["Fearless", null], roundWords: ["kiss", "gold"],
  roundMultiNamed: [[{ title: "Love Story", album: "Fearless" }], []],
  seaRuleActive: () => false, oddOneRuleActive: () => false, commonRuleActive: () => false,
  consumeRunCheckpoint: () => true, clearRunCheckpoint() {}, boardMode: () => "medium", checkLifetimeLadders() {},
  recordGameTally: storage.recordGameTally, recordWordSongs: storage.recordWordSongs, loadSongTally: storage.loadSongTally, nemesisWord: storage.nemesisWord,
  foldsCatalogue: () => true, ...over,
});

test("a challenge left part-way keeps the songs it found, as an Album Focus run does", () => {
  globalThis.localStorage = memory();
  const noted = [];
  const env = doubleTrouble({ noteUnfinished: (...a) => noted.push(a) });
  lift(APP, ["foldRunProgress", "multiNamedRows", "foldCatalogue", "recallsOwnSongs"], env).foldRunProgress();
  const tally = storage.loadSongTally();
  assert.deepEqual(tally.songs, { Fifteen: 1, "Love Story": 1 }, "both songs named on the page are found");
  assert.deepEqual(tally.words, { kiss: 1 }, "the page's word counts once");
  assert.deepEqual(tally.misses, { gold: 1 });
  assert.deepEqual(noted, [], "a challenge has no board to note an unfinished run on");
});

test("a challenge left by a link keeps its finds too", () => {
  globalThis.localStorage = memory();
  const session = memory();
  const env = doubleTrouble({
    sessionStorage: session, localStorage: globalThis.localStorage, performance: { getEntriesByType: () => [{ type: "navigate" }] },
    RUN_CHECKPOINT_KEY: "cp", RUN_RECEIPTS_KEY: "rc", TAB_ID: "t", noteUnfinished() { assert.fail("noted on a board"); },
  });
  const page = lift(APP, ["checkpointRunProgress", "recoverRunProgress", "consumeRunCheckpoint", "clearRunCheckpoint", "runCheckpointReceipts",
    "multiNamedRows", "recallsOwnSongs"], env);
  page.checkpointRunProgress(false, true);
  assert.equal(page.recoverRunProgress(), true);
  assert.deepEqual(storage.loadSongTally().songs, { Fifteen: 1, "Love Story": 1 });
});

/* ---------- The first-find ribbon on a page that takes several songs ---------- */

test("every new song named on a Double Trouble page wears the first-find ribbon, and only once", () => {
  globalThis.localStorage = memory();
  storage.recordGameTally([{ correct: true, title: "Style", album: "1989", word: "red" }]);
  const other = (title) => ({ title, album: "Fearless" });
  const env = {
    devFirstFind: false, devNotFound: false, round: 1, foldsCatalogue: () => true, loadSongTally: storage.loadSongTally, nemesisWord: storage.nemesisWord,
    namedAmong: (named, title) => (named || []).some((n) => n && n.title === title),
    roundSongs: ["Fifteen"], roundMultiNamed: [[other("Love Story")]],
  };
  const { isFirstFind, isNotFound } = lift(APP, ["isFirstFind", "isNotFound", "foundBefore"], env);
  assert.equal(isFirstFind({ title: "Fifteen" }), true, "the song that closed the page");
  assert.equal(isFirstFind({ title: "Love Story" }), true, "the song named before it is found too");
  // The page after: Love Story is no longer new, nor one the player has never found.
  Object.assign(env, { round: 2, roundSongs: ["Fifteen", "Love Story"], roundMultiNamed: [[other("Love Story")], [other("Style")]] });
  assert.equal(isFirstFind({ title: "Love Story" }), false);
  assert.equal(isFirstFind({ title: "Style" }), false, "in the songbook already");
  assert.equal(isNotFound({ title: "Love Story" }), false, "named a page ago, so not a song still to find");
  // A page lost one song short still found the ones it took.
  Object.assign(env, { round: 3, roundSongs: ["Fifteen", "Love Story", null], roundMultiNamed: [[], [], [other("Hey Stephen")]] });
  assert.equal(isFirstFind({ title: "Hey Stephen" }), true);
});

/* ---------- A Daily never gone back to ---------- */

test("a Daily left part-way and never gone back to keeps the songs it found", () => {
  const left = { version: 2, startDate: "2026-12-22", round: 2, roundResults: [true, false], roundSongs: ["Mirrorball", null],
    roundAlbums: ["folklore", "Red"], roundWords: ["shine", "gold"] };
  globalThis.localStorage = memory();
  storage.saveDailyProgress("2026-12-22", left);
  assert.ok(storage.loadDailyProgress("2026-12-22"), "still there to pick up on its own day");
  assert.deepEqual(storage.loadSongTally().songs, {}, "and not counted while it can be");
  storage.loadDailyProgress("2026-12-23");   // the front page, the next morning
  assert.deepEqual(storage.loadSongTally().songs, { Mirrorball: 1 });
  assert.deepEqual(storage.loadSongTally().misses, { gold: 1 });
  assert.deepEqual(storage.loadWordSongs(), { shine: { Mirrorball: 1 } });
  storage.loadDailyProgress("2026-12-23");
  assert.deepEqual(storage.loadSongTally().songs, { Mirrorball: 1 }, "once");

  // A day that was finished folded its own pages at its end.
  globalThis.localStorage = memory();
  storage.saveDailyProgress("2026-12-22", left);
  storage.saveDailyResult("2026-12-22", { score: 9 });
  storage.loadDailyProgress("2026-12-23");
  assert.deepEqual(storage.loadSongTally().songs, {});

  // One still being played past midnight folds at its own end, so its record is not taken from it.
  globalThis.localStorage = memory();
  storage.saveDailyProgress("2026-12-22", left);
  storage.claimDailyRun("2026-12-22", "tab-a");
  storage.loadDailyProgress("2026-12-23");
  assert.deepEqual(storage.loadSongTally().songs, {});
  assert.ok(storage.loadDailyProgress("2026-12-22"));
  // Nor from a laptop that slept past midnight on it, whose claim is hours old when it wakes.
  storage.claimDailyRun("2026-12-22", "tab-a", Date.now() - 6 * 3600e3);
  storage.loadDailyProgress("2026-12-23");
  assert.deepEqual(storage.loadSongTally().songs, {});
  // The next Daily takes the claim, and the day before it is put away.
  storage.claimDailyRun("2026-12-23", "tab-b");
  storage.loadDailyProgress("2026-12-23");
  assert.deepEqual(storage.loadSongTally().songs, { Mirrorball: 1 });
});

/* ---------- The Daily's seal going on ---------- */

test("sealing Daily results does not cover the old Dailies already read", () => {
  // A day saved before results kept `revealed`, and one from since, both played with the seal off.
  globalThis.localStorage = memory();
  storage.saveDailyResult("2026-07-04", { score: 11, roundResults: [], roundAlbums: [] });
  storage.saveDailyResult("2026-12-01", { score: 8, revealed: true });
  const settings = { hideDailyScore: false };
  let press;
  const seal = { dataset: { toggle: "hideDailyScore" }, addEventListener: (_, fn) => { press = fn; } };
  const env = {
    settings, dailyPlayedDates: storage.dailyPlayedDates, loadDailyResult: storage.loadDailyResult, saveDailyResult: storage.saveDailyResult,
    saveSettings() {}, applySettings() {}, renderSettingsBody() {}, redrawUnderSettings() {}, dailyResultIsSealed: () => false,
    $: (id) => (id === "settingsBody" ? { querySelectorAll: (q) => (q === "[data-toggle]" ? [seal] : []), querySelector: () => null } : null),
  };
  lift(APP, ["wireSettingsBody", "markDailiesRevealed"], env).wireSettingsBody();
  press();
  assert.equal(settings.hideDailyScore, true);
  assert.deepEqual(lift(APP, "statsSealedDailyDates", env).statsSealedDailyDates(), [], "Stats and the songbook stay open");
  storage.saveDailyResult("2026-12-24", { score: 12, revealed: false });
  assert.deepEqual(env.statsSealedDailyDates(), ["2026-12-24"], "the next one played is sealed");
});

/* ---------- The charms read off the lifetime tally ---------- */

// One page of "gold", ended by the real end path over a real tally. Whatever the ending draws
// afterwards is stubbed; everything it unlocks is kept.
function endedRun(name, { misses, songs = {}, words = {}, correct, over = {} }) {
  globalThis.localStorage = memory();
  const rows = (map, row) => Object.entries(map).flatMap(([k, n]) => Array(n).fill(row(k)));
  storage.recordGameTally([...rows(misses, (word) => ({ correct: false, title: null, album: null, word })),
    ...rows(songs, (title) => ({ correct: true, title, album: "Red", word: null })),
    ...rows(words, (word) => ({ correct: true, title: null, album: null, word }))]);
  const got = [];
  const env = doubleTrouble({
    unlock: (id) => got.push(id), noteUnfinished() {}, feats, grudgesSettled: storage.grudgesSettled, round: 1, runFolded: false,
    roundResults: [correct], roundSongs: [correct ? "Style" : null], roundAlbums: ["1989"], roundWords: ["gold"], roundMultiNamed: [],
    MEAN_GRUDGE: 5, playableWords: ["gold", "rain"], releasedSongs: () => [{ title: "Style" }, { title: "Red" }],
    topTallyEntry: (o) => { const [key, count] = Object.entries(o || {}).sort((a, b) => b[1] - a[1])[0] || []; return key ? { key, count } : null; },
    checkSongKeepsakes() {}, currentMode: { id: "medium", seconds: 10 }, hintsUsed: 0, gameTimedRounds: 0, ...over,
  });
  const helpers = ["foldCatalogue", "checkTallyCharms", "checkGrudgeCharms", "recallsOwnSongs", "multiNamedRows"];
  lift(APP, [name, ...helpers], env)[name]();
  return got;
}
const FOCUS = { gameType: "album", focusAlbum: "1989", focusDifficulty: "medium", ALBUM_FOCUS_TARGET: 10, challengeRunActive: false,
  albumFocusRecord: () => ({ diffs: {} }), recordGameMetrics: () => ({ noTimeoutStreak: 0 }), recordAlbumFocusRun: () => ({ diffs: {} }) };

test("an Album Focus run that answers the word that keeps beating you earns the charms for it", () => {
  const got = endedRun("endAlbumFocus", { misses: { gold: 5 }, correct: true, over: FOCUS });
  assert.ok(got.includes("answer-word-missed-in-earlier-game"), "The Moment I Knew");
  assert.ok(got.includes("answer-nemesis-word"), "The Cycle Ends");
});

test("a third miss of one word counts whichever run it falls in, a quit included", () => {
  assert.ok(endedRun("endAlbumFocus", { misses: { gold: 2 }, correct: false, over: FOCUS }).includes("miss-same-word-in-3-games"));
  assert.ok(endedRun("foldRunProgress", { misses: { gold: 2 }, correct: false }).includes("miss-same-word-in-3-games"));
  assert.ok(!endedRun("foldRunProgress", { misses: { gold: 1 }, correct: false }).includes("miss-same-word-in-3-games"));
});

test("a quit that finds the last song, or is dealt the five hundredth word, earns the charm the songbook is showing", () => {
  const many = Array.from({ length: 499 }, (_, i) => "w" + i);
  const got = endedRun("foldRunProgress", { misses: Object.fromEntries(many.map((w) => [w, 1])), songs: { Red: 1 }, correct: true,
    over: { gameType: "classic", playableWords: ["gold", "never", ...many] } });
  assert.ok(got.includes("answer-every-catalogue-song"));
  assert.ok(got.includes("be-dealt-500-words"));
});

test("a challenge left part-way that answers the nemesis earns the charms the page has just said finally over", () => {
  const got = endedRun("foldRunProgress", { misses: { gold: 5 }, correct: true });
  assert.ok(got.includes("answer-nemesis-word") && got.includes("answer-word-missed-in-earlier-game"));
});

/* ---------- The Out Of The Woods polaroid ---------- */

test("Out Of The Woods named first on a Double Trouble page keeps the four-game run going", () => {
  let run = 3;
  const earned = [];
  const env = {
    devNoLog: false, foldsCatalogue: () => true, runCarry: null, woodsBeforeLastGame: 0,
    loadWoodsRun: () => run, saveWoodsRun: (n) => { run = n; }, earnPolaroid: (id) => earned.push(id),
    roundSongs: ["Style"], roundMultiNamed: [[{ title: "Out Of The Woods", album: "1989" }]],
  };
  lift(APP, "noteWoodsGame", env).noteWoodsGame();
  assert.equal(run, 4);
  assert.deepEqual(earned, ["out-of-the-woods"]);
  Object.assign(env, { roundMultiNamed: [[{ title: "Clean", album: "1989" }]] });
  env.noteWoodsGame();
  assert.equal(run, 0, "a game without it still ends the run");
});

/* ---------- The pinned goal for beating your best ---------- */

test("the goal to beat your best never deals a difficulty whose best is already thirteen", async () => {
  const { MODES, ACH_BY_ID, BONUS_GAMES, TOTAL_ROUNDS } = await import("../js/config.js");
  const dealt = (bests) => lift(APP, ["goalEntries", "goalDoors"], {
    MODES, BONUS_GAMES, TOTAL_ROUNDS, buildRandomPool: () => Object.keys(bests).map((mode) => ({ cat: "difficulty", mode })),
    loadRecords: (mode) => (bests[mode] ? [{ score: bests[mode] }] : []),
  }).goalEntries(ACH_BY_ID["beat-personal-best-score"].earn).map((e) => e.mode);
  assert.deepEqual(dealt({ easy: 13, medium: 13, hard: 0, ultra: 0 }), ["hard", "ultra"], "a new board can still set a best to beat");
  assert.deepEqual(dealt({ easy: 13, medium: 9, hard: 0 }), ["medium"], "a best with room comes first");
  assert.deepEqual(dealt({ easy: 13, medium: 13 }), ["easy", "medium"], "never an empty shelf");
});

test("a Daily answered to its last page waits to be filed, and is not swept into the songbook first", () => {
  const settled = { version: 2, startDate: "2026-12-22", round: 13, settled: true, roundResults: Array(13).fill(true),
    roundSongs: Array(13).fill("Mirrorball"), roundAlbums: Array(13).fill("folklore"), roundWords: Array(13).fill("shine") };
  globalThis.localStorage = memory();
  storage.saveDailyProgress("2026-12-22", settled);
  storage.loadDailyProgress("2026-12-23");
  // Its own ending writes these songs. Counted here as well, every one of them would be in twice.
  assert.deepEqual(storage.loadSongTally().songs, {});
  assert.equal(storage.leftDailyDay(), "2026-12-22");
});
