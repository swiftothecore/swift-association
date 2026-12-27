// Challenge bugs from the 19 December sweep, each run against the code lifted out of app.js.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { addedLettersRegex } from "../js/match.js";
import { normalizeLyric, shuffle, wordTaken } from "../js/util.js";
import { STUDIO_ALBUMS } from "../js/config.js";

const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
function source(name) {
  const found = app.match(new RegExp(`\\nfunction ${name}\\([^]*?\\n}`));
  assert.ok(found, `missing ${name}`);
  return found[0];
}
const escapeHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const text = (html) => html.replace(/<[^>]+>/g, "");

test("Home Invasion's slips line drops with the break-in, not a page later", () => {
  // The two steps submitAnswer takes on a miss, in its own order: the every-rule refresh, then
  // the cut, lifted from it as it stands.
  const cut = source("submitAnswer").match(/if \(spiteRuleActive\(\) && !correct\) \{[^]*?\n  \}/)[0];
  const classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
  const margin = { innerHTML: "", dataset: {}, style: {}, hidden: true, classList };
  const banner = { innerHTML: "", classList };
  const ctx = vm.createContext({
    gameType: "challenge", currentChallenge: { rule: "spite", seconds: 10, penalty: 3, target: 9 },
    SPITE_STRIKE: "", round: 0, roundLocked: true, comboRuleActive: () => false, targetMetAt: null, targetLostOn: null,
    score: 0, roundResults: [], spiteSeconds: 10, correct: false, escapeHtml,
    MARGIN_BLIND: new Set(), MARGIN_ECHO: new Set(), RISK_RULES: new Set(),
    sessionRounds: () => 13, challengeTally: () => ({ got: 0, need: 9, unit: "pages cleared" }),
    runOver: () => false, deadRunReason: () => "", tallyMarks: () => "", $: () => margin,
    ensureChallBanner: () => banner, ensureChallMargin: () => margin,
    commonRuleActive: () => false, whoseLineRuleActive: () => false,
  });
  vm.runInContext(["spiteRuleActive", "challengeSlips", "renderChallengeMargin", "renderSpiteBanner",
    "renderChallengeProgress"].map(source).join("\n"), ctx);
  const said = [];
  for (let i = 0; i < 4; i++) {
    ctx.round = ctx.roundResults.push(false);
    vm.runInContext(`renderChallengeProgress();\n${cut}`, ctx);
    said.push(text(margin.innerHTML).match(/(\d|no) pages? to spare|out of reach now/)[0]);
  }
  assert.deepEqual(said, ["2 pages to spare", "1 page to spare", "no pages to spare", "out of reach now"]);
});

// What a tap grid's or Common Thread's verdict prints, and whether it starts a countdown.
function verdict(fn, env) {
  const out = { html: "", counted: 0 };
  const node = { querySelector: () => null, querySelectorAll: () => [], addEventListener() {},
    set innerHTML(v) { out.html = v; } };
  const ctx = vm.createContext({
    settings: { autoAdvance: true }, $: () => node, escapeHtml, printedWord: String, censor: (s) => s,
    verdictMarkup: (...parts) => parts.join(""), verdictMark: () => "", verdictNextLabel: () => "next page",
    countdownAdvance: () => `<i id="cd"></i>`, turnSlip: () => `<i id="continueBtn"></i>`,
    playSound() {}, playVerdict() {}, celebrateCorrect() {}, advanceFromFeedback() {}, correctStreak: 0,
    runCountdown: () => { out.counted++; }, round: 1, roundTyped: [true],
    tapTiles: [{ correct: true, song: { title: "Clean" } }, { correct: false, song: { title: "Style" } }],
    tapPicked: 1, whosePuzzle: null, pageWave: () => null, currentWord: "rain",
    commonPuzzle: { word: "rain", lines: [] }, songsThreadingWord: () => [], albumColor: () => "",
    highlightWord: (l) => l, countLabel: () => "", fillCountDots() {},
    resetLyricReveals() {}, tileReads() {}, sayWhoseLine: () => null, lyricCard: (song) => `<article>${song.title}</article>`,
    commonAtBell: false, roundTimes: [2.1], threadTime: String, ...env,
  });
  vm.runInContext(source(fn), ctx);
  return (correct) => { out.counted = 0; vm.runInContext(`${fn}(${correct})`, ctx); return { ...out }; };
}

test("a page the clock took on a tap grid or Common Thread is not blamed on an answer nobody gave", () => {
  for (const odd of [true, false]) {
    const ran = verdict("revealTapKnowledge", { oddOneRuleActive: () => odd, tapPicked: -1 })(false);
    assert.match(ran.html, /the page ran out/);
    assert.doesNotMatch(ran.html, /that one sings it|not that one/);
    const tapped = verdict("revealTapKnowledge", { oddOneRuleActive: () => odd })(false);
    assert.match(tapped.html, odd ? /that one sings it/ : /not that one/);
  }
  assert.match(verdict("revealCommon", { roundTyped: [false] })(false).html, /the page ran out/);
  assert.match(verdict("revealCommon", { roundTyped: [true] })(false).html, /not the thread/);
});

test("auto-advance turns a hit on the tap grids and Common Thread, and leaves a miss up to be read", () => {
  for (const [fn, env] of [["revealTapKnowledge", { oddOneRuleActive: () => true }],
    ["revealTapKnowledge", { oddOneRuleActive: () => false }], ["revealCommon", {}]]) {
    const show = verdict(fn, env);
    const hit = show(true), miss = show(false);
    assert.equal(hit.counted, 1, `${fn}: a hit counts down`);
    assert.match(hit.html, /id="cd"/);
    assert.equal(miss.counted, 0, `${fn}: a miss does not`);
    assert.match(miss.html, /id="continueBtn"/);
  }
});

test("Common Thread wants a word, not the first letter or two of one", () => {
  const ctx = vm.createContext({ addedLettersRegex, normalizeLyric, wordTaken,
    lyricVocab: new Set(["call", "go", "let"]), commonPuzzle: null });
  vm.runInContext(source("commonAnswerMatches"), ctx);
  const takes = (thread, typed) => { ctx.commonPuzzle = { accept: new Set([thread]) }; return ctx.commonAnswerMatches(typed); };
  for (const [thread, typed] of [["king", "k"], ["red", "r"], ["ring", "r"], ["water", "wat"], ["women", "wom"], ["green", "gre"]])
    assert.equal(takes(thread, typed), false, `${typed} for ${thread}`);
  // The word, and every honest form of it in both directions, still answers.
  for (const [thread, typed] of [["king", "king"], ["king", "kings"], ["admitted", "admit"], ["admit", "admitted"],
    ["thorns", "thorn"], ["legs", "leg"], ["foxes", "fox"], ["calling", "call"], ["going", "go"], ["haze", "hazes"]])
    assert.equal(takes(thread, typed), true, `${typed} for ${thread}`);
  assert.equal(takes("hazy", "haze"), false);
});

test("nothing under the curtain can be pressed before the curtain lifts", () => {
  // The play area's own capture listeners, as the module registers them, then the press itself.
  const held = [];
  let up = true, spent = 0, tapped = 0;
  const ctx = vm.createContext({
    $: (id) => ({ addEventListener: (type, f, capture) => { if (id === "playArea" && type === "click" && capture) held.push(f); },
      focus() {}, classList: { add() {} } }),
    document: { querySelector: (sel) => (sel === ".chall-curtain" && up ? {} : null), activeElement: null },
    roundLocked: false, roundClockPending: true, tapKnowledgeActive: () => true, insuranceRuleActive: () => true,
    tapTiles: [{ correct: false }, { correct: true }], roundInsured: false, insuranceTokens: 3, insuranceSpent: 0,
    submitAnswer: () => { tapped++; }, renderRiskBanner: () => { spent++; }, motionReduced: () => true,
  });
  vm.runInContext([app.match(/\nfunction curtainUp\(\).*/)[0], source("onTapKnowledgeClick"), source("useInsurance")].join("\n"), ctx);
  for (const m of app.matchAll(/\n\$\("playArea"\)\.addEventListener\([^]*?\n\}, true\);/g)) vm.runInContext(m[0], ctx);
  const press = (handler) => {
    let stopped = false;
    held.forEach((f) => f({ preventDefault() {}, stopImmediatePropagation() { stopped = true; } }));
    if (!stopped) vm.runInContext(handler, ctx);
  };
  press("onTapKnowledgeClick(0)");
  vm.runInContext("useInsurance()", ctx);   // the shield is over the word, outside the play area: the clock's own gate holds it
  assert.deepEqual([tapped, spent], [0, 0], "the page was played under the curtain");
  up = ctx.roundClockPending = false;
  press("onTapKnowledgeClick(1)");
  vm.runInContext("useInsurance()", ctx);
  assert.deepEqual([tapped, spent], [1, 1]);
});

test("a chain that has to restart does not call its fifth link the first", () => {
  const el = { innerHTML: "" };
  const ctx = vm.createContext({ gameType: "challenge", currentChallenge: { rule: "chain", target: 6 },
    ensureChallBanner: () => el, escapeHtml, chainLetter: "", score: 0, runOver: () => false });
  vm.runInContext(source("renderChainBanner"), ctx);
  vm.runInContext("renderChainBanner()", ctx);
  assert.match(text(el.innerHTML), /first link/);
  ctx.score = 4;   // "22" answered: no last letter to hand on
  vm.runInContext("renderChainBanner()", ctx);
  assert.doesNotMatch(text(el.innerHTML), /first link/);
  assert.match(text(el.innerHTML), /start anywhere/);
});

test("Whose Line? never deals one song twice in a run", () => {
  const allSongs = Array.from({ length: 16 }, (_, i) => ({ title: `Song ${i}`, album: STUDIO_ALBUMS[0],
    lyrics: `the quiet number ${i} kept on ringing\nand nobody at ${i} picked it up` }));
  const ctx = vm.createContext({ allSongs, STUDIO_ALBUMS, shuffle, whosePuzzle: null, tapTiles: [], round: 0,
    whoseHardLinesNow: () => false, pickWhoseLine: (s) => s.lyrics.split("\n")[0],
    WHOSE_GEN_ATTEMPTS: 24, WHOSE_TILES: 4, whoseDealt: undefined });
  vm.runInContext(`${source("whoseSongPool")}\n${source("buildWhosePuzzle")}`, ctx);
  for (let run = 0; run < 20; run++) {
    const dealt = [];
    for (let r = 1; r <= 13; r++) {
      ctx.round = r;
      assert.equal(vm.runInContext("buildWhosePuzzle()", ctx), true);
      dealt.push(vm.runInContext("whosePuzzle.song.title", ctx));
    }
    assert.equal(new Set(dealt).size, 13, dealt.join(", "));
  }
});
