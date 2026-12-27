// The Songbook's Guests tab: the guests' songs are kept, kept apart from hers, and go where the rest of the notebook goes.
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { guestSongsOf } from "./helpers/guest-songs.mjs";
import * as S from "../js/storage.js";
import { GUESTS, GUEST_KEY, GUEST_SONGS_KEY, TALLY_KEY } from "../js/config.js";
import { GUEST_SONGS } from "../js/guestsongs.js";
import { escapeHtml } from "../js/util.js";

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
const page = (word, title, correct = true) => ({ correct, title, word });
const found = (id) => Object.keys(S.guestSongsFound(id).songs).sort();
const everythingBut = (...keys) => Object.fromEntries([...localStorage.values].filter(([k]) => !keys.includes(k)));

test("the list the tab is drawn from is the catalogues' own", () => {
  assert.deepEqual(GUEST_SONGS, guestSongsOf(GUESTS), "run scripts/guests/bake-songs.mjs");
  for (const g of GUESTS) {
    const titles = GUEST_SONGS[g.id].flatMap((a) => a[2]);
    assert.equal(titles.length, g.songCount, g.id);
    assert.equal(new Set(titles).size, titles.length, `${g.id} has two songs of one title, and a title is all that is kept`);
    for (const [album, ink] of GUEST_SONGS[g.id]) assert.match(ink, /^#[0-9a-f]{6}$/i, `${g.id} ${album}`);
  }
});

test("the list opens offline: it is saved with the game, and the catalogues are not", () => {
  const sw = readFileSync(new URL("../sw.js", import.meta.url), "utf8"), assets = sw.slice(sw.indexOf("const ASSETS"), sw.indexOf("const PRECACHED"));
  assert.match(assets, /^ {2}"js\/guestsongs\.js"/m);
  assert.doesNotMatch(assets, /^ {2}"data\/guests\//m);
});

test("a title two artists share is found only for the one it was named on, and never for her", () => {
  S.recordGameTally([{ correct: true, title: "Mine", album: "Speak Now", word: "careful" }]);
  const hers = everythingBut();
  S.recordGuestSongs("beyonce", [page("ghost", "Haunted"), page("love", "Mine"), page("miss", "Halo", false)]);
  S.recordGuestSongs("harry-styles", [page("gold", "Daylight")]);
  assert.deepEqual(everythingBut(GUEST_SONGS_KEY), hers, "nothing of hers was written to");
  assert.deepEqual(S.loadSongTally().songs, { Mine: 1 });
  assert.deepEqual(S.loadWordSongs(), {});
  assert.deepEqual(found("beyonce"), ["Haunted", "Mine"]);
  assert.deepEqual(found("harry-styles"), ["Daylight"]);
  assert.deepEqual(found("miley-cyrus"), []);
});

test("nothing that counts her songs reads the guests' record", () => {
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const readers = [...app.matchAll(/^(?:async )?function (\w+)\([\s\S]*?^}/gm)].filter((m) => /guestSongsFound\(|loadGuestSongs\(/.test(m[0])).map((m) => m[1]);
  assert.deepEqual(readers.filter((n) => n !== "buildDevApi").sort(), ["dangerItems", "guestBook", "guestSongsDoorHTML"]);
});

function run(over = {}) {
  const wrote = [], env = {
    gameType: "guest", guestRunId: "beyonce", devNoLog: false, runFolded: false, runProgressId: null, runCarry: null, score: 1,
    roundResults: [true, false, true], roundSongs: ["Haunted", null, "Halo"], roundWords: ["ghost", "gold", "light"], roundAlbums: ["BEYONCÉ", null, null],
    hintsUsed: 0, focusDifficulty: "easy", GUESTS, GUEST_TARGET: 13, TOTAL_ROUNDS: 13, MODES: {}, escapeHtml,
    recordGuestSongs: S.recordGuestSongs, guestRecord: S.guestRecord, recordGuestRun: S.recordGuestRun,
    foldCatalogue: () => wrote.push("foldCatalogue"), recordGameTally: () => wrote.push("tally"), recordWordSongs: () => wrote.push("words"),
    noteUnfinished: () => wrote.push("unfinished"), checkLifetimeLadders: () => wrote.push("ladders"), document: { querySelector: () => ({}) }, ...over };
  lift(APP, ["endGuest", "foldGuestSongs", "foldRunProgress"], env);
  return { env, wrote };
}
test("a guest run finished keeps its songs, and folds nothing into her catalogue", () => {
  const { env, wrote } = run();
  env.endGuest();
  assert.deepEqual(found("beyonce"), ["Halo", "Haunted"]);
  assert.equal(S.guestSongsFound("beyonce").old, false, "a first run is not one from before songs were kept");
  assert.deepEqual(wrote, []);
  assert.equal(localStorage.getItem(TALLY_KEY), null);
});
test("a guest run left part-way keeps them too, once, with no score on the board", () => {
  const { env, wrote } = run();
  env.foldRunProgress();
  env.foldRunProgress();
  assert.deepEqual(S.guestSongsFound("beyonce").songs, { Haunted: 1, Halo: 1 });
  assert.deepEqual(wrote, []);
  assert.equal(localStorage.getItem(GUEST_KEY), null);
  const off = run({ devNoLog: true });
  off.env.foldRunProgress();
  assert.deepEqual(S.guestSongsFound("beyonce").songs, { Haunted: 1, Halo: 1 }, "nothing is kept with logging off");
});

test("a guest run a phone dropped is kept by the next page, for that guest alone", () => {
  const session = new Map(), wrote = [];
  const env = {
    gameType: "guest", guestRunId: "harry-styles", devNoLog: false, runFolded: false, runProgressId: null, runCarry: null, TAB_ID: "t", score: 1,
    roundResults: [true], roundSongs: ["Daylight"], roundAlbums: ["Harry's House"], roundWords: ["gold"], boardMode: () => "easy", GUESTS,
    RUN_CHECKPOINT_KEY: "cp", RUN_RECEIPTS_KEY: "rc", performance: { getEntriesByType: () => [{ type: "reload" }] },
    sessionStorage: { getItem: (k) => session.get(k) ?? null, setItem: (k, v) => session.set(k, v), removeItem: (k) => session.delete(k) },
    localStorage, recordGuestSongs: S.recordGuestSongs, recordGameTally: () => wrote.push("tally"), recordWordSongs: () => wrote.push("words"), noteUnfinished: () => wrote.push("unfinished") };
  lift(APP, ["checkpointRunProgress", "recoverRunProgress", "consumeRunCheckpoint", "runCheckpointReceipts", "clearRunCheckpoint"], env);
  env.checkpointRunProgress();
  assert.equal(env.recoverRunProgress(), true);
  assert.equal(env.recoverRunProgress(), false);
  assert.deepEqual(S.guestSongsFound("harry-styles").songs, { Daylight: 1 });
  assert.deepEqual(wrote, []);
});

test("somebody who played before songs were kept is told so, and nobody else is", () => {
  S.recordGuestRun("wicked-soundtrack", 13, "easy");
  S.noteOldGuestRuns();
  S.recordGuestSongs("wicked-soundtrack", [page("green", "Popular")]);
  S.recordGuestSongs("beyonce", []);
  S.recordGuestRun("beyonce", 0, "easy");
  S.noteOldGuestRuns();
  assert.equal(S.guestSongsFound("wicked-soundtrack").old, true, "still true once new songs are found");
  assert.equal(S.guestSongsFound("beyonce").old, false);
});

test("a backup carries the guests' songs, and restoring one puts them back", () => {
  S.recordGuestRun("beyonce", 9, "easy");
  localStorage.setItem(GUEST_SONGS_KEY, JSON.stringify({}));
  S.recordGuestSongs("beyonce", [page("ghost", "Haunted")]);
  const signed = GUEST_SONGS["olivia-rodrigo"].flatMap((a) => a[2]).find((t) => t.startsWith("u + me"));
  S.recordGuestSongs("olivia-rodrigo", [page("love", signed)]);
  const backup = JSON.parse(JSON.stringify(S.exportData()));
  localStorage.values.clear();
  S.importData(backup);
  assert.deepEqual(found("beyonce"), ["Haunted"]);
  assert.deepEqual(S.loadSongTally().songs, {});
  assert.deepEqual(found("olivia-rodrigo"), [signed], "a title with a sign in it comes through as it was");
  assert.equal(S.guestSongsFound("beyonce").old, false);
});
test("a backup from before songs were kept says so of the guests it brings", () => {
  S.recordGuestRun("miley-cyrus", 7, "hard");
  const backup = S.exportData();
  assert.equal(GUEST_SONGS_KEY in backup, false);
  localStorage.values.clear();
  S.recordGuestSongs("beyonce", [page("ghost", "Haunted")]);
  S.importData(backup);
  assert.equal(S.guestSongsFound("miley-cyrus").old, true);
  assert.deepEqual(found("beyonce"), ["Haunted"]);
});

test("voiding the Songbook line empties the guests' songs with hers, and undo brings both back", () => {
  S.recordGuestRun("beyonce", 9, "easy");
  S.noteOldGuestRuns();
  S.recordGuestSongs("beyonce", [page("ghost", "Haunted")]);
  S.recordGameTally([{ correct: true, title: "Mine", album: "Speak Now", word: "careful" }]);
  const undo = S.undoable(S.resetTally);
  assert.deepEqual([found("beyonce"), S.loadSongTally().songs], [[], {}]);
  S.noteOldGuestRuns();
  assert.equal(S.guestSongsFound("beyonce").old, false, "songs voided on purpose were not lost to time");
  assert.equal(S.guestRecord("beyonce").best, 9, "the board is another line's");
  undo();
  assert.deepEqual([found("beyonce"), S.loadSongTally().songs], [["Haunted"], { Mine: 1 }]);
});
test("the Songbook line counts the guests' songs beside hers and says they go", () => {
  const ledger = (songs, theirs, words = {}) => {
    const env = { taylorCorpus: { allSongs: [{ title: "Mine" }, { title: "Style" }] }, loadSongTally: () => ({ songs, words, misses: {} }), nemesisWord: () => null,
      plural: (n, w) => `${n} ${w}`, GUESTS: [{ id: "a" }, { id: "b" }], guestSongsFound: (id) => ({ songs: id === "a" ? theirs : {} }) };
    return lift(APP, "dangerItems", env).dangerItems().find((it) => it.key === "tally");
  };
  const both = ledger({ Mine: 1 }, { Mine: 1, Halo: 2 }, { gold: 1 });
  assert.equal(both.cost, "1 of 2 songs, 2 guest song");
  assert.equal(both.asks, "The one song you have found goes, with the words you have met. So do the 2 guest songs you have found. Your scores stay.");
  const guestsOnly = ledger({}, { Halo: 1 });
  assert.ok(guestsOnly.n, "a book holding only guests can still be emptied");
  assert.equal(guestsOnly.asks, "The one guest song you have found goes. Your scores stay.");
  assert.equal(ledger({ Mine: 1 }, {}, { gold: 1 }).cost, "1 of 2 songs");
});

test("a guest's page counts loose songs toward the whole, and never as records", () => {
  const all = GUEST_SONGS["olivia-rodrigo"], words = {}, body = { innerHTML: "", querySelectorAll: () => [] };
  const env = { GUEST_LOOSE: new Set(["Christmas Songs", "Soundtracks", "Collaborations", "Singles"]), guestSongList: GUEST_SONGS, escapeHtml, censor: String,
    guestSongsFound: () => ({ songs: words, old: true }), sbHideFound: () => false, $: (id) => (id === "songbookBody" ? body : null),
    guestHeldMarkup: () => "", songbookTabs: () => "", STAR_SVG: "", SB_LOUPE: "" };
  lift(APP, ["guestBook", "renderSongbookGuest", "guestSegs", "sbCountHTML", "sbBox"], env);
  Object.assign(env, { guestOldNote: () => "OLD NOTE", guestPens: () => "" });
  const g = GUESTS.find((x) => x.id === "olivia-rodrigo"), draw = () => { env.renderSongbookGuest(env.guestBook(g)); return body.innerHTML; };
  for (const [album, , titles] of all) if (!env.GUEST_LOOSE.has(album)) titles.forEach((t) => { words[t] = 1; });
  let html = draw();
  assert.match(html, /3 of 3 records complete/);
  assert.match(html, /<b>42<\/b> \/ 54 songs/);
  assert.match(html, /12 still hiding/);
  assert.match(html, /OLD NOTE/);
  assert.match(html, />Can.{1,6}t Catch Me Now</, "a song not found yet is still named, as hers are");
  words["Not Hers Any More"] = 3;
  all.forEach((a) => a[2].forEach((t) => { words[t] = 1; }));
  html = draw();
  assert.match(html, /<b>54<\/b> \/ 54 songs/);
  assert.match(html, /every song found/);
  assert.doesNotMatch(html, /OLD NOTE|still hiding/);
});

test("each guest in the list has their pass beside their name, with the drawing off their stamp", () => {
  const { guestChipHTML } = lift(APP, "guestChipHTML", {}), drawn = GUESTS.map((g) => guestChipHTML(g));
  GUESTS.forEach((g, i) => {
    assert.ok(g.mark && drawn[i].includes(g.mark), `${g.id} has no drawing`);
    assert.match(drawn[i], /aria-hidden="true"/, "the name is read out, not the picture");
    assert.ok(drawn[i].includes(g.ink.deep) && drawn[i].includes(g.ink.accent), g.id);
  });
});
