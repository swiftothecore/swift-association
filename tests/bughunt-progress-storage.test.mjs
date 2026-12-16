import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  exportData, importData, resetStatsAll, resetRecords, statsVoidedAt, runLogVoided,
  saveStats, appendHistory, loadMetrics, saveMetrics, bumpMugSips, tapPageMark, noteSelfTitledWord,
} from "../js/storage.js";

class MemoryStorage {
  values = new Map();
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}

beforeEach(() => { globalThis.localStorage = new MemoryStorage(); });

function playedNotebook() {
  saveStats({ played: 40, best: 12, totalScore: 300, scoreCounts: Array(14).fill(0) }, "medium");
  appendHistory({ s: 9, c: 9, n: 13, m: "medium", t: "classic", d: "2026-03-01T12:00:00.000Z", tm: 60 });
}

test("restoring a backup made before a Stats void lifts the void, so the restored runs show", () => {
  playedNotebook();
  const backup = exportData();
  resetStatsAll();
  assert.ok(statsVoidedAt());
  assert.ok(importData(backup) > 0);
  assert.equal(statsVoidedAt(), "", "the restored log is the boards' own log again");
});

test("restoring a backup made before a Records void lifts the log-voided mark", () => {
  playedNotebook();
  const backup = exportData();
  resetRecords();
  assert.equal(runLogVoided(), true);
  importData(backup);
  assert.equal(runLogVoided(), false);
});

test("a backup taken after a void keeps its own stamp, and one with no run log leaves it be", () => {
  playedNotebook();
  resetStatsAll();
  const stamp = statsVoidedAt();
  const afterVoid = exportData();
  importData(afterVoid);
  assert.equal(statsVoidedAt(), stamp);
  importData({ "swiftSongAssociation.settings": "{}" });
  assert.equal(statsVoidedAt(), stamp, "a settings-only file says nothing about the log");
});

test("voiding Stats keeps the running counts behind the mug, page-mark and self-titled charms", () => {
  saveMetrics({ ...loadMetrics(), roundsTotal: 200, roundsCorrect: 150 });
  for (let i = 0; i < 900; i++) bumpMugSips();
  tapPageMark("records");
  noteSelfTitledWord("red");
  resetStatsAll();
  const m = loadMetrics();
  assert.equal(m.roundsTotal, 0, "the stats themselves are voided");
  assert.equal(m.mugSips, 900);
  assert.deepEqual(m.marksTapped, { records: true });
  assert.deepEqual(m.selfTitled, { red: true });
});
