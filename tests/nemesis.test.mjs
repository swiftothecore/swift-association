// The nemesis is the word missed most that has not been answered since: answering it moves the
// clipping on to the next one, and missing it again brings it back.
import test from "node:test";
import assert from "node:assert/strict";
import { TALLY_KEY, WORD_CAUGHT_KEY } from "../js/config.js";

const values = new Map();
globalThis.localStorage = {
  get length() { return values.size; }, key: (i) => [...values.keys()][i] ?? null,
  getItem: (k) => values.get(k) ?? null, setItem: (k, v) => { values.set(k, String(v)); }, removeItem: (k) => { values.delete(k); },
};
const { recordGameTally, nemesisWord, loadCaughtWords, resetTally, exportData, importData } = await import("../js/storage.js");

const miss = (word, n = 1) => Array.from({ length: n }, () => ({ correct: false, title: null, album: null, word }));
const hit = (word) => [{ correct: true, title: "Style", album: "1989", word }];
const older = (misses, words) => { values.clear(); values.set(TALLY_KEY, JSON.stringify({ songs: {}, albums: {}, words, misses })); };

test("catching the nemesis hands the clipping to the next most missed word", () => {
  values.clear();
  recordGameTally([...miss("ghost", 8), ...miss("rain", 5), ...miss("gold", 2)]);
  assert.deepEqual(nemesisWord(), { key: "ghost", count: 8, again: false });
  recordGameTally(hit("ghost"));
  assert.deepEqual(nemesisWord(), { key: "rain", count: 5, again: false });
  recordGameTally([...hit("rain"), ...hit("gold")]);
  assert.equal(nemesisWord(), null, "nothing left at large");
});

test("a caught word missed again is back, with every old miss against it", () => {
  values.clear();
  recordGameTally([...miss("ghost", 8), ...miss("rain", 5)]);
  recordGameTally(hit("ghost"));
  recordGameTally(miss("ghost"));
  assert.deepEqual(nemesisWord(), { key: "ghost", count: 9, again: true });
});

test("inside one game the order of the pages decides it", () => {
  values.clear();
  recordGameTally([...miss("ghost", 2), ...hit("ghost")]);
  assert.equal(nemesisWord(), null);
  values.clear();
  recordGameTally([...hit("ghost"), ...miss("ghost", 2)]);
  assert.deepEqual(nemesisWord(), { key: "ghost", count: 2, again: false });
});

test("a word answered first and missed for the first time in a later game is at large", () => {
  values.clear();
  recordGameTally(hit("ghost"));
  recordGameTally(miss("ghost", 2));
  assert.equal(nemesisWord()?.key, "ghost");
});

test("an older notebook counts any word it has answered as caught, until the next miss", () => {
  older({ ghost: 8, rain: 5 }, { ghost: 1 });
  assert.equal(nemesisWord().key, "rain");
  recordGameTally(hit("gold"));
  assert.equal(nemesisWord().key, "rain", "the first game written after it changes nothing it did not touch");
  recordGameTally(miss("ghost"));
  assert.deepEqual(nemesisWord(), { key: "ghost", count: 9, again: true });
});

test("a cleared tally forgets its catches, and an older backup is not read against this notebook's", () => {
  older({ ghost: 3 }, {});
  const backup = exportData();
  recordGameTally(hit("ghost"));
  assert.equal(nemesisWord(), null);
  importData(backup);
  assert.deepEqual(nemesisWord(), { key: "ghost", count: 3, again: false });
  recordGameTally(hit("ghost"));
  resetTally();
  assert.equal(values.has(WORD_CAUGHT_KEY), false);
  recordGameTally(miss("ghost", 2));
  assert.deepEqual(nemesisWord(), { key: "ghost", count: 2, again: false });
});

test("a damaged record is read as an older notebook's", () => {
  for (const bad of ["{", "null", "[]", "7"]) {
    older({ ghost: 3, rain: 2 }, { ghost: 1 });
    values.set(WORD_CAUGHT_KEY, bad);
    assert.deepEqual(loadCaughtWords(), { ghost: 3 }, bad);
    assert.equal(nemesisWord().key, "rain", bad);
  }
});
