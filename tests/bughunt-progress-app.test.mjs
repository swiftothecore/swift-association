// Progress and persistence bugs in app.js, each run against the code lifted out of the source.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { cmpRecords } from "../js/storage.js";

const source = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
function lift(context, ...names) {
  for (const name of names) {
    const match = source.match(new RegExp(`\\nfunction ${name}\\([\\s\\S]*?\\n}`));
    assert.ok(match, name);
    vm.runInContext(match[0], context);
  }
  return context;
}
// Arrays made inside a vm context have that realm's prototype, so compare plain copies.
const plain = (x) => JSON.parse(JSON.stringify(x));
// One statement of a long end path, picked out by a fragment only it contains.
function statement(fragment) {
  const line = source.split("\n").find((l) => l.includes(fragment));
  assert.ok(line, fragment);
  return line.trim();
}

test("a take's clock is read in the zone the take sheet files it under", () => {
  const c = lift(vm.createContext({ settings: { clock: "24" }, activeTimeZone: () => "Pacific/Kiritimati" }), "fmtClock");
  // 04:30 UTC is 18:30 on Kiritimati (UTC+14), whatever zone the machine running this is in.
  assert.equal(c.fmtClock(new Date("2026-12-16T04:30:00Z")), "18:30");
});

function movesHarness(board) {
  return lift(vm.createContext({
    MODES: { medium: { seconds: 10 }, relaxed: { seconds: 0 } },
    loadRecords: () => board, cmpRecords,
    localDayKeyOf: (iso) => String(iso).slice(0, 10),
  }), "storedDayKey", "recordMoves");
}
const row = (s, d, extra = {}) => ({ s, c: s, n: 13, m: "medium", t: "classic", d: d + "T12:00:00.000Z", tm: 60, ...extra });

test("a best older than the whole log has never been broken by the lower runs after it", () => {
  // The migrated "best so far" seed, and three later Normal runs under it (newest first).
  const c = movesHarness([{ score: 12, date: null }]);
  const hist = [row(11, "2026-03-03"), row(9, "2026-03-02"), row(5, "2026-03-01")];
  const moves = c.recordMoves("medium", hist, { n: 3 });
  assert.equal(moves.length, 1, JSON.stringify(moves));
  assert.equal(moves[0].score, 12);
  assert.equal(moves[0].take, null);
});

test("a record whose take fell off the capped log is not preceded by later, lower runs", () => {
  const c = movesHarness([{ score: 13, date: "2025-01-04", time: 50 }]);
  const hist = [row(11, "2026-03-03"), row(9, "2026-03-02"), row(6, "2026-03-01")];
  const moves = c.recordMoves("medium", hist, { n: 2199 });
  assert.deepEqual(plain(moves.map((m) => m.score)), [13]);
});

test("a record banked before the board kept verse bonus still gets its own take", () => {
  // The row carries v:3, the board entry written for it did not: the row outranks its own entry.
  const c = movesHarness([{ score: 12, date: "2026-03-02", time: 60 }]);
  const hist = [row(8, "2026-03-03"), row(12, "2026-03-02", { v: 3 }), row(7, "2026-03-01")];
  const moves = c.recordMoves("medium", hist, { n: 3 });
  assert.deepEqual(plain(moves.map((m) => [m.score, m.take])), [[7, 1], [12, 2]]);
});

test("an ordinary progression is untouched", () => {
  const c = movesHarness([{ score: 11, date: "2026-03-03", time: 60 }]);
  const hist = [row(11, "2026-03-03"), row(9, "2026-03-02"), row(5, "2026-03-01")];
  assert.deepEqual(plain(c.recordMoves("medium", hist, { n: 3 }).map((m) => [m.score, m.take])), [[5, 1], [9, 2], [11, 3]]);
});

test("after a Stats void the ticket's set date never predates the void", () => {
  const c = lift(vm.createContext({
    loadRecords: () => [{ score: 12, date: "2026-03-01" }, { score: 12, date: "2026-12-10" }],
    statsVoidedAt: () => "2026-12-01T09:00:00.000Z",
    localDayKeyOf: (iso) => String(iso).slice(0, 10), loadHistory: () => log,
  }), "storedDayKey", "statsHistory", "statsBestSetDate");
  let log = [{ s: 12, t: "classic", m: "medium", d: "2026-02-01T09:00:00.000Z" }];
  assert.equal(c.statsBestSetDate(["medium"], 12), "2026-12-10");
  log = [];
  c.statsVoidedAt = () => "";
  assert.equal(c.statsBestSetDate(["medium"], 12), "2026-03-01");
});

test("the ticket's date is the first game at that score, not the oldest of the five fastest", () => {
  const game = (d, over = {}) => ({ s: 13, t: "classic", m: "medium", d: d + "T09:00:00.000Z", ...over });
  const log = [game("2026-11-20"), game("2026-09-23"), game("2026-01-01", { m: "hard" }), game("2026-01-02", { t: "daily" }), game("2026-01-03", { s: 12 }), game("2026-01-04", { sw: 1 })];
  const c = lift(vm.createContext({
    loadRecords: () => ["2026-11-01", "2026-11-04", "2026-11-09", "2026-11-12", "2026-11-20"].map((date) => ({ score: 13, date })),
    statsVoidedAt: () => "", localDayKeyOf: (iso) => String(iso).slice(0, 10), loadHistory: () => log,
  }), "storedDayKey", "statsHistory", "statsBestSetDate");
  assert.equal(c.statsBestSetDate(["medium"], 13), "2026-09-23");
});

test("a dice pull that dealt a challenge still earns the dice charms", () => {
  const earned = [];
  const c = vm.createContext({
    challengeRunActive: true,   // startChallenge has already raised the sandbox by the time the pull is folded
    markDicePick: () => 13,
    // unlock()'s own sandbox gate, the part that dropped these two
    unlock: (id) => { if (!c.challengeRunActive) earned.push(id); },
  });
  lift(c, "foldDicePick");
  c.foldDicePick();
  assert.deepEqual(earned, ["play-first-dice-pick", "play-13-dice-picks"]);
  assert.equal(c.challengeRunActive, true, "the challenge's own sandbox is put back");
});

test("Finally Clean needs a run that actually offered the hint ladder", () => {
  const c = lift(vm.createContext({ settings: {}, currentMode: { hint: true, lyricOnly: false } }), "runOfferedHints");
  assert.equal(c.runOfferedHints(), true);
  c.settings.enableHints = false;
  assert.equal(c.runOfferedHints(), false, "hints switched off in Settings offer nothing to resist");
  c.settings.enableHints = true;
  c.currentMode = { hint: true, lyricOnly: true };
  assert.equal(c.runOfferedHints(), false, "every page sung: hintsAllowed never shows the ladder");
  assert.match(statement('unlock("perfect-13-no-hints-used")'), /runOfferedHints\(\)/);
});

test("Knowing All The Words refuses a Lyric Lover win that leaned on a fuzzy line", () => {
  // The premise: a whole line typed with one slip still grades "perfect" on coverage alone.
  const g = lift(vm.createContext({ RECALL_TIER_MIN_WORDS: 3, RECALL_GOOD: 0.5, RECALL_PERFECT: 0.9, WHOLE_VERSE_LINES: 4 }), "gradeSpanOn");
  assert.equal(g.gradeSpanOn("we are never ever gettin back togther", "we are never ever gettin back together", 1).tier, "perfect");
  const earned = [];
  const c = vm.createContext({
    rewardRun: true, c: { rule: "verse" }, won: true, score: 8, gameVersePerfect: 8, gameFuzzyMatches: 1,
    verseKeepsake: [{ out: 0 }, { out: 1 }], unlock: (id) => earned.push(id),
  });
  vm.runInContext(statement('unlock("win-lyric-lover-all-lines-word-perfect")'), c);
  assert.deepEqual(earned, []);
  c.gameFuzzyMatches = 0;
  vm.runInContext(statement('unlock("win-lyric-lover-all-lines-word-perfect")'), c);
  assert.deepEqual(earned, [], "a line one word out counts for the card, and is still not word-perfect");
  c.verseKeepsake = [{ out: 0 }];
  vm.runInContext(statement('unlock("win-lyric-lover-all-lines-word-perfect")'), c);
  assert.deepEqual(earned, ["win-lyric-lover-all-lines-word-perfect"]);
});

test("Album Focus's champagne coupe is one short of this difficulty's best, not the album's", () => {
  const near = [];
  const c = vm.createContext({
    devNoLog: false, rec: { best: 13, diffs: { easy: 13, ultra: 5 } }, diff: "ultra", score: 12,
    noteNearMiss: (best, s) => near.push([best, s]),
  });
  // endAlbumFocus's own call: the only one that reads the album record `rec`.
  const line = source.split("\n").find((l) => l.includes("noteNearMiss(") && l.includes("rec.") && l.includes("score)"));
  assert.ok(line);
  vm.runInContext(line.trim(), c);
  assert.deepEqual(near, [[5, 12]], "an Ultra 12 over an Ultra 5 is a new best, not a near miss of the Easy 13");
});

test("quitting a Daily on its last verdict does not earn the jewel bathtub", () => {
  const got = [];
  const c = vm.createContext({
    devNoLog: false, dailySurrendered: false, gameType: "daily",
    roundLocked: true, round: 13, roundResults: Array(13).fill(true), runCarry: null,
    isGameOver: () => c.round >= 13, earnSticker: (id) => got.push(id),
  });
  if (/\nfunction runOver\(/.test(source)) lift(c, "runOver");
  vm.runInContext("const ownResults = roundResults.slice(runCarry ? runCarry.from : 0);\n" + statement('ownResults.every(Boolean)) earnSticker("jewel-bathtub")'), c);
  assert.deepEqual(got, [], "the run is over and is finalised as a full Daily");
  // Walking out part-way through a perfect Daily still earns it.
  const c2 = vm.createContext({
    devNoLog: false, dailySurrendered: false, gameType: "daily",
    roundLocked: false, round: 6, roundResults: Array(5).fill(true), runCarry: null,
    isGameOver: () => false, earnSticker: (id) => got.push(id),
  });
  if (/\nfunction runOver\(/.test(source)) lift(c2, "runOver");
  vm.runInContext("const ownResults = roundResults.slice(runCarry ? runCarry.from : 0);\n" + statement('ownResults.every(Boolean)) earnSticker("jewel-bathtub")'), c2);
  assert.deepEqual(got, ["jewel-bathtub"]);
});
