import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { watchSecondsAt } from "../js/form13.js";
import {
  bumpDailyStreak, exportData, importData, loadDailyStreak, loadMetrics, loadTypesPlayed, markTypePlayed,
  saveDailyResult, saveStats, totalPlayed,
} from "../js/storage.js";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";

class MemoryStorage {
  values = new Map();
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}
beforeEach(() => { globalThis.localStorage = new MemoryStorage(); });

test("a tap on Form 13's watch is the second it lands on, wherever the hand was", () => {
  const face = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 118, height: 130 }) };
  const at = (sec, cur, press) => {
    const a = (sec * 6 - 90) * Math.PI / 180;
    return watchSecondsAt(face, 59 + Math.cos(a) * 30, 71 + Math.sin(a) * 30, cur, press);
  };
  assert.equal(at(5, 60, true), 5);
  assert.equal(at(7, 58, true), 7);
  assert.equal(at(55, 3, true), 55);
  // Taking hold of the hand at the top, and dragging it over, still stop there.
  assert.equal(at(2, 60, true), 60);
  assert.equal(at(5, 60), 60);
  assert.equal(at(55, 3), 0);
});

test("the repeats of a held Enter do not work the control the press moved on to", () => {
  const heard = [];
  const env = { document: { addEventListener: (type, fn, capture) => { if (type === "keydown" && capture) heard.push(fn); } },
    window: { addEventListener() {} } };
  try { lift(APP, "wireInput", env).wireInput(); } catch { /* the rest of the wiring needs a page */ }
  const control = () => ({ matches: () => false, closest: () => null });
  const press = (target, repeat) => {
    let spent = false;
    const e = { key: "Enter", repeat, target, preventDefault() { spent = true; }, stopImmediatePropagation() {} };
    heard.forEach((fn) => fn(e));
    return spent;
  };
  const gear = control(), close = control();
  assert.equal(press(gear, false), false);
  assert.equal(press(close, true), true, "still the gear's press");
  assert.equal(press(close, false), false, "a press of its own");
  assert.equal(press(close, true), false);
});

test("a notebook that has only played a guest, or only has old boards, is not welcomed as new", () => {
  const greeted = () => {
    let shown = false;
    const env = { settings: { firstRunDone: false }, introForced: false, introArmed: false, welcomeSkipped: false,
      loadMetrics, loadTypesPlayed, totalPlayed, silenceFirstImpressions() {}, openFirstRun() { shown = true; } };
    const names = ["maybeRunFirstRun", "welcomeAhead"];
    try { lift(APP, "playedBefore", env); } catch { /* not there before the fix */ }
    const { maybeRunFirstRun, welcomeAhead } = lift(APP, names, env);
    maybeRunFirstRun();
    assert.equal(welcomeAhead(), shown, "the desk behind it is stripped only for the welcome");
    return shown;
  };
  assert.equal(greeted(), true, "a blank notebook");
  markTypePlayed("guest");
  assert.equal(greeted(), false, "a guest run finished");
  localStorage = new MemoryStorage();
  saveStats({ played: 9, best: 11 }, "medium");
  assert.equal(greeted(), false, "a backup from before the metrics");
});

test("a restored backup's streak carries on through the days played since it was made", () => {
  const play = (day) => { saveDailyResult(day, { score: 7 }); bumpDailyStreak(day); };
  ["2026-12-20", "2026-12-21"].forEach(play);
  const backup = exportData();
  ["2026-12-22", "2026-12-23"].forEach(play);
  importData(backup);
  importData(backup);   // the app lays it down twice
  assert.deepEqual(loadDailyStreak(), { current: 4, best: 4, lastPlayed: "2026-12-23" });
  play("2026-12-24");
  assert.equal(loadDailyStreak().current, 5, "no day was missed");

  // A day really missed between the two still ends the older run, and keeps its best.
  localStorage = new MemoryStorage();
  ["2026-12-19", "2026-12-20", "2026-12-21"].forEach(play);
  const older = exportData();
  localStorage = new MemoryStorage();
  play("2026-12-23");
  importData(older);
  assert.deepEqual(loadDailyStreak(), { current: 1, best: 3, lastPlayed: "2026-12-23" });
});
