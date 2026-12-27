// Infinite: what a run past its best may keep, what a run that named nothing may not claim, the strand past page
// 13, the words for the lives, the page stamps, and the count line's room.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { braceletLayout } from "../js/bracelet.js";

const APP = "../../js/app.js";
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const pages = (n, missed = 0) => Array.from({ length: n }, (_, i) => i >= missed);

/* ---------- Closing the notebook past the best ---------- */

function live(over = {}) {
  const went = [];
  const env = { gameType: "infinite", runFolded: false, score: 18, roundResults: pages(18), round: 19, runCarry: null, runBestPage: 16,
    screens: { game: { classList: { contains: () => true } } }, runDecided: () => false, runOver: () => false, dailySurrendered: false, devNoLog: false,
    roundHinted: [], hintsUsed: 0, dailyRunDate: null, todayKey: () => "2026-12-27",
    earnSticker: (id) => went.push(id), endGame: () => went.push("ended"), foldRunProgress: () => went.push("left"), ...over };
  const { infiniteCanStop, quitAsk, quitGame } = lift(APP, ["infiniteCanStop", "quitAsk", "quitGame"], env);
  return { env, went, stop: infiniteCanStop, ask: () => quitAsk().ask, quit: quitGame };
}

test("only an answered page past the best, with a song named, is there to stop on", () => {
  assert.equal(live().stop(), true);
  assert.equal(live({ roundResults: pages(17), score: 17 }).stop(), true);
  assert.equal(live({ roundResults: pages(16), score: 16 }).stop(), false, "level with the best is not past it");
  assert.equal(live({ roundResults: pages(2, 2), score: 0, runBestPage: 0 }).stop(), false, "nothing named");
  assert.equal(live({ roundResults: pages(1), score: 1, runBestPage: 0 }).stop(), true, "a board with no best yet");
  assert.equal(live({ gameType: "classic" }).stop(), false);
  // An encore carries its classic pages, which were filed at their own end.
  assert.equal(live({ runCarry: { from: 13 }, roundResults: pages(13), score: 13, runBestPage: 9 }).stop(), false);
  assert.equal(live({ runCarry: { from: 13 }, roundResults: pages(14), score: 14, runBestPage: 9 }).stop(), true);
});

test("a stopped run ends once, and any other is left part-way", () => {
  const kept = live();
  assert.equal(kept.ask(), "stop here?");
  kept.quit();
  assert.deepEqual(kept.went, ["jewel-bathtub", "ended"]);
  const short = live({ roundResults: pages(16, 1), score: 15 });
  assert.equal(short.ask(), "lose this score?");
  short.quit();
  assert.deepEqual(short.went, ["left"]);
  // Another page has banked this one's songs (unparkRun): ending it here would count them twice.
  const banked = live({ runFolded: true, dailySurrendered: true });
  banked.quit();
  assert.ok(!banked.went.includes("ended"));
});

test("a hint taken on the page the run stopped on is not part of the run", () => {
  const hinted = [true, ...Array(17).fill(false), true];
  const mid = live({ roundHinted: hinted.slice(), hintsUsed: 2 });
  mid.quit();
  assert.equal(mid.env.hintsUsed, 1);
  assert.equal(mid.env.roundHinted.length, 18);
  const verdict = live({ round: 18, roundHinted: [...Array(17).fill(false), true], hintsUsed: 1 });   // answered, so it counts
  verdict.quit();
  assert.equal(verdict.env.hintsUsed, 1);
});

/* ---------- What the results may say ---------- */

test("an Infinite run that named nothing sets no best, on the records or on Stats", async () => {
  assert.match(app, /if \(boardScore > 0 && \(score > 0 \|\| !isInfinite\) && !devNoLog\)/);
  assert.match(app, /updateStats\(boardScore, mode, gameMaxStreak, isInfinite && !score \? 0 : boardScore\)/);
  const store = new Map(), kept = globalThis.localStorage;
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
  try {
    const { updateStats, loadStats } = await import("../js/storage.js");
    updateStats(1, "inf-sudden-hard", 0, 0);
    assert.deepEqual([loadStats("inf-sudden-hard").played, loadStats("inf-sudden-hard").best], [1, 0]);
    updateStats(7, "inf-sudden-hard", 6);
    assert.equal(loadStats("inf-sudden-hard").best, 7);
  } finally { globalThis.localStorage = kept; }
});

test("a run near its best says how near, one level says so, and only one past it is a new best", () => {
  const from = app.indexOf("    const off = isInfinite && prevBest"), to = app.indexOf("      // R-E-V-E-N-G-E", from);
  assert.ok(from > 0 && to > from, "endGame's best line moved");
  const line = (boardScore, best, isBest = boardScore > best) => {
    let said = null;
    new Function("isInfinite", "prevBest", "boardScore", "isBest", "showNewBestBanner", "plural", "recTime", "hintsUsed", "currentMode", "fasterBy", "hintCountLabel",
      app.slice(from, to) + "}")(true, best ? { score: best } : undefined, boardScore, isBest, (text, near = false) => { said = [text, near]; },
      (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`, null, 0, { label: "Normal" }, null, null);
    return said;
  };
  assert.deepEqual(line(19, 16), ["a new personal best", false]);
  assert.deepEqual(line(4, 0, true), ["a new personal best", false]);
  assert.deepEqual(line(16, 16), ["level with your best", true]);
  assert.deepEqual(line(16, 16, true), ["level with your best", true], "first on the board by its hints, and still no further");
  assert.deepEqual(line(15, 16), ["1 page short of your best", true]);
  assert.deepEqual(line(11, 16), ["5 pages short of your best", true]);
  assert.equal(line(10, 16), null);
});

/* ---------- The lives, the stamps, and the strand ---------- */

test("every miss says what it left, and the last one that it was the last", () => {
  const note = (over) => lift(APP, "livesLeftNote", { gameType: "infinite", customInfinite: () => false, runStartingLives: () => 3,
    countWord: (n) => ["", "one", "two"][n] || String(n), ...over }).livesLeftNote().replace(/<[^>]*>/g, "");
  assert.equal(note({ lives: 2 }), "two lives left");
  assert.equal(note({ lives: 1 }), "one life left");
  assert.equal(note({ lives: 0 }), "that was your last life");
  assert.equal(note({ lives: 0, runStartingLives: () => 1 }), "that was your one life");
  assert.equal(note({ gameType: "custom", customInfinite: () => true, lives: 40 }), "40 lives left");
  assert.equal(note({ gameType: "classic", lives: 3 }), "");
});

test("a lost life is struck as it goes, and the old strokes stay as they are", () => {
  const el = { dataset: {}, innerHTML: "", classList: { toggle() {}, add() {}, remove() {} } };
  const env = { $: () => el, gameType: "infinite", customInfinite: () => false, runStartingLives: () => 3, LIVES_MARKS_MAX: 7, lives: 3 };
  const { renderLives } = lift(APP, "renderLives", env);
  const marks = (lives) => { env.lives = lives; renderLives(); return [...el.innerHTML.matchAll(/class="life-mark([^"]*)"/g)].map((m) => m[1].trim()); };
  assert.deepEqual(marks(3), ["", "", ""]);
  assert.deepEqual(marks(2), ["", "", "spent is-struck"]);
  assert.deepEqual(marks(2), ["", "", "spent"], "the next page draws it already there");
  assert.deepEqual(marks(1), ["", "spent is-struck", "spent"]);
  assert.deepEqual(marks(3), ["", "", ""], "a new run");
});

test("the page past the best and the pages worth reaching are stamped, once a song is named", () => {
  const stamped = (page, over = {}) => {
    const stamp = { textContent: "", classList: { remove() {}, add() {} } };
    lift(APP, "stampMilestone", { gameType: "infinite", score: 1, runBestPage: 16, roundResults: pages(page), MILE_PAGES: new Set([13, 22, 50, 89]),
      $: () => stamp, ...over }).stampMilestone();
    return stamp.textContent;
  };
  assert.deepEqual([13, 16, 17, 18, 22, 50, 89, 100, 101, 150].map((n) => stamped(n)),
    ["page 13", "", "new best", "", "page 22", "page 50", "page 89", "page 100", "", "page 150"]);
  assert.equal(stamped(22, { runBestPage: 21 }), "new best", "the best wins where both fall on one page");
  assert.equal(stamped(1, { runBestPage: 0 }), "", "nothing to beat on a first run");
  assert.equal(stamped(17, { score: 0 }), "");
  assert.equal(stamped(13, { gameType: "classic" }), "");
});

test("past page 13 the strand keeps the last twelve beads and the page it is on", () => {
  for (const [page, start] of [[1, 0], [13, 0], [14, 1], [26, 13], [27, 14], [101, 88]]) {
    const { visibleStart, visibleCount, slots } = braceletLayout(Math.ceil(page / 13) * 13, page, page - 1, true);
    assert.deepEqual([visibleStart, visibleCount], [start, 13], `page ${page}`);
    assert.ok(slots.some((s) => s.index === page - 1), `page ${page} is on it`);
  }
  assert.deepEqual([braceletLayout(31, 31, 30, true).visibleStart, braceletLayout(31, 31, 30, true).visibleCount], [18, 13]);   // Thirty-One's own last page
});

/* ---------- The count line ---------- */

test("a mode's name goes only when it does not fit, and the ink edge's pull is not counted against it", () => {
  const crowded = (words, box, textIndent = "0px", named = true) => {
    let on = false;
    const name = { hidden: false, classList: { add: () => { on = true; }, remove: () => { on = false; } },
      getClientRects: () => [1], getBoundingClientRect: () => ({ width: box }) };
    lift(APP, "fitModeName", { $: (id) => (id === "modeLabel" ? name : { hidden: !named }),
      document: { createRange: () => ({ selectNodeContents() {}, getBoundingClientRect: () => ({ width: words }) }) },
      getComputedStyle: () => ({ paddingLeft: "2px", paddingRight: "7px", borderRightWidth: "1px", textIndent }) }).fitModeName();
    return on;
  };
  assert.equal(crowded(45, 55), false);
  assert.equal(crowded(45.5, 55), true);
  assert.equal(crowded(45, 54.53, "-0.47px"), false);
  assert.equal(crowded(80, 55, "0px", false), false, "a run with a fixed length keeps its dots");
});
