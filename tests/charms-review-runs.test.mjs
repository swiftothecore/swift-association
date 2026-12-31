// The charms read as a game ends, or is left, off the charms review of 2026-12-31. Each test drives the
// real function: the feat earns the charm, and the near miss the review found no longer does.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import * as feats from "../js/charmfeats.js";
import { ACHIEVEMENTS, ACH_GROUP_OF, ACH_ID_MIGRATIONS, ACH_KEY, BONUS_ENDLESS_RUNGS, EXPLORER_TOKENS, MEAN_GRUDGE, MODES, PRESS_FLOURISH_RIDE, SHELF_TYPES, TOTAL_ROUNDS } from "../js/config.js";

const APP = "../../js/app.js";
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
function memory(seed = {}) {
  const values = new Map(Object.entries(seed));
  return {
    get length() { return values.size; }, key: (i) => [...values.keys()][i] ?? null,
    getItem: (k) => values.get(k) ?? null, setItem: (k, v) => { values.set(k, String(v)); }, removeItem: (k) => { values.delete(k); },
  };
}
globalThis.localStorage = memory();
const storage = await import("../js/storage.js");
const THREE = "earn-3-achievements-one-run", NEMESIS = "answer-nemesis-word", KNEW = "answer-word-missed-in-earlier-game";
const ids = new Set(ACHIEVEMENTS.map((a) => a.id));

/* ---------- A finished Classic, Daily, or Infinite game ---------- */

const el = () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} }, querySelector: () => null });
// endGame over a run of `right` pages out of thirteen, each answered in `secs`. The charms it gives.
function ended({ right = 13, secs = 5, mode = "medium", ...over } = {}) {
  const got = [], results = over.roundResults || Array.from({ length: 13 }, (_, i) => i < right);
  const env = {
    gameType: "classic", sameNow: () => null, currentMode: MODES[mode], round: results.length, score: results.filter(Boolean).length,
    roundResults: results, roundSongs: [], roundAlbums: [], roundWords: [], roundRejects: [], roundTimes: results.map(() => secs), roundTyped: results.map(() => true),
    roundFirstPick: [], roundVerseTier: [], runCarry: null, devNoLog: false, hintsUsed: 0, verseBonus: 0, settings: {}, TOTAL_ROUNDS, FINALE_ERAS: ["gold"],
    STUDIO_ALBUMS: ["Red"], ALBUM_ERA: {}, gameTimeSum: secs * results.length, gameTimeouts: 0, gameHitRedZone: false, gameHitHalfClock: false, lives: 0,
    loadHistory: () => [], boardMode: () => mode, foldCatalogue: () => ({ songs: {}, misses: {}, words: {} }), recordGameMetrics: () => ({}),
    loadStats: () => ({ scoreCounts: {}, best: 0 }), albumPalette: () => ({}), dailyResultIsSealed: () => false, relaxedStopwatch: () => null, hasTriangle: () => false,
    loadRecords: () => [], tallyTail: () => [], getPlayerName: () => "x", distinctStudioAlbumsHit: () => 0, longestAlbumRun: () => 0, recoveryCount: () => 0,
    longestBTitleRun: () => 0, loadDailyResult: () => null, todayKey: () => "2026-12-31", $: el, feats, runOfferedHints: () => false,
    insertRecord: () => ({ isBest: false }), bumpDailyStreak: () => ({ current: 1 }), unlock: (id) => got.push(id), ...over,
  };
  lift(APP, "endGame", env).endGame();
  return got;
}
const CLOCK = ["answer-all-13-rounds-under-3s", "average-under-3s-per-answer", "finish-without-timer-red-zone"];

test("thirteen wrong songs sent quickly are no longer three charms for being good with the clock", () => {
  for (const right of [0, 6]) assert.deepEqual(ended({ right, secs: 1 }).filter((id) => CLOCK.includes(id)), [], `${right}/13`);
  assert.deepEqual(ended({ right: 7, secs: 1 }).filter((id) => CLOCK.includes(id)).sort(), [...CLOCK].sort());
  assert.ok(ended({ right: 0, secs: 1 }).includes("finish-with-no-timeouts"), "Fearless stays a starter");
  // Won, and slow, or into the red.
  assert.ok(!ended({ right: 13, secs: 4 }).includes("average-under-3s-per-answer"));
  assert.ok(!ended({ right: 13, secs: 1, gameHitRedZone: true }).includes("finish-without-timer-red-zone"));
});

test("It's Half Full is not won on a fifteen second clock", () => {
  const HALF = "win-without-clock-dropping-below-half";
  for (const mode of ["medium", "hard", "ultra"]) assert.ok(ended({ right: 7, mode }).includes(HALF), mode);
  assert.ok(!ended({ right: 13, mode: "easy" }).includes(HALF));
  assert.ok(!ended({ right: 13, mode: "medium", gameType: "daily" }).includes(HALF), "the Daily borrows Normal's id and gives Easy's clock");
  assert.ok(!ended({ right: 13, mode: "medium", gameHitHalfClock: true }).includes(HALF));
  assert.ok(!ended({ right: 6, mode: "medium" }).includes(HALF));
});

test("a full Lyricist game on a friend's thirteen words is a Lyricist game", () => {
  const LYRICIST = "finish-lyricist-game", friend = { words: [] };
  assert.ok(ended({ mode: "lyricist", sameNow: () => friend }).includes(LYRICIST));
  assert.ok(!ended({ mode: "lyricist", sameNow: () => friend }).includes("perfect-13-lyricist"), "still nothing for the score");
  assert.ok(ended({ mode: "lyricist", right: 0 }).includes(LYRICIST));
  assert.ok(!ended({ mode: "medium", sameNow: () => friend }).includes(LYRICIST));
  assert.ok(!ended({ mode: "lyricist", gameType: "infinite", roundResults: [false] }).includes(LYRICIST));
});

test("the Infinite pages are given as they are turned to, and no longer as the run ends", () => {
  const PAGES = Object.values(feats.INFINITE_PAGE_CHARMS);
  assert.deepEqual(ended({ gameType: "infinite", roundResults: Array(89).fill(true) }).filter((id) => PAGES.includes(id)), []);
  // The page turn itself, from the page before.
  const turned = (from, gameType = "infinite") => {
    const got = [];
    lift(APP, "advanceRound", { gameType, round: from, feats, currentSongs: [], usedWords: [], roundHinted: [], roundRejects: [], unlock: (id) => got.push(id),
      validSongs: () => [], $: () => ({ parentNode: { classList: { add() {}, remove() {}, contains: () => false }, dataset: {}, removeAttribute() {}, querySelectorAll: () => [], style: { removeProperty() {} } },
        style: {}, classList: { add() {}, remove() {}, toggle() {} }, dataset: {} }) }).advanceRound();
    return got.filter((id) => PAGES.includes(id));
  };
  assert.deepEqual(turned(21), ["reach-round-22-infinite"]);
  assert.deepEqual(turned(49), ["reach-round-50-infinite"]);
  assert.deepEqual(turned(88), ["reach-round-89-infinite"]);
  for (const from of [19, 20, 22, 48, 87]) assert.deepEqual(turned(from), [], `page ${from + 1}`);
  assert.deepEqual(turned(21, "custom"), [], "an endless Custom run has a rung of its own");
});

/* ---------- Three Times ---------- */

// The real unlock and everything it counts with, over a notebook that already holds `held`.
function game(held = [], over = {}) {
  const env = {
    currentAchId: storage.currentAchId, pageLeft: false, devNoLog: false, challengeRunActive: false, CHALLENGE_ACH_IDS: new Set(ACHIEVEMENTS.filter((a) => ACH_GROUP_OF[a.id] === "challenges").map((a) => a.id)),
    ACH_BY_ID: Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a])), earnedAchievements: Object.fromEntries(held.map((id) => [id, "2026-01-01"])),
    loadAchievements: () => ({}), saveAchievements() {}, newlyUnlocked: [], newlyFound: [], runFeats: [], bonusGame: null, bonusEnded: false, gameType: "classic",
    dailySealHolding: false, dailySealHeld: [], sealed: false, dailyRunDate: null, saved: {}, feats, screen: "game", lastSkillFold: null, heldResultLists: null,
    HELD_POLAROID: "polaroid:", HELD_STICKER: "sticker:", HELD_SKILL: "skill:", todayKey: () => "2026-12-31", ...over,
  };
  env.activeScreenName = () => env.screen;
  env.dailyResultIsSealed = () => env.sealed;
  env.loadDailyResult = (d) => env.saved[d];
  env.saveDailyResult = (d, r) => { env.saved[d] = r; };
  env.checkMetaAchievements = () => env.checkRunFeats();   // the one of its checks these are about
  lift(APP, ["unlock", "onOwnRun", "noteRunFeat", "checkRunFeats", "holdSealedCharm", "releaseSealedDailyCharms", "giveBackResultLists", "runFindsSnapshot", "restoreRunFinds"], env);
  return env;
}
const FEATS = ["perfect-13", "streak-5", "streak-10", "finish-with-no-timeouts"];

test("Three Times counts feats whose charms are already held, so it can always be won", () => {
  // Everything but this one, and the charm for all of them.
  const all = ACHIEVEMENTS.map((a) => a.id).filter((id) => id !== THREE);
  const env = game(all);
  env.unlock("streak-5"); env.unlock("streak-5"); env.unlock("streak-10");
  assert.ok(!env.earnedAchievements[THREE], "the same feat twice is one feat");
  env.unlock("perfect-13");
  assert.ok(env.earnedAchievements[THREE]);
  assert.deepEqual(env.newlyUnlocked, [THREE]);
  // And it is over with: one more feat neither gives it again nor goes round in circles.
  env.unlock("finish-with-no-timeouts");
  assert.deepEqual(env.newlyUnlocked, [THREE]);
});

test("Three Times lands after the third charm when they are new", () => {
  const env = game();
  FEATS.slice(0, 3).forEach((id) => env.unlock(id));
  assert.deepEqual(env.newlyUnlocked, [...FEATS.slice(0, 3), THREE]);
});

test("running totals, turning up, and things off the page are not feats of a game", () => {
  for (const third of ["open-settings-menu", "play-5-games", "first-game-finished", "first-daily-finished", "answer-500-rounds-correct-lifetime", "daily-streak-7",
    "beat-first-album-focus", "defeat-first-challenge", "earn-13-achievements", "submit-taylor-swift", "save-first-bracelet-keepsake", "find-404-page"]) {
    for (const held of [[], [third]]) {
      const env = game(held);
      env.unlock("streak-5"); env.unlock("streak-10"); env.unlock(third);
      assert.ok(env.earnedAchievements[third]);
      assert.ok(!env.earnedAchievements[THREE], third);
    }
  }
  // A board can be told that this run did it.
  const env = game(["beat-first-album-focus"]);
  env.unlock("streak-5"); env.unlock("streak-10");
  env.unlock("beat-first-album-focus", false);
  assert.ok(!env.earnedAchievements[THREE]);
  env.unlock("beat-first-album-focus", true);
  assert.ok(env.earnedAchievements[THREE]);
});

test("every charm left out of Three Times is a charm there is, and enough are left in", () => {
  for (const id of feats.NOT_A_RUN_FEAT) assert.ok(ids.has(id), id);
  assert.ok(feats.NOT_A_RUN_FEAT.has(THREE), "or it would count itself");
  // Whatever says it adds up over games is on the list. The shelf's never get as far as being asked.
  for (const a of ACHIEVEMENTS) if (!["bonus", "ruthless"].includes(ACH_GROUP_OF[a.id]) && /in total|over as many games|Over time|^Earn |days of the week|different days|all twelve/i.test(a.desc)) assert.ok(feats.NOT_A_RUN_FEAT.has(a.id), a.id);
});

test("an encore does not count the streak it carried in", () => {
  // The page's own two lines, over a run whose first `from` pages were a classic game's.
  const lines = app.match(/const infStreak = [^\n]*|if \(correctStreak >= (?:5|10)\) unlock\([^\n]*/g).join("\n");
  const page = (correctStreak, round, runCarry) => { const got = []; new Function("correctStreak", "round", "runCarry", "unlock", lines)(correctStreak, round, runCarry, (id, own) => got.push([id, own])); return got; };
  assert.deepEqual(page(14, 14, { from: 13 }), [["streak-5", false], ["streak-10", false]]);
  assert.deepEqual(page(18, 18, { from: 13 }), [["streak-5", true], ["streak-10", false]]);
  assert.deepEqual(page(10, 10, null), [["streak-5", true], ["streak-10", true]]);
});

test("a feat counts toward the game on the page and no other", () => {
  const off = (over) => { const env = game([], over); FEATS.forEach((id) => env.unlock(id)); return !env.earnedAchievements[THREE]; };
  assert.ok(off({ bonusGame: { id: "nashville" }, screen: "bonusplay" }), "the shelf");
  assert.ok(off({ gameType: "ruthless" }), "the Ruthless Game");
  assert.ok(off({ screen: "start" }), "the desk");
  assert.ok(off({ devNoLog: true }), "a run that keeps nothing");
  // A shelf game opened over a results page gives the page its own count back.
  const env = game();
  env.unlock("streak-5"); env.unlock("streak-10");
  Object.assign(env, { heldResultLists: { newlyUnlocked: env.newlyUnlocked, newlyFound: [], lastSkillFold: null, runFeats: env.runFeats }, runFeats: [], newlyUnlocked: [] });
  env.giveBackResultLists();
  assert.deepEqual(env.runFeats, ["streak-5", "streak-10"]);
  assert.match(app, /heldResultLists = \{ newlyUnlocked, newlyFound, lastSkillFold, runFeats \};\n {2}newlyUnlocked = \[\];\n {2}runFeats = \[\];/);
  assert.equal(app.match(/newlyUnlocked = \[\];\n +runFeats = \[\];/g).length, 3, "emptied wherever the charms are");
});

test("inside a challenge Three Times waits for the sandbox to come down", () => {
  const env = game([], { challengeRunActive: true, gameType: "challenge" });
  env.unlock("streak-5");
  assert.deepEqual(env.runFeats, [], "a charm the sandbox turned away is not a feat");
  ["bank-press-your-luck-pot-5-pages-deep", "defeat-challenge-no-misses", "sing-both-words-in-one-line"].forEach((id) => env.unlock(id));
  assert.ok(!env.earnedAchievements[THREE]);
  env.challengeRunActive = false;
  env.checkMetaAchievements();   // as endChallenge and quitGame do
  assert.ok(env.earnedAchievements[THREE]);
});

test("a sealed Daily keeps Three Times behind its seal, and the tear lets it go", () => {
  const env = game(FEATS, { gameType: "daily", dailyRunDate: "2026-12-31", saved: { "2026-12-31": { score: 13 } } });
  env.unlock("streak-5");
  Object.assign(env, { sealed: true, dailySealHolding: true });
  env.unlock("perfect-13"); env.unlock("finish-with-no-timeouts");
  assert.ok(!env.earnedAchievements[THREE], "it said something was done under the seal");
  assert.deepEqual(env.dailySealHeld, [THREE]);
  Object.assign(env, { dailySealHolding: false, screen: "results" });
  env.unlock("open-settings-menu");
  assert.ok(!env.earnedAchievements[THREE]);
  env.sealed = false;
  env.releaseSealedDailyCharms("2026-12-31");
  assert.ok(env.earnedAchievements[THREE]);
});

test("a charm sealed or pinned under an old name is still that charm", () => {
  const env = game([], { saved: { "2026-12-30": { score: 9, held: ["recall-100-lyric-lines-word-perfect", "be-dealt-every-prompt-word", "tap-desk-mug-1000-times"] } }, dailyPlayedDates: () => ({ "2026-12-30": 9 }) });
  env.releaseSealedDailyCharms();
  assert.deepEqual(Object.keys(env.earnedAchievements).sort(), ["be-dealt-500-words", "recall-300-lyric-lines-word-perfect"]);
  globalThis.localStorage = memory({ "swiftSongAssociation.pinnedGoal": JSON.stringify({ id: "survive-20-rounds-infinite", at: 5 }) });
  assert.deepEqual(storage.loadGoal(), { id: "reach-round-50-infinite", at: 5 });
  // A backup from before the ids were renamed twice counts what it will give back.
  const chains = Object.keys(ACH_ID_MIGRATIONS).filter((id) => ACH_ID_MIGRATIONS[ACH_ID_MIGRATIONS[id]]);
  assert.ok(chains.length >= 6);
  const file = { [ACH_KEY]: JSON.stringify(Object.fromEntries(chains.map((id) => [id, "2026-01-01"]))) };
  globalThis.localStorage = memory(file);
  assert.equal(storage.notebookFigures(file).charms, Object.keys(storage.loadAchievements()).length);
  globalThis.localStorage = memory();
});

test("a Daily picked up again remembers what its first pages did, held charms and all", () => {
  const first = game(FEATS, { gameType: "daily" });
  first.unlock("streak-5"); first.unlock("streak-10");
  const kept = JSON.parse(JSON.stringify(first.runFindsSnapshot()));
  const again = game(FEATS, { gameType: "daily" });
  again.restoreRunFinds(kept);
  again.unlock("perfect-13");
  assert.ok(again.earnedAchievements[THREE]);
  // One set aside by the version before has only its new charms to go by.
  const old = game(["streak-5", "open-settings-menu"], { gameType: "daily" });
  old.restoreRunFinds({ unlocked: ["streak-5", "open-settings-menu"], found: [] });
  assert.deepEqual(old.runFeats, ["streak-5"]);
});

/* ---------- The nemesis ---------- */

const tally = (misses, words = {}) => {
  globalThis.localStorage = memory();
  storage.recordGameTally([...Object.entries(misses).flatMap(([word, n]) => Array(n).fill({ correct: false, word })), ...Object.keys(words).map((word) => ({ correct: true, title: "Red", word }))]);
};
const page = (word, correct = true) => ({ correct, word, title: correct ? "Red" : null, album: null });

test("a grudge is five misses, and an answer is what settles it", () => {
  tally({ gold: 5, rain: 1 });
  assert.deepEqual(storage.grudgesSettled([page("gold")]), { nemesis: true, missed: true });
  assert.deepEqual(storage.grudgesSettled([page("rain")]), { nemesis: false, missed: true });
  assert.deepEqual(storage.grudgesSettled([page("gold", false), page("love")]), { nemesis: false, missed: false });
  assert.deepEqual(storage.grudgesSettled([page(null)]), { nemesis: false, missed: false }, "a page that logs no word");
  tally({ gold: MEAN_GRUDGE - 1 });
  assert.equal(storage.grudgesSettled([page("gold")]).nemesis, false);
});

test("a game nobody finished leaves its nemesis charms for the next look, off no run", () => {
  tally({ gold: 5 });
  const day = { startDate: "2026-12-30", roundResults: [true, false], roundWords: ["gold", "love"], roundSongs: ["Red"], roundAlbums: ["Red"],
    lyricLineAnswers: 1, gameVersePerfect: 1, gameWholeVerses: 0 };
  storage.saveDailyProgress("2026-12-30", day);
  storage.loadDailyProgress("2026-12-31");   // the next day's, which clears it out
  const m = storage.loadMetrics();
  assert.deepEqual([m.roundsTotal, m.roundsCorrect, m.lyricLines, m.versePerfect, m.pagesLeft, m.dailyPlayed, m.answerN], [2, 1, 1, 1, 2, 0, 0]);
  storage.loadDailyProgress("2026-12-31");
  assert.equal(storage.loadMetrics().roundsTotal, 2, "counted once");
  const env = game([], { screen: "game", FOUND_KEY: "swiftSongAssociation.found" });
  Object.assign(env, { localStorage: globalThis.localStorage, FOUND_CHARMS: Function(`return (${app.match(/const FOUND_CHARMS = (\{[^}]*\});/)[1]})`)() });
  lift(APP, "claimFound", env).claimFound();
  assert.deepEqual(env.newlyUnlocked, [NEMESIS, KNEW]);
  assert.deepEqual(env.runFeats, []);
  assert.equal(localStorage.getItem("swiftSongAssociation.found"), null);
});

test("a charm that lands as the page closes is said the next time it is opened", () => {
  globalThis.localStorage = memory();
  const said = [], env = game([], { FOUND_KEY: "swiftSongAssociation.found", FOUND_CHARMS: { nemesis: NEMESIS }, localStorage: globalThis.localStorage, showToast: (a) => said.push(a.id) });
  lift(APP, ["leaveUnsaid", "claimFound"], env);
  env.pageLeft = true;
  env.unlock(NEMESIS); env.unlock("answer-500-rounds-correct-lifetime");
  env.claimFound();   // the page being hidden on its way out asks too, and must not use them up
  assert.deepEqual(said, [], "it would be said twice by a page the browser keeps whole and brings back");
  env.pageLeft = false;
  env.claimFound();
  assert.deepEqual(said, [NEMESIS, "answer-500-rounds-correct-lifetime"]);
  env.claimFound();
  assert.equal(said.length, 2, "and once");
  assert.equal(localStorage.getItem("swiftSongAssociation.found"), null);
});

test("a Daily that can still be picked up, or was finished, is not counted as left", () => {
  tally({});
  storage.saveDailyProgress("2026-12-31", { roundResults: [true], roundWords: ["gold"], roundSongs: ["Red"] });
  storage.loadDailyProgress("2026-12-31");
  assert.equal(storage.loadMetrics().roundsTotal, 0);
  storage.saveDailyResult("2026-12-31", { score: 1 });
  storage.loadDailyProgress("2027-01-01");
  assert.equal(storage.loadMetrics().roundsTotal, 0);
});

/* ---------- A challenge's end ---------- */

function challengeEnds(challenge, { won = true, results = Array(13).fill(true), misses = {}, dark = false, ...over } = {}) {
  tally(misses);
  let read = false;
  const got = [], own = [], env = {
    currentChallenge: { name: "x", ...challenge }, gameType: "challenge", devNoLog: false, challengeDark: dark, challengeRunActive: true,
    roundResults: results, roundSongs: results.map((ok) => ok ? "Red" : null), roundAlbums: [], roundWords: results.map(() => "gold"), roundMultiNamed: [], score: results.filter(Boolean).length,
    TOTAL_ROUNDS, CHALLENGE_RETURN_RUNS: 7, settings: {}, verseKeepsake: [], vanishAnsweredBlind: true, beadRideBanked: 0, gameTimedRounds: 0, hintsUsed: 0, verseBonus: 0,
    challengeWinCheck: () => won, challengeRecord: () => ({ attempts: 1, best: 0, returnRuns: 0, runs: 1 }), markChallengeDefeated: () => ({ rec: { runs: 1 }, firstTime: false }),
    challengeTally: () => null, challengeJudgedFigure: () => 0, dareMost: () => 0, challengeLedger: () => [], albumPalette: () => ({}), deepCutLeader: () => ({ count: 0 }), grudgesSettled: storage.grudgesSettled,
    riskRuleActive: () => false, beadScoredRule: () => false, verseRuleActive: () => false, inkRuleActive: () => false, activeClock: () => ({ hour: 12 }), accelSeconds: () => 10,
    foldCatalogue: (rounds) => storage.recordGameTally(rounds), recordGameMetrics: () => ({}), feats, playedSideSeals: () => ({}), escapeHtml: String, $: el,
    document: { querySelector: el }, multiRuleActive: () => false, unlock: (id, thisRun) => { got.push(id); if (thisRun) own.push(id); }, ...over,
  };
  env.tallyLabel = () => { read = true; return el(); };   // the heading, written once every charm has been read
  try { lift(APP, ["endChallenge", "multiNamedRows", "checkGrudgeCharms"], env).endChallenge(); } catch (e) { if (!read) throw e; }
  return { got, own };
}

test("Tied Together asks for every page, on either side", () => {
  const THREAD = "defeat-common-thread-every-line", common = { id: "common-thread", rule: "common" };
  assert.ok(challengeEnds(common).got.includes(THREAD));
  assert.ok(challengeEnds(common, { dark: true }).got.includes(THREAD));
  assert.ok(!challengeEnds(common, { results: [false, false, false, false, ...Array(9).fill(true)] }).got.includes(THREAD), "a win with four dropped");
  assert.ok(!challengeEnds({ id: "sea-of-songs", rule: "sea" }).got.includes(THREAD));
});

test("a challenge that answers the nemesis pays for it as it ends", () => {
  const { got } = challengeEnds({ id: "vanishing-word", rule: "vanishing" }, { misses: { gold: 5 }, won: false });
  assert.ok(got.includes(NEMESIS) && got.includes(KNEW));
  const early = challengeEnds({ id: "vanishing-word", rule: "vanishing" }, { misses: { gold: 1 }, won: false }).got;
  assert.ok(!early.includes(NEMESIS) && early.includes(KNEW));
  // Missed first and answered later in the one run: nothing had beaten the player before it.
  assert.ok(!challengeEnds({ id: "vanishing-word", rule: "vanishing" }, { results: [false, true] }).got.includes(KNEW));
});

test("beating a challenge again is a feat of that run, and losing one is not", () => {
  const c = { id: "sea-of-songs", rule: "sea" };
  assert.deepEqual(challengeEnds(c).own, ["defeat-first-challenge"]);
  assert.deepEqual(challengeEnds(c, { dark: true }).own, ["beat-first-dark-side"]);
  assert.deepEqual(challengeEnds(c, { won: false }).own, []);
});

test("Blank Space is not the dark side's, and a touched page spoils it", () => {
  const BLANK = "win-vanishing-word-all-answers-blind", c = { id: "vanishing-word", rule: "vanishing" };
  assert.ok(challengeEnds(c).got.includes(BLANK));
  assert.ok(!challengeEnds(c, { dark: true }).got.includes(BLANK));
  assert.ok(!challengeEnds(c, { vanishAnsweredBlind: false }).got.includes(BLANK));
  // The two readings, as the page takes them.
  const typed = app.match(/if \((input\.value && !roundLocked && currentChallenge\?\.rule === "vanishing"\s+&& [^\n]*)\) vanishTouchedPage = round;/)[1];
  const touches = (value, gone, rule = "vanishing", roundLocked = false) => new Function("input", "roundLocked", "currentChallenge", "$", `return !!(${typed});`)(
    { value }, roundLocked, { rule }, () => ({ parentNode: { classList: { contains: () => gone } } }));
  assert.equal(touches("r", false), true, "a letter while the word was up");
  assert.equal(touches("r", true), false);
  assert.equal(touches("", false), false);
  assert.equal(touches("r", false, "common"), false);
  const judged = app.match(/if \((correct && currentChallenge && currentChallenge\.rule === "vanishing"\s+&& \(vanishTouchedPage[^\n]*)\) \{\n\s+vanishAnsweredBlind = false;/)[1];
  const spoils = (correct, touched, gone) => new Function("correct", "currentChallenge", "vanishTouchedPage", "round", "$", `return ${judged};`)(
    correct, { rule: "vanishing" }, touched, 4, () => ({ parentNode: { classList: { contains: () => gone } } }));
  assert.equal(spoils(true, 4, true), true, "typed early, sent late");
  assert.equal(spoils(true, 3, true), false, "an earlier page's letters are not this page's");
  assert.equal(spoils(false, 4, true), false, "only the pages got right count");
  assert.equal(spoils(true, 0, false), true, "and it was always spoiled by answering in sight of the word");
});

test("Bonnie And Clyde lands as the pot is banked", () => {
  const POT = "bank-press-your-luck-pot-5-pages-deep";
  const bank = (over) => { const got = []; lift(APP, "bankPot", { beadPot: 15, beadRide: 5, beadRideBanked: 0, beadsBanked: 0, score: 0, round: 6, riskTrinket: [], PRESS_TRINKET_RIDE: 3, PRESS_FLOURISH_RIDE,
    pressRuleActive: () => true, unlock: (id) => got.push(id), adjustBeads() {}, ...over }).bankPot(false); return got; };
  assert.deepEqual(bank(), [POT]);
  assert.deepEqual(bank({ beadRide: 4, beadPot: 10 }), []);
  assert.deepEqual(bank({ beadPot: 0 }), [], "a pot wiped by a miss is not a pot banked");
  assert.deepEqual(bank({ pressRuleActive: () => false }), []);
  assert.equal(app.match(new RegExp(`unlock\\("${POT}"\\)`, "g")).length, 1);
});

test("On And On and It Never Ends land on the page that makes the number", () => {
  const settled = (cleared, over = {}) => { const got = []; lift(APP, "foldBonusPageCharms", { bonusGame: { id: "sing-it-back" }, ruthlessLensId: null, bonusEndless: true, isRuthlessRun: () => false, BONUS_ENDLESS_RUNGS,
    bonusLog: Array.from({ length: cleared }, () => ({ ok: true })), bonusPuzzle: { by: "" }, onlyPlayed: null, unlock: (id) => got.push(id), ...over }).foldBonusPageCharms(over.correct ?? true, false);
    return got.filter((id) => id.includes("endless")); };
  assert.deepEqual(settled(12), []);
  assert.deepEqual(settled(13), ["clear-13-pages-in-an-endless-bonus-run"]);
  assert.deepEqual(settled(25), ["clear-13-pages-in-an-endless-bonus-run", "clear-25-pages-in-an-endless-bonus-run"]);
  assert.deepEqual(settled(13, { bonusEndless: false }), []);
  assert.deepEqual(settled(13, { ruthlessLensId: "verse-2" }), []);
});

/* ---------- Leaving a game ---------- */

function left({ gameType = "classic", round = 1, results = [], box = "", surrendered = false }) {
  const got = [];
  lift(APP, "quitGame", { screens: { game: { classList: { contains: () => true } } }, runDecided: () => false, infiniteCanStop: () => false, runOver: () => false, feats,
    gameType, dailySurrendered: surrendered, round, roundResults: results, runCarry: null, roundFirstKeyLeft: [], devNoLog: true, $: () => ({ value: box, style: {} }), unlock: (id) => got.push(id) }).quitGame();
  return got;
}
test("setting a Daily aside is not quitting it", () => {
  const BOLT = "quit-round-1-before-typing", CLOSURE = "give-up-after-12-before-13", twelve = Array(12).fill(true);
  assert.deepEqual(left({}), [BOLT]);
  assert.deepEqual(left({ gameType: "daily" }), []);
  assert.deepEqual(left({ gameType: "challenge" }), []);
  assert.deepEqual(left({ round: 13, results: twelve }), [CLOSURE]);
  assert.deepEqual(left({ gameType: "daily", round: 13, results: twelve }), []);
  assert.deepEqual(left({ round: 12, results: twelve }), [], "page 12's verdict is not page 13");
  assert.deepEqual(left({ round: 12, results: twelve.slice(1) }), []);
  assert.deepEqual(left({ gameType: "infinite", round: 13, results: twelve }), []);
});

// The real fold over the real store.
function leftEarly(over = {}) {
  const got = [], env = { devNoLog: false, runFolded: false, gameType: "classic", runCarry: null, runProgressId: "a", round: 13, score: 12, challengeRunActive: false,
    roundResults: Array(12).fill(true), roundSongs: Array(12).fill("Red"), roundAlbums: [], roundWords: Array(12).fill("love"), roundMultiNamed: [], lyricLineAnswers: 4, gameVersePerfect: 3, gameWholeVerses: 1,
    verseKeepsake: [], verseRuleActive: () => false, boardMode: () => "medium", consumeRunCheckpoint: () => true, noteUnfinished: storage.noteUnfinished,
    foldCatalogue: storage.recordGameTally, recordUnfinishedPages: storage.recordUnfinishedPages, grudgesSettled: storage.grudgesSettled, loadMetrics: storage.loadMetrics, loadSongTally: storage.loadSongTally,
    unlock: (id) => got.push(id), ...over };
  lift(APP, ["foldRunProgress", "leftPageCounts", "checkGrudgeCharms", "checkLifetimeLadders", "totalLifetimeMisses", "multiNamedRows"], env);
  env.foldRunProgress(); env.foldRunProgress();
  return { got, m: storage.loadMetrics() };
}
test("a game left early keeps its right pages as well as its misses, once", () => {
  tally({});
  storage.recordGameMetrics({ rounds: 13, correct: 10, timeSumMs: 65000, timedRounds: 13, fastestMs: 900, lyricLines: 1, versePerfect: 1, verseBonus: 5, timeouts: 0 });
  const before = storage.loadMetrics(), { m } = leftEarly();
  assert.deepEqual([m.roundsTotal, m.roundsCorrect, m.lyricLines, m.versePerfect, m.wholeVerses, m.pagesLeft], [25, 22, 5, 4, 1, 12]);
  for (const kept of ["answerSumMs", "answerN", "fastestMs", "bestVerseBonus", "noTimeoutStreak", "correctRunStreak", "dailyPlayed"]) assert.deepEqual(m[kept], before[kept], kept);
  assert.equal(storage.loadStats("medium").played, 0, "it is still no finished game");
  // The total it tips over is won there and then.
  storage.saveMetrics({ ...m, roundsCorrect: 488, roundsTotal: 1976 });
  assert.ok(!leftEarly({ roundResults: Array(11).fill(true) }).got.includes("answer-500-rounds-correct-lifetime"));
  storage.saveMetrics({ ...m, roundsCorrect: 488, roundsTotal: 1977 });
  const { got } = leftEarly();
  assert.ok(got.includes("answer-500-rounds-correct-lifetime") && got.includes("play-1989-rounds-lifetime"));
});
test("an encore left early counts its own pages, and a Daily, a guest, and Custom none", () => {
  tally({});
  const carry = { from: 9, score: 9, lyricLines: 3, versePerfect: 3, wholeVerses: 1 };
  const { m } = leftEarly({ gameType: "infinite", runCarry: carry });
  assert.deepEqual([m.roundsTotal, m.roundsCorrect, m.lyricLines, m.versePerfect, m.wholeVerses], [3, 3, 1, 0, 0]);
  for (const gameType of ["daily", "guest", "custom", "lineup", "ruthless"]) { tally({}); assert.equal(leftEarly({ gameType }).m.roundsTotal, 0, gameType); }
  tally({}); assert.equal(leftEarly({ devNoLog: true }).m.roundsTotal, 0);
  // Lyric Lover forgives a word, and a line with one out is not word-perfect in its lifetime count either.
  tally({}); assert.equal(leftEarly({ gameType: "challenge", verseRuleActive: () => true, verseKeepsake: [{ out: "x" }, {}] }).m.versePerfect, 2);
});
test("somebody who only ever left a game still gets the welcome", () => {
  const before = (metrics) => lift(APP, "playedBefore", { loadMetrics: () => metrics, totalPlayed: () => 0, loadTypesPlayed: () => ({}) }).playedBefore();
  assert.equal(before({ roundsTotal: 4, pagesLeft: 4 }), false);
  assert.equal(before({ roundsTotal: 17, pagesLeft: 4 }), true);
  assert.equal(before({ roundsTotal: 13 }), true);
});
test("a quit that answers the nemesis earns it", () => {
  tally({ love: 5 });
  const { got } = leftEarly();
  assert.ok(got.includes(NEMESIS) && got.includes(KNEW));
});

/* ---------- The day a game belongs to ---------- */

test("a Daily finished after midnight is filed under its own day", () => {
  const file = (gameType, dailyRunDate) => {
    globalThis.localStorage = memory();
    lift(APP, "markRunBreadth", { devNoLog: false, gameType, dailyRunDate, todayKey: () => "2027-01-01", TS_MILESTONES: [], activeClock: () => ({ hour: 0 }), runStartHour: 23, unlock() {},
      hasPlayedEveryWeekday: storage.hasPlayedEveryWeekday, markWeekdayPlayed: storage.markWeekdayPlayed, markDatePlayed: storage.markDatePlayed, loadDatesPlayed: storage.loadDatesPlayed,
      distinctDaysPlayed: storage.distinctDaysPlayed, hasPlayedEveryMonth: storage.hasPlayedEveryMonth }).markRunBreadth(null, gameType);
    return [Object.keys(storage.loadDatesPlayed().days), Object.keys(storage.loadDatesPlayed().months), Object.keys(storage.loadWeekdaysPlayed())];
  };
  assert.deepEqual(file("daily", "2026-12-31"), [["2026-12-31"], ["12"], ["4"]]);
  assert.deepEqual(file("classic", null), [["2027-01-01"], ["1"], ["5"]]);
  // The last Daily's date is still about after another kind of game.
  assert.deepEqual(file("album", "2026-12-31"), [["2027-01-01"], ["1"], ["5"]]);
});

test("Running Like Water is gone, and so is what only it read", () => {
  for (const file of ["app.js", "storage.js", "dev.js"]) {
    const source = readFileSync(new URL("../js/" + file, import.meta.url), "utf8");
    assert.doesNotMatch(source, /play-7-days-in-row|dayStreakEnding/, file);
  }
  assert.ok(!ids.has("play-7-days-in-row"));
});

/* ---------- Totals that moved ---------- */

test("You Learn My Secrets asks for five hundred words of the game's own", () => {
  const words = Array.from({ length: 600 }, (_, i) => "w" + i), of = (list) => Object.fromEntries(list.map((w) => [w, 1]));
  assert.equal(feats.wordsDealt(words, { words: of(words.slice(0, 300)), misses: of(words.slice(200, 500)) }), 500, "right or wrong, each word once");
  const dealt = (n, extra = []) => { const got = [];
    lift(APP, "checkTallyCharms", { feats, playableWords: words, releasedSongs: () => [], unlock: (id) => got.push(id) }).checkTallyCharms([], { songs: {}, words: of([...words.slice(0, n), ...extra]), misses: {} });
    return got.includes("be-dealt-500-words"); };
  assert.equal(dealt(500), true);
  assert.equal(dealt(499, ["a word taken out since"]), false);
});

test("Down Different Roads is the fifteen, with Custom shut or open", () => {
  assert.equal(EXPLORER_TOKENS.length, 15);
  assert.ok(!EXPLORER_TOKENS.includes("custom"));
  assert.ok(SHELF_TYPES.includes("custom"), "I Can Go Anywhere still asks for it");
  assert.equal(storage.hasExploredEverything(Object.fromEntries(EXPLORER_TOKENS.map((t) => [t, true]))), true);
  assert.equal(storage.hasExploredEverything(Object.fromEntries(EXPLORER_TOKENS.slice(1).map((t) => [t, true]))), false);
  assert.doesNotMatch(app.match(/const NEEDS_CUSTOM = [^\n]*/)[0], /play-every-required-mode/);
});
