import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
// A top-level function lifted out of the source by name.
function source(name) {
  const found = app.match(new RegExp(`\\nfunction ${name}\\([^]*?\\n}`));
  assert.ok(found, `missing ${name}`);
  return found[0];
}
// One statement lifted out of a function body, for the places a whole function is too big to run.
function piece(fn, rx) {
  const found = source(fn).match(rx);
  assert.ok(found, `missing ${rx} in ${fn}`);
  return found;
}
const escapeHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
// A stand-in for the DOM nodes a verdict writes into and wires up.
const node = () => ({ innerHTML: "", addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] });

test("a challenge's history row counts every page that took a hint", () => {
  const [, body] = piece("endChallenge", /appendHistory\((\{[^]*?\n    \})\);/);
  const ctx = vm.createContext({ logged: 7, challengeTotal: 13, c: { id: "vanishing-word" },
    challengeDark: false, won: false, runTime: 80, verseBonus: 0, hintsUsed: 5, Date });
  const row = vm.runInContext(`(${body})`, ctx);
  assert.equal(row.h, 5);
});

// The verdict builders hand their way-off label to one of these two; the stub records it.
function verdictContext(extra) {
  const said = [];
  const ctx = vm.createContext({
    settings: { autoAdvance: false }, isGameOver: () => true,
    countdownAdvance: (label) => { said.push(label); return ""; },
    turnSlip: (id, label = "next page") => { said.push(label); return ""; },
    $: () => node(), verdictMarkup: (...parts) => parts.join(""), verdictMark: () => "",
    escapeHtml, printedWord: String, censor: (s) => s, playSound() {}, playVerdict() {}, celebrateCorrect() {}, runCountdown() {},
    advanceFromFeedback() {}, correctStreak: 1, ...extra,
  });
  vm.runInContext(source("verdictNextLabel"), ctx);
  return { ctx, said };
}

test("Common Thread's last verdict turns to the results, not a next page", () => {
  for (const autoAdvance of [false, true]) {
    const { ctx, said } = verdictContext({
      commonPuzzle: { word: "rain", lines: [] }, songsThreadingWord: () => [],
      albumColor: () => "", highlightWord: (l) => l, countLabel: () => "", fillCountDots() {},
      commonAtBell: false, round: 13, roundTimes: Array(13).fill(2.1), threadTime: String,
    });
    ctx.settings.autoAdvance = autoAdvance;
    vm.runInContext(`${source("revealCommon")}\nrevealCommon(true);`, ctx);
    assert.deepEqual(said, ["the results"]);
  }
});

test("Odd One Out and Whose Line?'s last verdict turns to the results, not a next page", () => {
  for (const autoAdvance of [false, true]) {
    const { ctx, said } = verdictContext({
      oddOneRuleActive: () => false, whosePuzzle: null, pageWave: () => null,
      tapTiles: [{ correct: true, song: { title: "Clean", album: "1989" } }], tapPicked: 0,
      correctStreak: 1, resetLyricReveals() {}, sayWhoseLine: () => null,
    });
    ctx.settings.autoAdvance = autoAdvance;
    vm.runInContext(`${source("revealTapKnowledge")}\nrevealTapKnowledge(true);`, ctx);
    assert.deepEqual(said, ["the results"]);
  }
});

test("a fake caught on the last page turns to the results, and counts down with auto-advance on", () => {
  let counted = 0;
  const { ctx, said } = verdictContext({
    roundClockPending: false, impostorRuleActive: () => true, roundLocked: false,
    roundIsImpostor: true, bankImpostorPageTime() {}, lockImpostorPage() {},
    impostorSeen: 0, impostorFlagged: 0, earnPolaroid() {}, score: 6, justEarnedIndex: -1,
    round: 13, recordImpostorPage() {}, renderBracelet() {}, renderImpostorBanner() {},
    IMPOSTOR_FLAG: "", currentWord: "glimmerfall", runCountdown: () => { counted++; },
  });
  vm.runInContext(`${source("flagImpostor")}\nflagImpostor();`, ctx);
  assert.deepEqual(said, ["the results"]);

  const live = verdictContext({
    roundClockPending: false, impostorRuleActive: () => true, roundLocked: false,
    roundIsImpostor: true, bankImpostorPageTime() {}, lockImpostorPage() {},
    impostorSeen: 0, impostorFlagged: 0, earnPolaroid() {}, score: 3, justEarnedIndex: -1,
    round: 5, recordImpostorPage() {}, renderBracelet() {}, renderImpostorBanner() {},
    IMPOSTOR_FLAG: "", currentWord: "glimmerfall", runCountdown: () => { counted++; },
    isGameOver: () => false,
  });
  live.ctx.settings.autoAdvance = true;
  vm.runInContext(`${source("verdictNextLabel")}\n${source("flagImpostor")}\nflagImpostor();`, live.ctx);
  assert.deepEqual(live.said, ["next page"]);
  assert.equal(counted, 1, "a caught fake is a hit, and auto-advance counts a hit down");
});

test("a challenge's results say one page, one bead, one character", () => {
  const ctx = vm.createContext({
    score: 1, gameInk: 1, gameVersePerfect: 1, impostorFlagged: 0, round: 2, lives: 0,
    roundResults: [true], insuranceDead: false, TOTAL_ROUNDS: 13, escapeHtml,
    inkTarget: () => 1100, surviveTarget: () => 31, beadScoredRule: () => false,
    pressRuleActive: () => false, doubleRuleActive: () => false, riskTarget: () => 20,
    deepCutLeader: () => ({ album: "Red", count: 1 }), albumInWords: (album) => album,
  });
  vm.runInContext(source("challengeTally"), ctx);
  // The count as it is read aloud, which is where the unit is said in full.
  Object.assign(ctx, { gameType: "challenge", challengeCard: {}, dailyResultIsSealed: () => false });
  vm.runInContext(source("tallySaid"), ctx);
  const aloud = (c) => { ctx.currentChallenge = { target: 9, win: "", ...c }; return vm.runInContext("tallySaid()", ctx); };
  const cases = {
    vanishing: "1 page cleared", chain: "1 song chained", impostor: "1 real word named",
    verse: "1 whole line", album5: "1 answer from Red", ink: "1 character written", survive: "1 page cleared",
    insurance: "1 page survived",
  };
  for (const [rule, said] of Object.entries(cases)) assert.equal(aloud({ rule }), said, rule);
  // Two still reads as two.
  ctx.score = 2;
  assert.equal(aloud({ rule: "vanishing" }), "2 pages cleared");

  // The headline's unit under the big figure.
  const [head] = piece("endChallenge", /const inkRun = [^]*?setFinalTally\([^]*?\);/);
  const deep = { from: "answer from", name: "Red", ink: "#a00" };
  for (const [rule, bead, want] of [["press", true, "bead"], ["ink", false, "character"], ["verse", false, "whole line"], ["album5", false, deep],
    ["impostor", false, "real word"], ["chain", false, "song chained"], ["vanishing", false, { of: 13 }]]) {
    let unit = null;
    const h = vm.createContext({ c: { rule }, gameInk: 1, gameVersePerfect: 1, score: 1, impostorFlagged: 0, challengeTotal: 13,
      deepCutLeader: () => ({ album: "Red", count: 1 }), albumInWords: (album) => album, albumColor: () => "#a00",
      challengeLedger: () => [], beadScoredRule: () => bead, setFinalTally: (v, s, u) => { unit = u; } });
    vm.runInContext(`${source("challengeJudgedFigure")}\n${head}`, h);
    assert.deepEqual(typeof want === "object" ? { ...unit } : unit, want, rule);
  }
  // Insurance is headed on the pages it outlived, off the tally's own words.
  const [outlived] = piece("endChallenge", /if \(c\.rule === "insurance"\) \{\s*const t = [^]*?\n  \}/);
  let unit = null;
  Object.assign(ctx, { c: { rule: "insurance" }, challengeTotal: 13, challengeLedger: () => [], setFinalTally: (v, s, u) => { unit = u; } });
  vm.runInContext(outlived, ctx);
  assert.equal(unit, "page survived");
});

test("ctrl/cmd + I is left to the browser on every page but Insurance's", () => {
  const [, cond] = piece("wireInput", /\} else if \(([^{]*?\(e\.key === "i" \|\| e\.key === "I"\))\) \{/);
  const e = { ctrlKey: true, metaKey: false, altKey: false, key: "i" };
  const off = vm.createContext({ e, insuranceRuleActive: () => false });
  assert.equal(vm.runInContext(`!!(${cond})`, off), false);
  const on = vm.createContext({ e, insuranceRuleActive: () => true });
  assert.equal(vm.runInContext(`!!(${cond})`, on), true);
});

test("Both Of Us does not promise two words on a page that has one", () => {
  const banner = { innerHTML: "", up: false, remove() { banner.up = false; } };
  const ctx = vm.createContext({ bothRuleActive: () => true, $: () => (banner.up ? banner : null),
    ensureChallBanner: () => { banner.up = true; return banner; }, bothWords: ["storm"] });
  vm.runInContext(`${source("renderBothBanner")}\nrenderBothBanner();`, ctx);
  assert.ok(banner.up);
  assert.match(banner.innerHTML, /a one-word page/);
  // With both words there, the line over them asks for one song with both, and the banner is gone.
  ctx.bothWords = ["storm", "diamond"];
  vm.runInContext("renderBothBanner();", ctx);
  assert.equal(banner.up, false);
});
