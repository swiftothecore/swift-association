import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { normalizeTitle, titleAcronym, versionFamilies, escapeHtml } from "../js/util.js";

const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
function source(name) {
  const found = app.match(new RegExp(`function ${name}\\([^]*?\\n}`));
  assert.ok(found, `missing ${name}`);
  return found[0];
}
const active = (on = true) => ({ classList: { contains: (name) => on && name === "active" } });

/* ---------- A Daily left on page 13's verdict ---------- */

test("a Daily on page 13's verdict is a decided run, so a quit or a closed tab banks it", () => {
  const ctx = vm.createContext({
    gameType: "daily", dailySurrendered: false, roundLocked: true, round: 13,
    roundResults: Array(13).fill(true), isGameOver: () => true,
  });
  vm.runInContext(`${source("runOver")}\n${source("runDecided")}`, ctx);
  assert.equal(vm.runInContext("runDecided()", ctx), true);
  // Part-way is still part-way: the Daily resumes from its snapshot as before.
  ctx.round = 7; ctx.roundResults = Array(7).fill(true); ctx.isGameOver = () => false;
  assert.equal(vm.runInContext("runDecided()", ctx), false);
  // A Daily another tab has taken is that tab's to finish.
  ctx.round = 13; ctx.roundResults = Array(13).fill(true); ctx.isGameOver = () => true;
  ctx.dailySurrendered = true;
  assert.equal(vm.runInContext("runDecided()", ctx), false);
});

test("quitting a Daily on page 13's verdict ends it the way Continue does", () => {
  const calls = [];
  const ctx = vm.createContext({
    gameType: "daily", dailySurrendered: false, roundLocked: true, round: 13,
    roundResults: Array(13).fill(false), isGameOver: () => true,
    screens: { game: active() }, countdownId: null,
    nextRound: () => calls.push("nextRound"),
    foldRunProgress: () => calls.push("fold"),
    stampDailyLiveClock: () => calls.push("stamp"),
  });
  vm.runInContext(`${source("runOver")}\n${source("runDecided")}\n${source("quitGame")}`, ctx);
  vm.runInContext("quitGame()", ctx);
  assert.deepEqual(calls, ["nextRound"]);
});

/* ---------- Enter on a typed set of initials the list left off ---------- */

const songsData = JSON.parse(readFileSync(new URL("../data/songs.json", import.meta.url), "utf8"));
function catalogue() {
  const allSongs = songsData.flatMap((a) => a.songs.map((s) => ({
    album: a.album, title: s.title, _unreleased: a.album === "Unreleased",
  })));
  const titleIndex = new Map(), spacelessIndex = new Map();
  const families = versionFamilies(allSongs);
  for (const s of allSongs) {
    s._norm = normalizeTitle(s.title);
    s._family = families.get(s);
    s._aliasNorms = [];
    titleIndex.set(s._norm, s);
  }
  for (const [key, song] of titleIndex) spacelessIndex.set(key.replace(/ /g, ""), song);
  const base = (t) => t.replace(/\s*[([][^()[\]]*[)\]]\s*$/, "").trim();
  for (const s of allSongs) {
    const a = titleAcronym(base(s.title));
    s._acronym = a && !titleIndex.has(a) && !spacelessIndex.has(a) ? a : "";
  }
  return { allSongs, titleIndex, spacelessIndex };
}
// The Enter branch of submitAnswer that reads the suggestion list, lifted as written.
function enterBranch() {
  const start = app.indexOf("dropdownItems = effectiveDropdown() ? rankMatches(");
  const end = app.indexOf("      } else {\n        const raw = $(\"songInput\").value;", start);
  assert.ok(start > 0 && end > start, "submitAnswer's list branch moved");
  return app.slice(start, end) + "      }\n";   // close the `if (dropdownItems.length)` it opens
}

test("initials typed on a page whose list struck their song hand that song in", () => {
  const { allSongs, titleIndex, spacelessIndex } = catalogue();
  // Easy on a page for "shake": every title holding the word is struck from the suggestions.
  let word = "shake";
  const struck = (song) => new RegExp(`\\b${word}`, "i").test(song.title);
  const input = { value: "sio" };
  const ctx = vm.createContext({
    allSongs, titleIndex, spacelessIndex, normalizeTitle, typedTitleKey: normalizeTitle,
    typosForgiven: true, SLIP_LIST_MIN: 6, UNRELEASED_TYPED: 0.6,
    dropdownLate: () => false, roundAcceptsSong: () => true, isGiveawayPick: struck, begunPastWord: () => false, barredTag: () => "", firstCard: () => 0,
    effectiveDropdown: () => true, $: (id) => (id === "songInput" ? input : { textContent: "" }),
    ddSteered: false, namesNoSong: () => false, enterHeldFor: "", activeIndex: 0, suggestionIndex: -1, dropdownItems: [],
    renderDropdown() {}, enterTieText: () => "", pageTwin: (s) => s,
    baseTitleOf: (t) => String(t || "").replace(/\s*[([][^()[\]]*[)\]]\s*$/, "").trim(),
  });
  const helpers = ["titleMatchScore", "songMatchScore", "slipMatchScore", "isSlipList", "rankMatches", "allMatches", "enterTieOf",
    "acronymSongs", "acronymSong"].map(source).join("\n");
  const typed = app.includes("function typedTitleSong(") ? source("typedTitleSong") : "";
  vm.runInContext(`${helpers}\n${typed}\nfunction pick() { let song = null;\n${enterBranch()}\n` +
    "return { song, suggestionIndex }; }", ctx);
  // The list on its own would hand in a song that merely holds the letters.
  const listTop = vm.runInContext("rankMatches('sio')[0]", ctx);
  assert.ok(listTop && listTop.title !== "Shake It Off", "the list's top card is not the song typed");
  const picked = vm.runInContext("pick()", ctx);
  assert.equal(picked.song.title, "Shake It Off");
  // Typed, not taken off the list, so it is not the top card being taken.
  assert.equal(picked.suggestionIndex, -1);
  // A whole title the list left off still wins as before ("ME!" over the titles with "me" inside a word).
  word = "me"; input.value = "ME!"; ctx.activeIndex = 0;
  assert.equal(vm.runInContext("rankMatches('me')[0]", ctx).title === "ME!", false);
  assert.equal(vm.runInContext("pick()", ctx).song.title, "ME!");
});

/* ---------- The soft-reject flash and the gauge ---------- */

test("a soft reject that wipes the line takes the gauge down with it", () => {
  const meter = [];
  const at = (top, bottom) => ({ getBoundingClientRect: () => ({ top, bottom }) }), aside = {};
  const el = { classList: { add() {}, remove() {}, toggle() {} }, offsetWidth: 0 };
  const help = (id, top) => ({ ...at(top, top + 40), classList: { toggle: (_, on) => { aside[id] = on; } } });
  const helps = { hintBtn: help("hintBtn", 20), passRow: help("passRow", 90) };
  const input = { value: "the line i sang", focus() {}, ...el };
  const flash = { ...el, querySelector: () => ({ innerHTML: "", ...at(8, 48) }) };
  const ctx = vm.createContext({
    $: (id) => (id === "songInput" ? input : id === "rejectFlash" ? flash : helps[id] || null), hideDropdown() {},
    renderVerseMeter: (t) => meter.push(t), setTimeout: () => 0, clearTimeout() {},
    dropdownItems: [1], activeIndex: 0, rejectFlashTimer: null, focusRoundInput() {},
    lineWatched: {}, performance, rejectShownAt: 0, REJECT_STAYS_MS: 4000, REJECT_GOES_MS: 340, endRejectFlash() {},
  });
  vm.runInContext(source("softRejectFlash"), ctx);
  vm.runInContext("softRejectFlash('nope')", ctx);
  assert.equal(input.value, "");
  assert.deepEqual(meter, [""]);
  assert.deepEqual(aside, { hintBtn: true, passRow: false }, "only what the note lies on steps aside for it");
  // A flash that keeps the line keeps the gauge reading it.
  input.value = "still here";
  vm.runInContext("softRejectFlash('keep going', true)", ctx);
  assert.deepEqual(meter, [""]);
});

test("the paper comes down to hold a refusal that needs two rows, and goes back up on the next page", () => {
  const box = (top, bottom) => ({ getBoundingClientRect: () => ({ top, bottom }) });
  const el = { classList: { add() {}, remove() {}, toggle() {} }, offsetWidth: 0 };
  const play = { ...box(400, 440), style: { minHeight: "" } };
  const flash = { ...el, offsetHeight: 49, parentElement: box(400, 440), querySelector: () => ({ innerHTML: "", ...box(440, 484) }) };
  const input = { value: "", focus() {}, ...el };
  const ctx = vm.createContext({
    $: (id) => ({ songInput: input, rejectFlash: flash, playArea: play })[id] || null, hideDropdown() {},
    renderVerseMeter() {}, setTimeout: () => 0, clearTimeout() {},
    dropdownItems: [], activeIndex: 0, rejectFlashTimer: null, focusRoundInput() {},
    lineWatched: {}, performance, rejectShownAt: 0, REJECT_STAYS_MS: 4000, REJECT_GOES_MS: 340, endRejectFlash() {},
  });
  vm.runInContext(source("softRejectFlash"), ctx);
  vm.runInContext("softRejectFlash('two rows')", ctx);
  assert.equal(play.style.minHeight, "89px");
  flash.offsetHeight = 30;
  vm.runInContext("softRejectFlash('one row')", ctx);
  assert.equal(play.style.minHeight, "89px", "a shorter note after it does not pull the paper up mid-page");
  assert.match(app, /\$\("playArea"\)\.style\.minHeight = "";/, "a new page starts at its own height");
});

/* ---------- Album Focus's "in the title" note ---------- */

test("Album Focus's in-the-title note names only the album's own songs", () => {
  const el = { style: {}, innerHTML: "" };
  const songs = [
    { title: "Love Story", album: "Fearless" }, { title: "Lover", album: "Lover" },
    { title: "Love Me Like You Do", album: "Collaborations" }, { title: "Lovesick", album: "Red" },
    { title: "Red Love", album: "Red" },
  ];
  const ctx = vm.createContext({
    $: () => el, effectiveNoTitle: () => true, effectiveDropdown: () => false, dropdownLate: () => false,
    titleSongsForWord: () => songs, effectiveStrict: () => false, currentWord: "love",
    censor: (t) => t, escapeHtml, gameType: "album", focusAlbum: "Red", promptWordLegible: () => true,
  });
  vm.runInContext(`${source("oneVersionEach")}\n${source("renderExcludedNote")}`, ctx);
  vm.runInContext("renderExcludedNote()", ctx);
  assert.match(el.innerHTML, /Lovesick/);
  assert.match(el.innerHTML, /Red Love/);
  assert.doesNotMatch(el.innerHTML, /Love Story|Lover<|more/);
  // An album with no title holding the word says nothing at all.
  ctx.focusAlbum = "folklore";
  vm.runInContext("renderExcludedNote()", ctx);
  assert.equal(el.style.display, "none");
  // Every other run still lists the whole catalogue.
  ctx.gameType = "classic"; ctx.focusAlbum = null;
  vm.runInContext("renderExcludedNote()", ctx);
  assert.match(el.innerHTML, /Love Story/);
});

/* ---------- Album Focus's run log row ---------- */

test("an Album Focus run logs how many pages took a hint, not a flat one", () => {
  const rows = [];
  const ctx = vm.createContext({
    focusAlbum: "Red", focusDifficulty: "relaxed", markRunBreadth() {}, hintsUsed: 5,
    albumFocusRecord: () => ({ best: 0 }), score: 9, ALBUM_FOCUS_TARGET: 9, devNoLog: false,
    noteNearMiss() {}, currentMode: { seconds: 0 }, gameTimeSum: 0, noteRunOutcome() {},
    appendHistory: (row) => rows.push(row), roundResults: Array(13).fill(true), verseBonus: 0,
    roundSongs: [], roundAlbums: [], roundWords: [],
    checkGrudgeCharms() {}, checkSongKeepsakes() {}, foldCatalogue() { throw new Error("stop"); },
  });
  vm.runInContext(source("endAlbumFocus"), ctx);
  assert.throws(() => vm.runInContext("endAlbumFocus()", ctx), /stop/);
  assert.equal(rows[0].h, 5);
});

/* ---------- Infinite's headline unit ---------- */

test("an Infinite run that ended on its first page is headed 1 page reached, not 1 pages", () => {
  const call = app.match(/setFinalTally\(tallyHidden \? "\?" : boardScore, tallyCells, ([^\n]*)\);/);
  assert.ok(call, "endGame's tally call moved");
  const unit = (isInfinite, roundsSurvived) =>
    vm.runInContext(call[1], vm.createContext({ isInfinite, roundsSurvived, boardScore: roundsSurvived, tallyHidden: false, TOTAL_ROUNDS: 13 }));
  assert.equal(unit(true, 1), "page reached");
  assert.equal(unit(true, 2), "pages reached");
  assert.deepEqual({ ...unit(false, 13) }, { of: 13 });
});

/* ---------- The deciding verdict's way off ---------- */

test("the verdict on the page that ends the run leads to the results, not a next page", () => {
  const fb = { innerHTML: "", querySelector: () => null };
  const btn = { addEventListener() {} };
  const ctx = vm.createContext({
    resetLyricReveals() {}, $: (id) => (id === "feedback" ? fb : btn),
    multiRuleActive: () => false, waveVerdictActive: () => false, settings: { showExamples: false },
    tapGridActive: () => false, currentMode: { examples: 3 }, verdictMark: () => "",
    verdictMarkup: (head, body, adv) => head + body + adv, playSound() {}, playVerdict() {}, advanceFromFeedback() {},
    seaSlipNote: () => "", huntMissedNote: () => "", breakInNote: () => "", bothMissHead: () => "", halfWrittenTitle: () => null,
    escapeHtml, censor: (t) => t, CTA_ARROW: "", over: false, layFootSlip() {}, seatAnswer() {}, plainRun: () => false,
    gameType: "infinite", customInfinite: () => false, startingLives: () => 3, countWord: (n) => ["no", "one", "two"][n], lives: 1,
  });
  vm.runInContext(`${source("turnSlip")}\nfunction isGameOver() { return over; }\n` +
    (app.includes("function verdictNextLabel(") ? source("verdictNextLabel") : "") +
    `\n${source("runStartingLives").split("\n")[0]}\n${source("livesLeftNote")}\n${source("showWrongFeedback")}`, ctx);
  vm.runInContext("showWrongFeedback(null, true)", ctx);
  assert.match(fb.innerHTML, /next page/);
  assert.match(fb.innerHTML, /one life left/);
  ctx.over = true; ctx.lives = 0;
  vm.runInContext("showWrongFeedback(null, true)", ctx);
  assert.match(fb.innerHTML, /that was your last life/);
  assert.match(fb.innerHTML, /the results/);
  assert.doesNotMatch(fb.innerHTML, /next page/);
});

/* ---------- An Album Focus run left part-way ---------- */

test("an Album Focus run left part-way keeps the songs it found, and notes no unfinished run", () => {
  const folded = [], noted = [];
  const ctx = vm.createContext({
    devNoLog: false, runFolded: false, gameType: "album", runCarry: null, runProgressId: "r1",
    roundResults: [true, false], roundSongs: ["the 1", null], roundAlbums: ["folklore", null],
    roundWords: ["one", "gold"], score: 1, consumeRunCheckpoint: () => true, clearRunCheckpoint() {},
    noteUnfinished: (...a) => noted.push(a), boardMode: () => "medium",
    foldCatalogue: (rounds) => { folded.push(rounds); return {}; }, checkLifetimeLadders() {},
    checkGrudgeCharms() {}, recordUnfinishedPages() {}, leftPageCounts: () => ({}),
  });
  vm.runInContext(source("foldRunProgress"), ctx);
  vm.runInContext("foldRunProgress()", ctx);
  assert.equal(folded.length, 1);
  assert.equal(folded[0][0].title, "the 1");
  assert.deepEqual(noted, []);
  // A classic quit still notes its unfinished run, as before.
  Object.assign(ctx, { runFolded: false, gameType: "classic" });
  vm.runInContext("foldRunProgress()", ctx);
  assert.equal(noted.length, 1);
});

/* ---------- Enter's held tie belongs to its page ---------- */

// Runs a lifted function with every free name it reaches answered by `state` or, failing that,
// by an inert stand-in that can be called, read, iterated and printed. For the long page-setup
// functions, where only a handful of the names they touch matter to the test.
function runLoose(code, state) {
  const builtins = new Set(["Math", "Array", "Set", "Map", "Object", "JSON", "Number", "String",
    "Boolean", "Symbol", "Infinity", "NaN", "undefined", "RegExp", "Error", "isFinite", "parseFloat"]);
  const inert = new Proxy(function () {}, {
    get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : k === Symbol.iterator ? function* () {} : inert),
    apply: () => inert, construct: () => inert, set: () => true,
  });
  const env = new Proxy(state, {
    has: (_t, k) => typeof k === "string" && !builtins.has(k),
    get: (t, k) => (k === Symbol.unscopables ? undefined : k in t ? t[k] : inert),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  vm.runInNewContext(`with (env) { ${code} }`, { env });
}

test("a new page forgets the last page's held tie and arrow-key pick", () => {
  const state = { round: 4, enterHeldFor: "love", ddSteered: true, options: {} };
  runLoose(`${source("advanceRound")}\nadvanceRound(options);`, state);
  assert.equal(state.round, 5);
  assert.equal(state.enterHeldFor, "");
  assert.equal(state.ddSteered, false);
});

test("a clock that runs out on a page with no list ends the page whatever hold is left over", () => {
  const no = () => false;
  const input = { value: "love", disabled: false };
  const state = {
    settingsPauseActive: false, roundLocked: false, roundClockPending: false, pendingRoundSubmission: null,
    enterHeldFor: "love", ddSteered: false, normalizeTitle,
    $: (id) => (id === "songInput" ? input : { style: {}, classList: { contains: no } }),
    effectiveDropdown: no, impostorRuleActive: no, tapKnowledgeActive: no, commonRuleActive: no,
    lyricModeNow: no, gameType: "classic", currentChallenge: null, currentWord: "gold", hintTier: 0,
    currentMode: { seconds: 5 }, roundIsImpostor: false, round: 3, roundTimes: [], roundStart: 0,
    performance: { now: () => 1000 }, clockRemaining: () => 0, roundClockTotal: 5,
    multiMissCost: () => 0, bothRuleActive: no, newSongRuleActive: no, tapGridActive: no,
    resolveTypedTitle: () => null, matchLyricLine: () => null, acronymSongs: () => [],
    offLimitsLyricSong: () => null, noteWrongSubmission() { state.logged = (state.logged || 0) + 1; },
    clearTimer() { throw new Error("page settled"); },
  };
  let settled = false;
  try { runLoose(`${source("submitAnswer")}\nsubmitAnswer(null, true);`, state); }
  catch (e) { settled = /page settled/.test(e.message); }
  assert.ok(settled, "the timed-out page was judged and its clock stopped");
  assert.equal(state.roundLocked, true);
  assert.equal(state.logged, undefined, "nothing was sent as though typed");
});
