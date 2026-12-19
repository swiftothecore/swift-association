// Charms, pinned goals, the Mastery reward board and the desk calendar's seasons.
import test from "node:test";
import assert from "node:assert/strict";
import { lift, liftSource } from "./helpers/lift.mjs";
import { ACHIEVEMENTS, MODES, MODE_ORDER, TOTAL_ROUNDS, TS_MILESTONES } from "../js/config.js";

const APP = "../../js/app.js";
const charm = (id) => ACHIEVEMENTS.find((a) => a.id === id);
// One statement of endGame, picked out by the charm it awards.
const award = (id) => {
  const line = liftSource(APP, "endGame").split("\n").find((l) => l.includes(`unlock("${id}")`));
  assert.ok(line, id);
  return line;
};

/* ---------- Charm words against their triggers ---------- */

test("Where We Stood says the thirteen pages have to be right, not only reached", () => {
  const run = (results) => {
    const got = [];
    new Function("from", "roundResults", "unlock", award("reach-round-13-infinite-from-scratch"))(0, results, (id) => got.push(id));
    return got.length > 0;
  };
  const page13WithAMiss = [true, true, false, ...Array(10).fill(true)];
  assert.equal(run(Array(13).fill(true)), true);
  assert.equal(run(page13WithAMiss), false);
  const { desc } = charm("reach-round-13-infinite-from-scratch");
  assert.doesNotMatch(desc, /^reach round 13/i, "promises the charm to a run the trigger refuses");
  assert.match(desc, /right/i);
});

test("the two every-difficulty charms name the four difficulties they ask for", () => {
  for (const [id, stats] of [
    ["perfect-13-every-mode", { scoreCounts: { 13: 1 } }], ["win-every-difficulty", { best: 13, scoreCounts: {} }],
  ]) {
    const asked = [];
    let got = false;
    new Function("loadStats", "TOTAL_ROUNDS", "unlock", award(id))((m) => { asked.push(m); return stats; }, TOTAL_ROUNDS, () => { got = true; });
    assert.ok(got);
    const { desc } = charm(id);
    assert.ok(!/every difficulty/i.test(desc) || asked.length === MODE_ORDER.length, `"${desc}" only reads ${asked}`);
    for (const m of asked) assert.ok(desc.includes(MODES[m].label), `${desc} leaves out ${MODES[m].label}`);
  }
});

/* ---------- Charms about when you played ---------- */

test("a run that is not Classic, Infinite or Daily still earns the birthday and small-hours charms", () => {
  const finish = (day, hour, opened) => {
    const got = [];
    // Every end path calls this, and for Album Focus, Challenges, Custom and guests it is the only
    // one of the two that runs.
    lift(APP, "markRunBreadth", {
      devNoLog: false, unlock: (id) => got.push(id), todayKey: () => day, activeClock: () => ({ hour, minute: 5 }),
      runStartHour: opened, TS_MILESTONES, hasPlayedEveryWeekday: () => false, dayStreakEnding: () => 1,
      distinctDaysPlayed: () => 1, hasPlayedEveryMonth: () => false,
    }).markRunBreadth(null, "album");
    return got;
  };
  assert.ok(finish("2026-12-13", 15, 15).includes("play-on-taylors-birthday"));
  assert.ok(finish("2026-12-14", 0, 23).includes("play-between-midnight-and-1am"));
  assert.ok(finish("2026-12-14", 3, 3).includes("play-whole-game-in-3am-hour"));
  const plain = finish("2026-12-14", 3, 2);
  for (const id of ["play-on-taylors-birthday", "play-between-midnight-and-1am", "play-whole-game-in-3am-hour"]) assert.ok(!plain.includes(id), id);
});

/* ---------- The Mastery reward board ---------- */

test("opening a set tray does not glide the page when motion is reduced", () => {
  const src = liftSource(APP, "renderMasteryPage");
  const line = src.split("\n").find((l) => l.includes("tray.scrollIntoView("));
  const glide = (reduced) => {
    let how;
    new Function("opening", "tray", "motionReduced", "door", line)(true, { scrollIntoView: (o) => { how = o.behavior; } }, () => reduced, null);
    return how;
  };
  assert.notEqual(glide(true), "smooth");
  assert.equal(glide(false), "smooth");
});

/* ---------- The desk calendar's seasons ---------- */

test("Coyhaique keeps southern seasons like the rest of Chile", async () => {
  const { seasonMonth, MONTH_SEASON } = await import("../js/season.js");
  const had = globalThis.localStorage;
  const at = (timezone) => {
    globalThis.localStorage = { getItem: () => JSON.stringify({ timezone }) };
    try { return MONTH_SEASON[seasonMonth(0)]; } finally { globalThis.localStorage = had; }
  };
  assert.equal(at("America/Santiago"), "summer");
  assert.equal(at("America/Coyhaique"), "summer");
  assert.equal(at("America/New_York"), "winter");
});
