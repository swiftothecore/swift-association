// The stickers' triggers: the pure half (js/stickerfeats.js), the ones that keep a little state in js/app.js, and the era's sticker,
// which is one sticker drawn twelve ways.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STUDIO_ALBUMS, STICKER_TOTAL, ERA_STICKER, TOTAL_ROUNDS } from "../js/config.js";
import { RHYMES, titlesRhyme, tinyTitle, sittingStickers, singsOfCat, isHiss, closesTheRing, CHESS_SET, MAGIC_PAIR, VAULT_ALBUMS, CATS_WANTED } from "../js/stickerfeats.js";
import { ERA_ART } from "../js/erastickers.js";
import { STICKERS, STICKER_BY_ID, stickerArt } from "../js/stickers.js";
import { loadStickers, loadStickersKept, saveStickers, saveSettings, recordGuestRun, guestRecord } from "../js/storage.js";
import { coverStickerSlots } from "../js/stickerselection.js";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js", SONGS = [];
for (const { album, songs } of JSON.parse(readFileSync(new URL("../data/songs.json", import.meta.url), "utf8")))
  for (const s of songs) SONGS.push({ ...s, album, lyrics: s.lyrics || (s.sections || []).flatMap((x) => x.lines || []).join("\n") });
const song = (title) => SONGS.find((s) => s.title === title);
const values = new Map();
globalThis.localStorage = { get length() { return values.size; }, key: (i) => [...values.keys()][i], getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, String(v)), removeItem: (k) => values.delete(k), clear: () => values.clear() };

test("every title that rhymes is a real one, on one list only, and only its own list rhymes with it", () => {
  const all = RHYMES.flat();
  assert.equal(new Set(all).size, all.length);
  for (const t of all) assert.ok(song(t), `${t} is not a song in the book`);
  assert.ok(titlesRhyme("Mean", "Clean"));
  assert.ok(titlesRhyme("Clean", "Mean"));
  assert.ok(!titlesRhyme("Mean", "Mean"), "a song does not rhyme with itself");
  assert.ok(!titlesRhyme("Mean", "Daylight"));
  assert.ok(!titlesRhyme("Style", "Style (Something)"), "nor two that are on no list");
});

test("a tiny title is counted in letters and numbers, without the note after it", () => {
  for (const t of ["Red", "Mine", "Run", "22", "ME!", "ivy"]) assert.ok(tinyTitle(t), t);
  for (const t of ["Style", "Karma (Remix)", "...", ""]) assert.ok(!tinyTitle(t), t);
});

test("each set named in one sitting gives its own sticker, and one short of it gives nothing", () => {
  const named = (titles) => sittingStickers(new Map(titles.map((t) => { const s = song(t); assert.ok(s, t); return [t, { album: s.album, vault: !!s.vault, cat: singsOfCat(s) }]; })));
  assert.deepEqual(named(CHESS_SET), ["chess-queen"]);
  assert.deepEqual(named(CHESS_SET.slice(1)), []);
  assert.deepEqual(named(MAGIC_PAIR), ["pegacorn"]);
  const vaults = VAULT_ALBUMS.map((a) => SONGS.find((s) => s.vault && s.album === a && !singsOfCat(s)).title);
  assert.deepEqual(named(vaults), ["vault-door"]);
  assert.deepEqual(named(vaults.slice(0, 3)), []);
  const cats = SONGS.filter((s) => singsOfCat(s) && !/\(/.test(s.title)).map((s) => s.title);
  assert.ok(cats.length > CATS_WANTED * 2, "there have to be plenty of them for three to turn up in a sitting");
  assert.deepEqual(named(cats.slice(0, 3)), ["cat-in-a-tiara"]);
  assert.deepEqual(named(["Karma", "Karma (Remix)", cats.find((t) => t !== "Karma")]), [], "a remix is the same cat");
});

test("a hiss is a hiss, and an answer is not", () => {
  for (const t of ["sss", "SSSSS", "hiss", "Hisssss!", "tsss", "s s s s"]) assert.ok(isHiss(t), t);
  for (const t of ["ss", "this", "his", "Mississippi", "", "miss"]) assert.ok(!isHiss(t), t);
  for (const s of SONGS) assert.ok(!isHiss(s.title), s.title);
});

test("the ring wants both ends of this game, right, on one song", () => {
  assert.ok(closesTheRing(["Karma", "Mine", "Karma (Remix)"], [true, false, true]));
  assert.ok(!closesTheRing(["Karma", "Mine", "Mean"], [true, true, true]));
  assert.ok(!closesTheRing(["Karma", "Karma"], [true, false]));
  assert.ok(!closesTheRing(["Karma"], [true]), "a game of one page");
  assert.ok(!closesTheRing([null, null], [true, true]));
});

/* ---------- The ones that keep a little state ---------- */

test("the coupe wants the question up long enough to read, not taken, and a different song", () => {
  let now = 0;
  const page = () => { const env = { performance: { now: () => now }, nearAsked: null, nearTurnedDown: new Set(), NEAR_READ_MS: 900 }; return { env, ...lift(APP, ["noteNearAsk", "clearNearAsk"], env) }; };
  const read = page(); read.noteNearAsk(["Cruel Summer"]); now += 500; read.noteNearAsk(["Cruel Summer"]); now += 500; read.noteNearAsk(null);
  assert.deepEqual([...read.env.nearTurnedDown], ["Cruel Summer"], "the same question redrawn is one question");
  const passing = page(); passing.noteNearAsk(["Cruel Summer"]); now += 200; passing.noteNearAsk(null);
  assert.equal(passing.env.nearTurnedDown.size, 0);
  read.clearNearAsk(); assert.equal(read.env.nearTurnedDown.size, 0);
});

test("time with the page out of sight is not time spent sitting with it", () => {
  let now = 1000; const got = [], doc = { hidden: false };
  const env = { document: doc, performance: { now: () => now }, roundStart: 1000, pausedStopwatchAt: null, pageAwayMs: 0, pageAwayAt: 0, devNoLog: false, STICKER_LINGER_SECONDS: 90, earnSticker: (id) => got.push(id) };
  const { notePageAway, checkLingerSticker } = lift(APP, ["notePageAway", "checkLingerSticker"], env);
  now += 40e3; doc.hidden = true; notePageAway(); now += 60e3; doc.hidden = false; notePageAway(); now += 5e3;
  checkLingerSticker((now - 1000) / 1000); assert.deepEqual(got, [], "45 seconds of it was here");
  now += 50e3; checkLingerSticker((now - 1000) / 1000); assert.deepEqual(got, ["lavender-sprig"]);
});

test("the matchbook is a fortnight ago to the day, across a month and a year", () => {
  for (const [today, then, want] of [["2026-12-28", "2026-12-14", 1], ["2027-01-05", "2026-12-22", 1], ["2027-03-10", "2027-02-24", 1], ["2026-12-28", "2026-12-13", 0], ["2026-12-28", "2026-12-15", 0]]) {
    const got = []; lift(APP, "checkFortnight", { FORTNIGHT: 14, todayKey: () => today, earnSticker: (id) => got.push(id) }).checkFortnight(then);
    assert.equal(got.length, want, `${then} opened on ${today}`);
  }
});

test("walking out of the Daily is kept with the day, and nothing else counts as walking out", () => {
  const out = (over = {}) => {
    let saved = { startDate: "2026-12-28", round: 4 };
    const env = { gameType: "daily", dailySurrendered: false, devNoLog: false, roundResults: [true, false], runOver: () => false, dailyWalkedOut: false, dailyRunDate: "2026-12-28", TAB_ID: "a",
      loadDailyProgress: () => saved, claimDailyRun: () => true, saveDailyProgress: (_, d) => { saved = d; }, ...over };
    lift(APP, "noteDailyWalkedOut", env).noteDailyWalkedOut(); return saved.walkedOut === true;
  };
  assert.ok(out());
  assert.ok(!out({ roundResults: [] }), "nothing answered yet");
  assert.ok(!out({ runOver: () => true }), "it was over");
  assert.ok(!out({ gameType: "classic" }));
  assert.ok(!out({ claimDailyRun: () => false }), "another tab has it");
});

test("a guest's record remembers how the last game went, for the Band-aid", () => {
  values.clear();
  const need = Math.ceil(TOTAL_ROUNDS / 2);
  assert.equal(guestRecord("harry-styles").won, undefined, "a record from before it asked says nothing");
  assert.equal(recordGuestRun("harry-styles", need - 1, "medium", true).won, false);
  assert.equal(recordGuestRun("harry-styles", need, "medium", true).won, true);
});

/* ---------- The era's sticker ---------- */

test("there is one era sticker, and a drawing and a name of its own for every studio album", () => {
  assert.equal(STICKERS.length, STICKER_TOTAL);
  assert.equal(new Set(STICKERS.map((s) => s.id)).size, STICKERS.length);
  assert.deepEqual(Object.keys(ERA_ART).sort(), [...STUDIO_ALBUMS].sort());
  assert.equal(new Set(Object.values(ERA_ART).map((e) => e.name)).size, STUDIO_ALBUMS.length);
  assert.equal(new Set(Object.values(ERA_ART).map((e) => e.art)).size, STUDIO_ALBUMS.length);
  const names = STICKERS.filter((s) => s.id !== ERA_STICKER).map((s) => s.name);
  for (const { name } of Object.values(ERA_ART)) assert.ok(!names.includes(name), `${name} is another sticker's name`);
  const st = STICKER_BY_ID[ERA_STICKER];
  for (const album of STUDIO_ALBUMS) {
    saveSettings({ favouriteAlbum: album });
    assert.deepEqual([st.sub, st.name, st.art], [album, ERA_ART[album].name, ERA_ART[album].art]);
    assert.ok(!stickerArt(st, true).includes(ERA_ART[album].art.slice(60, 200)), "the locked shape is no one album's");
  }
});

test("with no era picked the sticker is put away, and nothing on the cover moves", () => {
  const earned = Object.fromEntries(STICKERS.slice(0, 4).map((s, i) => [s.id, `2026-11-0${i + 1}T12:00:00.000Z`]));
  earned[ERA_STICKER] = "2026-11-02T18:00:00.000Z";
  saveSettings({ favouriteAlbum: "Red" }); saveStickers(earned);
  const before = coverStickerSlots(loadStickersKept(), null);
  assert.ok(loadStickers()[ERA_STICKER]);
  saveSettings({ favouriteAlbum: "" });
  assert.ok(!loadStickers()[ERA_STICKER]);
  assert.deepEqual(coverStickerSlots(loadStickersKept(), null), before);
  // Something else is earned meanwhile, saved off the list that leaves it out.
  saveStickers({ ...loadStickers(), snake: "2026-12-30T12:00:00.000Z" });
  assert.equal(loadStickersKept()[ERA_STICKER], earned[ERA_STICKER], "the day it was found is kept");
  saveSettings({ favouriteAlbum: "Lover" });
  assert.equal(loadStickers()[ERA_STICKER], earned[ERA_STICKER]);
  saveStickers({}); assert.deepEqual(loadStickersKept(), {}, "a cleared drawer is a clear one");
});

test("a change of era is not a new sticker", () => {
  const at = (has, was, now) => { const log = []; const env = { settings: { favouriteAlbum: now }, ERA_STICKER, earnSticker: () => { log.push("asked"); return !has; }, updateKeepsakesNav() {}, refreshStickers: () => log.push("redrawn") };
    lift(APP, "wearEraSticker", env).wearEraSticker(was); return log; };
  assert.deepEqual(at(false, "", "Red"), ["asked"], "the first one is given out, toast and all");
  assert.deepEqual(at(true, "Red", "Lover"), ["asked", "redrawn"]);
  assert.deepEqual(at(true, "Lover", "Lover"), ["asked"], "nothing to redraw");
  assert.deepEqual(at(true, "Lover", ""), ["redrawn"]);
});
