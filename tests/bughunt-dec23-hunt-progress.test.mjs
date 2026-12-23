// What a run writes and what reads it back: the finds of a run left part-way, the charms read off
// the catalogue tally, the pinned goal's door and the Daily's seal. Each drives the real function.
import test from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";

function memory(seed = {}) {
  const values = new Map(Object.entries(seed));
  return {
    get length() { return values.size; }, key: (i) => [...values.keys()][i] ?? null,
    getItem: (k) => values.get(k) ?? null, setItem: (k, v) => { values.set(k, String(v)); }, removeItem: (k) => { values.delete(k); },
  };
}
globalThis.localStorage = memory();
const storage = await import("../js/storage.js");

/* ---------- A challenge left part-way ---------- */

const doubleTrouble = (over = {}) => ({
  devNoLog: false, runFolded: false, gameType: "challenge", runCarry: null, runProgressId: "c1", challengeRunActive: true,
  currentChallenge: { id: "double-trouble", rule: "multi" }, currentMode: { id: "medium" }, score: 1,
  roundResults: [true, false], roundSongs: ["Fifteen", null], roundAlbums: ["Fearless", null], roundWords: ["kiss", "gold"],
  roundMultiNamed: [[{ title: "Love Story", album: "Fearless" }], []],
  seaRuleActive: () => false, oddOneRuleActive: () => false, commonRuleActive: () => false,
  consumeRunCheckpoint: () => true, clearRunCheckpoint() {}, boardMode: () => "medium", checkLifetimeLadders() {},
  recordGameTally: storage.recordGameTally, recordWordSongs: storage.recordWordSongs, loadSongTally: storage.loadSongTally,
  foldsCatalogue: () => true, ...over,
});

test("a challenge left part-way keeps the songs it found, as an Album Focus run does", () => {
  globalThis.localStorage = memory();
  const noted = [];
  const env = doubleTrouble({ noteUnfinished: (...a) => noted.push(a) });
  lift(APP, ["foldRunProgress", "multiNamedRows", "foldCatalogue", "recallsOwnSongs"], env).foldRunProgress();
  const tally = storage.loadSongTally();
  assert.deepEqual(tally.songs, { Fifteen: 1, "Love Story": 1 }, "both songs named on the page are found");
  assert.deepEqual(tally.words, { kiss: 1 }, "the page's word counts once");
  assert.deepEqual(tally.misses, { gold: 1 });
  assert.deepEqual(noted, [], "a challenge has no board to note an unfinished run on");
});

test("a challenge left by a link keeps its finds too", () => {
  globalThis.localStorage = memory();
  const session = memory();
  const env = doubleTrouble({
    sessionStorage: session, localStorage: globalThis.localStorage, performance: { getEntriesByType: () => [{ type: "navigate" }] },
    RUN_CHECKPOINT_KEY: "cp", RUN_RECEIPTS_KEY: "rc", TAB_ID: "t", noteUnfinished() { assert.fail("noted on a board"); },
  });
  const page = lift(APP, ["checkpointRunProgress", "recoverRunProgress", "consumeRunCheckpoint", "clearRunCheckpoint", "runCheckpointReceipts",
    "multiNamedRows", "recallsOwnSongs"], env);
  page.checkpointRunProgress(false, true);
  assert.equal(page.recoverRunProgress(), true);
  assert.deepEqual(storage.loadSongTally().songs, { Fifteen: 1, "Love Story": 1 });
});
