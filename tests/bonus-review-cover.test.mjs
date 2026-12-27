// The back cover every shelf game ends on, the endless side's count and its way out, and the ten marks in the margin.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { escapeHtml } from "../js/util.js";
import { buildBackSVG } from "../js/backcard.js";

const APP = "../../js/app.js";
const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");

/* ---------- Quit ---------- */

// A button with the class list, the label, and the words a player would read on it.
function button() {
  const on = new Set(), label = { textContent: "quit", innerHTML: "" };
  return { classList: { add: (c) => on.add(c), remove: (c) => on.delete(c), contains: (c) => on.has(c) },
    querySelector: () => label, dataset: { label: "quit" }, textContent: "quit",
    reads: () => (on.has("armed") ? label.innerHTML.replace(/<[^>]*>/g, "") : "quit") };
}
function shelfRun(over) {
  const went = [], btn = button();
  const env = {
    $: () => btn, settings: {}, BONUS_ROUNDS: 10, bonusQuitTimer: null, setTimeout: () => 1, clearTimeout() {},
    bonusGame: { id: "redacted" }, bonusEnded: false, bonusLocked: false, bonusEndless: true, bonusDead: false,
    bonusRound: 4, bonusScore: 3, bonusLog: [{}, {}, {}],
    trackUnderWay: () => false, leaveBonusGame: () => went.push("the shelf"), nextBonusRound: () => went.push("the back cover"),
    endBonusRun: () => went.push("filed"), ...over,
  };
  const { armBonusQuit } = lift(APP, ["armBonusQuit", "quitBonusGame", "bonusRunDecided", "bonusCanStop", "disarmBonusQuit"], env);
  return { tap: armBonusQuit, went, btn };
}

test("an endless run with a page behind it is stopped and filed, and is asked about in those words", () => {
  const run = shelfRun({});
  run.tap();
  assert.equal(run.btn.reads(), "stop here? press again");
  assert.deepEqual(run.went, []);
  run.tap();
  assert.deepEqual(run.went, ["filed"]);
  const reading = shelfRun({ bonusLocked: true, bonusRound: 3 });   // a cleared page's verdict up
  reading.tap(); reading.tap();
  assert.deepEqual(reading.went, ["filed"]);
});

test("an endless run with nothing cleared, and any ten-page run, is still given up", () => {
  for (const over of [{ bonusScore: 0, bonusLog: [] }, { bonusEndless: false }, { bonusEndless: false, bonusLocked: true, bonusRound: 9, bonusLog: Array(9).fill({}) }]) {
    const run = shelfRun(over);
    run.tap();
    assert.equal(run.btn.reads(), "give up? press again");
    run.tap();
    assert.deepEqual(run.went, ["the shelf"]);
  }
});

test("a decided run is not asked whether it is being given up", () => {
  for (const over of [{ bonusEndless: false, bonusLocked: true, bonusRound: 10, bonusLog: Array(10).fill({}) }, { bonusLocked: true, bonusDead: true }]) {
    const run = shelfRun(over);
    run.tap();
    assert.equal(run.btn.reads(), "quit");
    assert.deepEqual(run.went, ["the back cover"]);
  }
  for (const decided of [true, false]) {
    let left = 0;
    const btn = button();
    const status = { textContent: "" };
    lift(APP, "armQuit", { $: (id) => ({ quitBtn: btn, srStatus: status })[id] || null, settings: {}, roundClockPending: false,
      setTimeout: () => 1, runDecided: () => decided, quitAsk: () => ({ ask: "give up?", tail: "" }), quitGame: () => { left++; } }).armQuit();
    assert.equal(left, decided ? 1 : 0);
    assert.equal(status.textContent, decided ? "" : "Give up? Press again to close the notebook.");   // and asked aloud
    assert.equal(btn.textContent, decided ? "quit" : "give up? press again");
  }
});

test("the paused run's own quit asks what the page's does", () => {
  const ask = (over) => {
    const went = [], btn = button(), game = {}, shelf = {};
    const env = { $: () => btn, settings: {}, screens: { game }, setTimeout: () => 1, clearTimeout() {}, liveRunScreen: () => shelf,
      dropRunPause() {}, runDecided: () => false, bonusRunDecided: () => false, bonusCanStop: () => false, infiniteCanStop: () => false,
      quitGame: () => went.push("game"), quitBonusGame: () => went.push("shelf"), ...over(game) };
    lift(APP, "armRunPauseQuit", env).armRunPauseQuit();
    return went[0] || btn.textContent;
  };
  assert.equal(ask(() => ({})), "give up? press again");
  assert.equal(ask(() => ({ bonusCanStop: () => true })), "stop here? press again");
  assert.equal(ask(() => ({ bonusRunDecided: () => true })), "shelf");
  assert.equal(ask((game) => ({ liveRunScreen: () => game, runDecided: () => true })), "game");
});

/* ---------- The number an endless run is chasing ---------- */

test("the endless count carries the best until it is passed, then rules it through", () => {
  const el = { textContent: "", innerHTML: "", querySelector: (q) => (q === ".best-old" && /best-old/.test(el.innerHTML) ? {} : null) };
  const env = { $: () => el, bonusEndless: true, bonusGame: { id: "redacted" }, bonusScore: 4,
    endlessRecord: () => ({ best: 5 }), bonusScoreText: () => `${env.bonusScore} in a row` };
  const { paintBonusScore } = lift(APP, "paintBonusScore", env);
  const reads = () => el.innerHTML.replace(/<[^>]*>/g, "");
  paintBonusScore();
  assert.equal(reads(), "4 in a row · best 5");
  env.bonusScore = 5; paintBonusScore();
  assert.doesNotMatch(el.innerHTML, /best-old/, "level is not past");
  env.bonusScore = 6; paintBonusScore();
  assert.match(el.innerHTML, /<s class="best-old">5<\/s>/);
  assert.match(el.innerHTML, /is-arriving/);
  env.bonusScore = 7; paintBonusScore();
  assert.doesNotMatch(el.innerHTML, /is-arriving/, "the rule is drawn once");
  env.endlessRecord = () => ({ best: 0 }); env.bonusScore = 1; paintBonusScore();
  assert.equal(el.textContent, "1 in a row");
});

/* ---------- The back cover ---------- */

test("the remark counts the crosses under it", () => {
  const { bonusRemark } = lift(APP, "bonusRemark", { bonusTimed: () => false, bonusNet: () => false });
  assert.equal(bonusRemark(10, 10, true, 0), "not a page out of place");
  assert.equal(bonusRemark(9, 10, false, 1), "one smudge, no more");
  assert.equal(bonusRemark(45, 60, false, 1), "one smudge, no more");
  assert.equal(bonusRemark(18, 20, false, 2), "a few smudges");
  assert.equal(bonusRemark(7, 10, false, 3), "a few smudges");
  assert.equal(bonusRemark(6, 10, false, 4), "half the book");
  const { endlessRemark } = lift(APP, "endlessRemark", {});
  assert.doesNotMatch(endlessRemark(34), /no sign of stopping/);
});

function cover(over = {}) {
  const els = {}, el = () => ({ style: {}, classList: { add() {}, remove() {} }, addEventListener() {}, innerHTML: "", hidden: false });
  const env = {
    $: (id) => (els[id] ??= el()), escapeHtml, censor: (s) => s, performance, BONUS_ROUNDS: 10, ruthlessLensId: null, bonusEndless: false,
    bonusScore: 6, bonusRunStart: 1, bonusGame: { id: "name-that-song", name: "Name That Song", kicker: "k", tint: "#345" },
    bonusLog: Array.from({ length: 10 }, (_, i) => ({ n: i + 1, title: "Mine", note: "Speak Now", ok: i < 6 })),
    bonusTimed: () => false, bonusSweeps: () => false, bonusNet: () => false, bonusHasEndless: () => false, touchFirst: () => false,
    bonusMaxScore: () => 10, bonusBest: () => 8, bonusRecord: () => ({}), endlessRecord: () => ({ best: 5, plays: 2 }), bestOfText: (g, best) => `${best} / 10`,
    recordBonusRun: () => ({ best: 8, plays: 3 }), bonusRemark: () => "", endlessRemark: () => "", fmtTimeFine: String, roundHundredth: (n) => n, ...over,
  };
  lift(APP, ["endBonusRun", "dotted"], env).endBonusRun();
  return { run: env.bonusBackRun, els, env, page: els.bonusPlayBody.innerHTML };
}

test("a ten-page run says how far it was from the best", () => {
  assert.equal(cover().run.aside, "2 short of your best");
  assert.equal(cover({ bonusScore: 8 }).run.aside, "level with your best");
  assert.equal(cover({ bonusScore: 9 }).run.aside, "", "the stamp says a new best");
  assert.equal(cover({ bonusBest: () => 0 }).run.aside, "", "nothing to stand against on a first run");
  assert.match(cover().page, /bg-back-chain">2 short of your best</);
});

test("an endless card says what its number counts, on the page and in the picture", () => {
  const { run, page } = cover({ bonusEndless: true, bonusScore: 3, bonusLog: [{ n: 1, title: "Mine", note: "", ok: true }] });
  assert.equal(run.score + run.scoreSub, "3 in a row");
  assert.match(page, /bg-back-score is-row">3<span> in a row<\/span>/);
  const { run: ten } = cover();
  assert.equal(ten.score + ten.scoreSub, "6/10");
});

test("a run stopped with its page still live is over all the same: the page is shut, and a phone's gear comes back", () => {
  const off = [];
  const { env } = cover({ bonusEndless: true, bonusLocked: false, document: { body: { classList: { remove: (c) => off.push(c) } } } });
  assert.equal(env.bonusLocked, true);
  assert.deepEqual(off, ["page-live"]);
});

test("the ending is said the way the card prints it: a score that can fall is points, not a mark out of ten", () => {
  const aloud = (over) => { let said = ""; cover({ sayNext: (f) => { said = f(); }, bonusScoreText: () => "-1 point", ...over }); return said; };
  assert.equal(aloud({}), "Run complete. 6 out of 10.");
  assert.equal(aloud({ bonusScore: -1, bonusNet: () => true, netTally: () => "" }), "Run complete. -1 point.");
});

test("the small print turns between its units, and takes no dot to either side of the turn", () => {
  const { dotted } = lift(APP, "dotted", { escapeHtml });
  assert.equal(dotted("best 9 / 10 · played 12"), 'best\u00a09\u00a0/\u00a010<i class="bg-dot"> </i>played\u00a012');
  assert.equal(dotted("2 short of your best"), "2 short of your best", "one unit wraps where it likes");
  assert.equal(dotted(""), "");
  assert.match(css, /\.bg-dot \{[^}]*word-spacing[^}]*background: radial-gradient/);
});

test("the line above the card goes when the card says the same", () => {
  assert.equal(cover().els.bonusHud.style.display, "none");
  const { els } = cover({ bonusEndless: true });
  assert.notEqual(els.bonusHud?.style.display, "none");
  assert.deepEqual([els.bonusProgress.textContent, els.bonusScore.textContent], ["run over", ""], "an endless run keeps it, without the count the card gives");
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  assert.equal(app.match(/\$\("bonusHud"\)\.style\.display = "";/g).length, 2, "a new page and a new tracklist both bring it back");
});

test("an album in the note column goes by its short name", () => {
  const { shortAlbum } = (() => { const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
    const at = app.indexOf("const STATS_ALBUM_SHORT = {"), end = app.indexOf(";\n", app.indexOf("const shortAlbum")) + 1;
    return new Function(`${app.slice(at, end)} return { shortAlbum };`)(); })();
  assert.equal(shortAlbum("The Tortured Poets Department"), "TTPD");
  assert.equal(shortAlbum("The Life of a Showgirl"), "Showgirl");
  assert.equal(shortAlbum("reputation"), "reputation");
  assert.equal(shortAlbum("4 pts"), "4 pts");
  const bonusLog = [];
  lift(APP, "settleBonusRound", { bonusLog, shortAlbum, bonusGame: { id: "name-that-song" }, bonusEndless: false, settings: {}, bonusRound: 1,
    isRuthlessRun: () => false, isFixRun: () => false, isSlipGame: () => false, bonusPageScore: () => 0, bonusScore: 0,
    bonusPuzzle: { song: { title: "Clara Bow", album: "The Tortured Poets Department" } } }).settleBonusRound(false, "");
  assert.equal(bonusLog[0].note, "TTPD");
  assert.equal(bonusLog[0].album, "The Tortured Poets Department", "the record itself keeps its name");
});

// Every letter ten wide and every typed one five and a bit, so the arithmetic can be read off.
test("the saved picture shares a row out as the card does: the note gives way first, then the title", () => {
  const measureText = (s, font) => [...s].length * (/Caveat/.test(font) ? 10 : 5);
  const fitText = (str, font, max, spacing = 0) => {
    const w = (s) => measureText(s, font) + Math.max(0, s.length - 1) * spacing;
    let s = String(str);
    if (w(s) <= max) return s;
    while (s.length > 1 && w(s + "…") > max) s = s.slice(0, -1);
    return s + "…";
  };
  const { track } = lift("../../js/backcard.js", "track", { PAGE_TIME: /^\d+\.\d\ds$/, fitText, measureText, esc: String, COL_W: 272, RED: "red", TICK: "", CROSS: "", DASH: "", HALF: "" });
  const row = (title, note) => [...track({ n: 1, ok: true, title, note }, 0, 20, { ink: "i", inkSoft: "s" }).matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).slice(1);
  assert.deepEqual(row("Mine", "Carrie Underwood"), ["Mine", "CARRIE UNDERWOOD"], "a short title leaves a long note whole");
  const [title, note] = row("a".repeat(16), "Carrie Underwood");
  assert.equal(title, "a".repeat(16));
  assert.match(note, /^CARRIE .*…$/);
  const [long, least] = row("a".repeat(30), "Carrie Underwood");
  assert.match(long, /…$/);
  assert.ok(least.length >= 9, least);
  assert.equal(row("a".repeat(30), "untouched")[1], "UNTOUCHED", "ten letters or fewer are never cut");
  assert.deepEqual(row("a".repeat(30), ""), ["a".repeat(21) + "…"]);
  // However the letters fall, a short title is never cut for the last sliver of a long note's width.
  for (let n = 1; n < 24; n++) for (const said of ["c".repeat(31), "Gretchen Wilson", "d".repeat(12)])
    if (n * 10 + 6 + Math.min(10, said.length) * 5.7 <= 225) assert.equal(row("a".repeat(n), said)[0], "a".repeat(n), `${n} ${said}`);
});

test("the picture of a short run parts its pages as the card does, and comes up by the rows it does not need", () => {
  const back = (n) => {
    const svg = buildBackSVG({ vars: { ink: "#000", inkSoft: "#555", paper: "#fff", margin: "#f00", rule: "#eee" }, name: "Redacted", kicker: "", eyebrow: "", remark: "", score: "2", scoreSub: "", foot: "best 5", footer: "",
      tracks: Array.from({ length: n }, (_, i) => ({ n: i + 1, ok: true, title: "Mine", note: "" })) }, "");
    const xs = [...svg.matchAll(/<text x="([\d.]+)" y="[\d.]+" font-family="Courier Prime" font-size="10" fill="#555">\d+</g)].map((m) => m[1]);
    return [+/<svg [^>]*height="(\d+)"/.exec(svg)[1], xs.filter((x) => x === xs[0]).length, xs.filter((x) => x !== xs[0]).length];
  };
  assert.deepEqual(back(10), [514, 5, 5]);
  assert.deepEqual(back(7), [484, 4, 3]);
  assert.deepEqual(back(3), [424, 2, 1]);
  assert.deepEqual(back(1), [394, 1, 0]);
});

test("a phone's row keeps its note, and the note keeps ten letters", () => {
  assert.doesNotMatch(css, /\.bg-track\.ok \.bg-track-note[^{]*\{ display: none/);
  assert.match(css, /min-width: calc\(min\(10, var\(--n, 10\)\) \* \(1ch \+ 0\.7px\)\)/);
});

test("the end row's phone gap is asked of the window, since a row cannot answer its own container query", () => {
  assert.match(css, /@media \(max-width: 430px\) \{ \.end-row \{ gap: 8px; \} \}/);
  for (const block of css.split("@container (max-width").slice(1)) assert.doesNotMatch(block.slice(0, block.indexOf("\n  }\n")), /\.end-row \{/);
});

/* ---------- The ten marks in the margin ---------- */

test("the margin slashes the pages that got away, and a passed page is not one", () => {
  const marks = Array.from({ length: 10 }, () => { const on = []; return { on, classList: { add: (c) => on.push(c) } }; });
  const env = { $: () => ({ children: marks }), bonusGame: { id: "nashville", tint: "#a00" }, bonusEndless: false, bonusEnded: false, bonusRound: 4,
    BONUS_ROUNDS: 10, isRuthlessRun: () => false, isTrackRun: () => false, renderNotebookPageRegister() {},
    bonusLog: [{ n: 1, ok: true }, { n: 2, ok: false }, { n: 3, ok: false, passed: true }, { n: 4, ok: false, half: true }] };
  const { renderBonusPageRegister } = lift(APP, "renderBonusPageRegister", env);
  renderBonusPageRegister();
  assert.deepEqual(marks.slice(0, 5).map((m) => m.on.join()), ["", "is-missed", "is-passed", "is-missed", ""]);
  marks.forEach((m) => { m.on.length = 0; });
  env.bonusEndless = true; renderBonusPageRegister();
  assert.ok(marks.every((m) => !m.on.length), "an endless run has no stack to mark");
});
