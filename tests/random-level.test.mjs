// The dice lean toward the difficulty a player is comfortable on.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { weighPool, drawDifficulty, levelLean } from "../js/random.js";
import { MODE_ORDER, DIFFICULTY_LADDER } from "../js/config.js";

const pool = (level, sung) => MODE_ORDER.map((m) => ({ cat: "difficulty", token: "difficulty:" + m, mode: m, lean: levelLean(m, level, sung) }));
const seenOf = (...modes) => Object.fromEntries(modes.map((m) => ["difficulty:" + m, true]));
function shares(level, seen = {}, sung = false) {
  const { weighted, total } = weighPool(pool(level, sung), seen);
  return Object.fromEntries(weighted.map((w) => [w.entry.mode, w.weight / total]));
}
// Even steps through the whole roll, so the split is exact and never flaky.
function rolled(level, sung) {
  const n = 10000, out = Object.fromEntries(MODE_ORDER.map((m) => [m, 0]));
  for (let i = 0; i < n; i++) out[drawDifficulty(MODE_ORDER, level, sung, () => (i + 0.5) / n)] += 1 / n;
  return out;
}

test("a Relaxed and Easy player is rarely dealt Hard or Ultra, and never locked out", () => {
  for (const s of [shares("easy", seenOf("relaxed", "easy")), rolled("easy")]) {
    assert.ok(s.hard + s.ultra + s.lyricist < 0.12, JSON.stringify(s));
    assert.ok(s.medium > 0.2);
    for (const m of MODE_ORDER) assert.ok(s[m] > 0, m);
  }
});

test("a rolled difficulty favours the player's level, then one up, then easier ones", () => {
  const s = rolled("medium", true);
  assert.ok(s.medium > s.hard && s.hard > s.easy && s.easy > s.relaxed && s.relaxed > s.ultra, JSON.stringify(s));
});

test("Classic favours the player's level however much of the ladder is unplayed", () => {
  for (const seen of [{}, seenOf("easy"), seenOf("relaxed", "easy"), seenOf(...MODE_ORDER)]) {
    const s = shares("easy", seen);
    assert.ok(s.easy > s.medium && s.medium > s.relaxed && s.relaxed > s.hard && s.hard > s.ultra, JSON.stringify(s));
  }
});

test("the ladder is even for a player comfortable on Ultra", () => {
  for (const s of [shares("ultra", seenOf(...MODE_ORDER), true), rolled("ultra", true)])
    for (const m of DIFFICULTY_LADDER) assert.ok(Math.abs(s[m] - s.relaxed) < 0.001, m);
});

test("the lean moves odds inside Classic and leaves its share of the draw alone", () => {
  const other = { cat: "infinite", token: "x" };
  const flat = MODE_ORDER.map((m) => ({ cat: "difficulty", token: "difficulty:" + m }));
  for (const seen of [{}, seenOf("relaxed", "easy"), seenOf(...MODE_ORDER)])
    assert.ok(Math.abs(weighPool([...pool("relaxed"), other], seen).total - weighPool([...flat, other], seen).total) < 1e-9);
});

const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
function level({ records = {}, albums = {}, guests = {} } = {}) {
  const i = app.indexOf("function bestsOn("), src = app.slice(i, app.indexOf("function lyricistPlayed()", i));
  return new Function("loadRecords", "loadGuests", "STUDIO_ALBUMS", "GUESTS", "albumFocusRecord", "guestRecord", "DIFFICULTY_LADDER", "STEP_UP_SCORE",
    `${src}; return randomLevel();`)((m) => (records[m] ? [{ score: records[m] }] : []), () => ({}), ["A"], [{ id: "g" }],
    () => ({ diffs: albums }), () => ({ diffs: guests }), DIFFICULTY_LADDER, 10);
}
test("the level is the hardest rung with a strong run on it, from any board", () => {
  assert.equal(level(), "relaxed");
  assert.equal(level({ records: { easy: 11, ultra: 2 } }), "easy");
  assert.equal(level({ records: { easy: 11, "inf-3lives-hard": 14 } }), "hard");
  assert.equal(level({ records: { easy: 9 }, albums: { medium: 10 } }), "medium");
  assert.equal(level({ guests: { ultra: 13 } }), "ultra");
  assert.equal(level({ records: { lyricist: 13 } }), "relaxed");
});
