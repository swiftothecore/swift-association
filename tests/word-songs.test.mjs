import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  loadWordSongs, recordWordSongs, recordGameTally, loadSongTally, saveSongTally, resetTally,
  exportData, importData,
} from "../js/storage.js";
import { WORD_SONGS_KEY } from "../js/config.js";

class MemoryStorage {
  values = new Map();
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}
beforeEach(() => { globalThis.localStorage = new MemoryStorage(); });

const page = (word, title, correct = true) => ({ correct, title, album: null, word });

test("counts each song against the word it answered, across games", () => {
  recordWordSongs([page("gold", "Daylight"), page("rain", "Daylight")]);
  recordWordSongs([page("gold", "Daylight"), page("gold", "Dancing With Our Hands Tied")]);
  assert.deepEqual(loadWordSongs(), {
    gold: { Daylight: 2, "Dancing With Our Hands Tied": 1 }, rain: { Daylight: 1 },
  });
});

test("misses and pages with no word or no song write nothing", () => {
  recordWordSongs([page("gold", null, false), page(null, "Daylight"), page("gold", null), null]);
  assert.equal(localStorage.getItem(WORD_SONGS_KEY), null);
});

test("an extra song off a multi page pairs with its word without counting the word twice", () => {
  const rounds = [page("gold", "Daylight"),
    { correct: true, title: "Getaway Car", album: null, word: null, answered: "gold" }];
  recordWordSongs(rounds);
  recordGameTally(rounds);
  assert.deepEqual(loadWordSongs().gold, { Daylight: 1, "Getaway Car": 1 });
  assert.equal(loadSongTally().words.gold, 1);
});

test("a renamed title keeps its count", () => {
  localStorage.setItem(WORD_SONGS_KEY, JSON.stringify({ battle: { "Let's Go (Battle)": 2, "Let's Go": 1 } }));
  assert.deepEqual(loadWordSongs().battle, { "Let's Go": 3 });
});

test("saving the tally leaves it alone, the tally reset clears it and a backup carries it", () => {
  recordWordSongs([page("gold", "Daylight")]);
  saveSongTally(loadSongTally());
  const backup = exportData();
  resetTally();
  assert.deepEqual(loadWordSongs(), {});
  importData(backup);
  assert.deepEqual(loadWordSongs(), { gold: { Daylight: 1 } });
});
