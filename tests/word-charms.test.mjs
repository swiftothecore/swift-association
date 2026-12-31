// The four word charms: finishing a word, twenty of them, "page", and a change of heart. Change Of
// Heart must stay winnable on every notebook, so most of this file tries to lock it.
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { changeOfHeart, versionFamilies, mulberry32 } from "../js/util.js";
import { wordRegex } from "../js/match.js";
import {
  loadWordSongs, recordWordSongs, loadWordRecent, resetTally, resetAchievements, exportData, importData,
} from "../js/storage.js";
import {
  ACHIEVEMENTS, ACH_BY_ID, ACH_GROUP_OF, FINISH_WORD_SONGS, FINISH_WORDS_STITCHES, CHANGE_OF_HEART_RUN,
  WORD_SONGS_KEY, WORD_RECENT_KEY,
} from "../js/config.js";

class MemoryStorage {
  values = new Map();
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}
beforeEach(() => { globalThis.localStorage = new MemoryStorage(); });

const NOTHING_NEW = "answer-word-with-every-song-that-sings-it";
const TWENTY = "answer-20-words-with-every-song-that-sings-them";
const PAGE = "answer-page-with-every-song-that-sings-it";
const HEART = "answer-word-with-other-song-after-same-song-5-times-running";

// The real catalogue, flattened and matched the way loadData does it.
const json = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8"));
const allSongs = json("songs.json").flatMap(({ album, songs }) => songs.map((s) => ({
  title: s.title, album, _unreleased: album === "Unreleased",
  lyrics: Array.isArray(s.sections) ? s.sections.flatMap((x) => x.lines || []).join("\n") : s.lyrics || "",
})));
const families = versionFamilies(allSongs);
for (const s of allSongs) s._family = families.get(s);
const singers = new Map();
const songsContainingWord = (w) => {
  if (!singers.has(w)) { const rx = wordRegex(w, false); singers.set(w, allSongs.filter((s) => !s._unreleased && rx.test(s.lyrics))); }
  return singers.get(w);
};
const playableWords = json("words.json").filter((w) => songsContainingWord(w).length);
const songsFor = (w) => [...new Set(songsContainingWord(w).map((s) => s._family.title))];

function notebook() {
  const env = {
    allSongs, playableWords, songsContainingWord, Map, Set, Object, Array, changeOfHeart, loadWordSongs, loadWordRecent,
    FINISH_WORD_SONGS, FINISH_WORDS_STITCHES, CHANGE_OF_HEART_RUN, FINISH_WORD_CHARMS: [NOTHING_NEW, TWENTY, PAGE],
    earnedAchievements: {}, unlock(id) { env.earnedAchievements[id] = "now"; },
  };
  lift("../../js/app.js", ["songsSinging", "sbWordEntry", "finishedWords", "checkWordCharms"], env);
  const play = (word, ...titles) => {
    recordWordSongs(titles.map((title) => ({ correct: true, title, word })));
    env.checkWordCharms();
    return env.earnedAchievements;
  };
  return { env, play, has: (id) => !!env.earnedAchievements[id] };
}
const FINISHED = { [NOTHING_NEW]: "now", [TWENTY]: "now", [PAGE]: "now" };   // leaves only the habit to look for
const times = (n, t) => Array(n).fill(t);

test("the four charms are registered, and only the habit is masked", () => {
  for (const id of [NOTHING_NEW, TWENTY, PAGE, HEART]) {
    assert.equal(ACHIEVEMENTS.filter((a) => a.id === id).length, 1);
    assert.equal(ACH_GROUP_OF[id], "nemesis");   // The words
    assert.equal(ACH_BY_ID[id].secret, id === HEART);
  }
});

test("a word is finished by its last song, whichever version answers", () => {
  const book = notebook();
  const word = playableWords.find((w) => songsFor(w).length === 3), songs = songsFor(word);
  book.play(word, songs[0], songs[1], songs[1]);
  assert.equal(book.has(NOTHING_NEW), false);
  book.play(word, songs[2]);
  assert.equal(book.has(NOTHING_NEW), true);
  assert.equal(book.has(TWENTY), false);
});

test("a word with one or two songs never counts as finished", () => {
  const book = notebook();
  for (const w of playableWords.filter((x) => songsFor(x).length < FINISH_WORD_SONGS)) book.play(w, ...songsFor(w));
  assert.equal(book.has(NOTHING_NEW), false);
});

test("Twenty Stitches lands on the twentieth word", () => {
  const book = notebook(), words = playableWords.filter((w) => songsFor(w).length === 3 && w !== "page");
  words.slice(0, 19).forEach((w) => book.play(w, ...songsFor(w)));
  assert.equal(book.has(TWENTY), false);
  book.play(words[19], ...songsFor(words[19]));
  assert.equal(book.has(TWENTY), true);
});

test("“page” is a word any mode can finish, and finishing it earns The Last Page", () => {
  const songs = songsFor("page");
  assert.ok(playableWords.includes("page"));
  assert.equal(songs.length, 13);
  assert.ok(songs.includes("New Year's Day"));
  assert.ok(!songs.some((t) => wordRegex("page", false).test(t)), "a title song would shut Normal, Hard and Ultra out");
  const book = notebook();
  book.play("page", ...songs.slice(1));
  assert.equal(book.has(PAGE), false);
  book.play("page", songs[0]);
  assert.equal(book.has(PAGE), true);
});

test("Change Of Heart wants five running, then another song", () => {
  assert.equal(changeOfHeart(["a", "a", "a", "a", "b"], 5), false);
  assert.equal(changeOfHeart(times(9, "a"), 5), false);
  assert.equal(changeOfHeart(["a", "a", "a", "b", "a", "a", "c"], 5), false);
  assert.equal(changeOfHeart([...times(5, "a"), "b"], 5), true);
  assert.equal(changeOfHeart(["b", ...times(7, "a"), "b", "c"], 5), true);
  assert.equal(changeOfHeart([], 5), false);
  assert.equal(changeOfHeart(undefined, 5), false);
});

test("it counts across runs, and another version of the song is no change", () => {
  const live = allSongs.find((s) => s._family !== s && !s._unreleased), word = playableWords.find((w) =>
    songsContainingWord(w).includes(live) && songsContainingWord(w).includes(live._family) && songsFor(w).length > 1);
  const other = songsFor(word).find((t) => t !== live._family.title), book = notebook();
  for (let i = 0; i < 5; i++) book.play(word, i % 2 ? live.title : live._family.title);
  book.play(word, live.title);
  assert.equal(book.has(HEART), false);
  book.play(word, other);
  assert.equal(book.has(HEART), true);
});

test("Change Of Heart cannot be locked: a notebook that has used every song for every word", () => {
  // The whole catalogue filed, everything there is to do done, and the order of it lost.
  const full = Object.fromEntries(playableWords.map((w) => [w, Object.fromEntries(songsContainingWord(w).map((s) => [s.title, 9]))]));
  const words = playableWords.filter((w) => songsFor(w).length >= 2);
  assert.ok(words.length > 800);
  const book = notebook();
  for (const w of words) {
    book.env.earnedAchievements = { ...FINISHED };
    localStorage.setItem(WORD_SONGS_KEY, JSON.stringify({ [w]: full[w] }));
    localStorage.removeItem(WORD_RECENT_KEY);
    const [a, b] = songsFor(w);
    book.play(w, ...times(5, a));
    assert.equal(book.has(HEART), false, w);
    assert.equal(!!book.play(w, b)[HEART], true, w);
  }
});

test("Change Of Heart cannot be locked: any history at all, then the same six answers", () => {
  const rnd = mulberry32(13), pick = (list) => list[Math.floor(rnd() * list.length)];
  const words = playableWords.filter((w) => songsFor(w).length >= 2);
  const book = notebook();
  for (let n = 0; n < 1500; n++) {
    book.env.earnedAchievements = { ...FINISHED };
    globalThis.localStorage = new MemoryStorage();
    const w = pick(words), songs = songsContainingWord(w).map((s) => s.title);
    const before = Array.from({ length: Math.floor(rnd() * 40) }, () => (rnd() < 0.5 ? songs[0] : pick(songs)));
    recordWordSongs(before.map((title) => ({ correct: true, title, word: w })));
    // Then whatever else can happen to a notebook: a void, a backup restored, the order missing or mangled.
    const mishap = Math.floor(rnd() * 6);
    if (mishap === 1) resetTally();
    if (mishap === 2) resetAchievements();
    if (mishap === 3) { const b = exportData(); localStorage.removeItem(WORD_RECENT_KEY); importData(b); }
    if (mishap === 4) localStorage.removeItem(WORD_RECENT_KEY);
    if (mishap === 5) localStorage.setItem(WORD_RECENT_KEY, pick(["nope", "[]", "null", `{"${w}":7}`]));
    const [a, b] = songsFor(w);
    book.play(w, ...times(5, a));
    assert.equal(!!book.play(w, b)[HEART], true, `${w} after ${before.length} answers, mishap ${mishap}`);
  }
});

test("a habit from before the order was kept still counts, when only one song made it", () => {
  localStorage.setItem(WORD_SONGS_KEY, JSON.stringify({ gold: { Daylight: 7 }, rain: { Clean: 6, "Sparks Fly": 1 } }));
  const book = notebook();
  book.play("rain", "Midnight Rain");
  assert.equal(book.has(HEART), false, "which came last is not known, so nothing is claimed");
  book.play("gold", "Dress");
  assert.equal(book.has(HEART), true);
});

test("only a word's last few answers are kept, and voiding charms clears them", () => {
  recordWordSongs(times(40, { correct: true, title: "Daylight", word: "gold" }));
  assert.equal(loadWordRecent().gold.length, 10);
  assert.equal(loadWordSongs().gold.Daylight, 40);
  resetAchievements();
  assert.deepEqual(loadWordRecent(), {});
  assert.equal(loadWordSongs().gold.Daylight, 40);
});
