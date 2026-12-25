// The results page's step up the ladder: Relaxed offers Easy, Easy offers Normal, and each
// offer ends once the player has gone past the mode it is made on.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MODES, MODE_ORDER, DIFFICULTY_LADDER } from "../js/config.js";

const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const cut = (from, to) => { const i = app.indexOf(from); return app.slice(i, app.indexOf(to, i)); };
const steps = cut("const STEP_UPS = {", "// Cut from PLAY AGAIN's");
const earned = cut("function stepUpEarned(", "// True when it claimed");

function offer(from, { score = 10, played = [], daily = {} } = {}) {
  const loadStats = (m) => ({ played: played.includes(m) ? 1 : 0 });
  return new Function("score", "STEP_UP_SCORE", "dailyPlayedDates", "MODES", "MODE_ORDER", "DIFFICULTY_LADDER", "loadStats",
    `${earned}; return stepUpEarned("${from}");`)(score, 10, () => daily, MODES, MODE_ORDER, DIFFICULTY_LADDER, loadStats);
}

test("Relaxed leads to Easy and Easy leads to Normal", () => {
  const s = new Function(`${steps}; return STEP_UPS;`)();
  assert.deepEqual(Object.entries(s).map(([k, v]) => [k, v.to]), [["relaxed", "easy"], ["easy", "medium"]]);
});

test("Relaxed's offer needs a strong run and ends with any timed mode", () => {
  assert.equal(offer("relaxed", { played: ["relaxed"] }), true);
  assert.equal(offer("relaxed", { score: 9 }), false);
  for (const m of ["easy", "medium", "lyricist", "inf-3lives-easy"]) assert.equal(offer("relaxed", { played: [m] }), false, m);
});

test("Easy's offer survives Easy and Lyricist and ends at Normal or harder", () => {
  assert.equal(offer("easy", { played: ["relaxed", "easy", "lyricist", "inf-sudden-easy"] }), true);
  assert.equal(offer("easy", { score: 9 }), false);
  for (const m of ["medium", "hard", "ultra", "inf-sudden-medium"]) assert.equal(offer("easy", { played: [m] }), false, m);
  assert.equal(offer("easy", { daily: { "2026-12-25": 1 } }), false);
});
