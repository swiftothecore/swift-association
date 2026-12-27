// The Charms page: which goal is pinned, which door its button opens, what a charm says it wants, and
// the order and counts the page shows. App functions are lifted out and run on a small notebook.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { ACHIEVEMENTS, ACH_BY_ID, ACH_GROUP_OF, ACH_GROUPS, ACH_THEME_ORDER, ACH_FAMILIES, BONUS_GAMES, CORRECT_THE_SLIP, MODES, MODE_ORDER, RANDOM_CATEGORIES } from "../js/config.js";

const APP = "../../js/app.js";
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");

/* ---------- The pinned goal ---------- */
const draw = (except, { earned = {}, open = () => true, sure = 0 } = {}) => lift(APP, "pickGoal", {
  FIRST_GOAL: "first-game-finished", earnedAchievements: earned, Object, Math: { ...Math, floor: Math.floor, random: () => sure },
  goalPool: () => ACHIEVEMENTS.filter((a) => a.sitting && !a.secret && !earned[a.id]), goalOpen: open,
}).pickGoal(except);

test("an empty notebook is pointed at its first page, and can still ask for something else", () => {
  assert.equal(draw(), "first-game-finished");
  for (const sure of [0, 0.3, 0.6, 0.99]) assert.notEqual(draw("first-game-finished", { sure }), "first-game-finished", "the swap button did nothing");
  assert.notEqual(draw(undefined, { earned: { "first-game-finished": "2026-01-01" } }), "first-game-finished");
});

test("a charm that isn't a finished game leaves the first page as the first goal", () => {
  // Opening Settings earns one, and it used to be enough to deal a new player a goal from anywhere.
  for (const sure of [0, 0.5, 0.99]) assert.equal(draw(undefined, { earned: { "open-settings-menu": "2026-01-01" }, sure }), "first-game-finished");
});

test("a goal with no open door is only pinned when nothing else is left", () => {
  const shut = (a) => !a.earn || a.earn.cat !== "dark";
  for (let i = 0; i < 100; i++) assert.notEqual(ACH_BY_ID[draw("streak-5", { open: shut, sure: i / 100 })].earn?.cat, "dark");
  assert.ok(draw("streak-5", { open: () => false }), "with every door shut there is still a goal, not an empty card");
});

const door = (id, mode = "medium", entries) => lift(APP, ["goalDoor", "goalDestLabel", "goalEntries", "goalDoors"], {
  MODES, poolOf: (m) => m.pool, MODE_ORDER, BONUS_GAMES, RANDOM_CATEGORIES, CUSTOM_GOAL_LEVERS: {}, Math, loadMode: () => MODES[mode], bonusTimed: (g) => !!(g && g.timed),
  loadRecords: () => [], TOTAL_ROUNDS: 13,
  buildRandomPool: () => entries || [...MODE_ORDER.map((m) => ({ cat: "difficulty", mode: m })), ...["album", "challenge", "infinite"].map((cat) => ({ cat })),
    ...BONUS_GAMES.filter((g) => g.ready).map((g) => ({ cat: "bonus", bonus: g.id }))],
}).goalDoor(ACH_BY_ID[id]);

test("the goal's button names the run it opens, and it is the player's own difficulty where that will do", () => {
  assert.equal(door("streak-5", "hard").label, "play Hard");
  assert.equal(door("streak-5", "hard").entry.mode, "hard");
  // On a clock charm a Relaxed player goes to the nearest mode that has one.
  assert.equal(door("answer-under-2s", "relaxed").label, "play Easy");
  assert.equal(door("streak-3-rare-words-no-ultra", "ultra").entry.mode, "hard");
  assert.equal(door("perfect-13-ultra", "easy").label, "play Ultra");
  assert.equal(door("first-game-finished", "ultra").label, "play Relaxed");
  assert.equal(door("sweep-word-cloud").label, "play Word Cloud");
  assert.equal(door("perfect-daily", "medium", []), null);
});

test("a charm whose game is behind something on the bonus shelf opens the shelf there", () => {
  const shelved = ACHIEVEMENTS.filter((a) => a.shelf);
  assert.equal(shelved.length, 3);
  for (const a of shelved) {
    assert.ok(a.sitting && !a.earn, `${a.id} would lean the dice at runs that cannot win it`);
    assert.deepEqual(door(a.id), { label: "open the bonus shelf", shelf: a.shelf });
  }
  const opened = (place, picked) => {
    const env = { CORRECT_THE_SLIP, BONUS_GAMES, bonusPick: picked, slipCorrectSide: false, bonusHasEndless: (g) => !!g.endless,
      bonusPickedSide: () => BONUS_GAMES.find((g) => g.id === picked), openBonus: (from) => { env.from = from; } };
    lift(APP, "openShelfAt", env).openShelfAt(place);
    return env;
  };
  const slip = opened("correct-the-slip", "nashville");
  assert.deepEqual([slip.bonusPick, slip.slipCorrectSide, slip.from], ["spot-the-slip", true, "achievements"]);
  assert.equal(opened("endless", "nashville").bonusPick, "nashville", "a game with an Endless sticker stays open");
  assert.ok(BONUS_GAMES.find((g) => g.id === opened("endless", "track-by-track").bonusPick).endless);
});

/* ---------- What a charm says it wants ---------- */
test("a charm that only Classic or the Daily can award says so", () => {
  const lines = app.split("\n");
  const start = lines.findIndex((l, i) => l === "  if (!isInfinite) {" && lines.slice(i, i + 3).join("").includes('unlock("perfect-13")'));
  const end = lines.findIndex((l, i) => i > start && l === "  }");
  assert.ok(start > 0 && end > start);
  const at = {};
  lines.forEach((l, i) => { for (const m of l.matchAll(/unlock\("([a-z0-9-]+)"/g)) (at[m[1]] ||= []).push(i); });
  const only = ACHIEVEMENTS.filter((a) => at[a.id] && at[a.id].every((i) => i > start && i < end));
  assert.ok(only.length >= 34);
  for (const a of only) assert.match(a.desc, /Classic/, `${a.id} pays out in Classic or the Daily and does not say so`);
});

test("charms are called charms, and a page is called a page", () => {
  for (const a of ACHIEVEMENTS) {
    assert.doesNotMatch(a.desc, /achievement/i, a.id);
    assert.doesNotMatch(a.desc, /\brounds?\b/i, a.id);
    assert.doesNotMatch(a.desc, /^Win (a|an|with|without)\b/, `${a.id}: a win is two different scores, so the line says the score`);
    assert.doesNotMatch(a.desc + a.name, /"|×/, a.id);
  }
});

/* ---------- The page ---------- */
test("a theme's own order names every charm it shows, once, and climbs its ladders", () => {
  for (const [theme, ids] of Object.entries(ACH_THEME_ORDER)) {
    const shown = ACHIEVEMENTS.filter((a) => (ACH_GROUP_OF[a.id] || "core") === theme && !a.secret).map((a) => a.id);
    assert.deepEqual([...ids].sort(), shown.sort(), theme);
  }
  const at = (theme, id) => ACH_THEME_ORDER[theme].indexOf(id);
  assert.ok(at("longhaul", "play-15-games") + 1 === at("longhaul", "play-89-games"));
  assert.ok(at("core", "earn-40-achievements") + 1 === at("core", "earn-80-achievements"));
});

test("the drawer holds a seal for every secret and gives away nothing about them", () => {
  const sealed = (id) => ACHIEVEMENTS.filter((a) => (ACH_GROUP_OF[a.id] || "core") === id && a.secret).length;
  const html = lift(APP, "achDrawerHTML", { ACH_GROUPS, ACH_GROUP_COLORS: {}, achFamilies: () => ACH_FAMILIES, achSealedInTheme: sealed,
    drawerSeal: () => "<seal>", achThemeMarkHTML: () => "", escapeHtml: String, Array }).achDrawerHTML();
  assert.equal(html.split("<seal>").length - 1, ACHIEVEMENTS.filter((a) => a.secret).length);
  for (const a of ACHIEVEMENTS.filter((x) => x.secret)) assert.ok(!html.includes(a.name) && !html.includes(a.desc));
  assert.match(html, /18<span class="sr-only"> secret charms/);
});

test("a finished theme is ticked and any other says how many of its charms are yours", () => {
  const { achCountHTML } = lift(APP, "achCountHTML", { sbBox: () => "tick" });
  assert.equal(achCountHTML(7, 13), "<b>7</b> of 13");
  assert.match(achCountHTML(13, 13), /tick.*all 13/);
  assert.equal(achCountHTML(0, 0), "<b>0</b> of 0");
});

test("the newest-charm card is measured on a few charms, the longest names and lines among them", () => {
  const { longestCharms } = lift(APP, "longestCharms", { Set });
  const some = longestCharms(ACHIEVEMENTS), ids = new Set(some.map((a) => a.id));
  assert.ok(some.length <= 36);
  const top = (size) => [...ACHIEVEMENTS].sort((a, b) => size(b) - size(a))[0].id;
  assert.ok(ids.has(top((a) => a.name.length)) && ids.has(top((a) => a.desc.length)));
});

test("one page short of a clean sweep counts on every game the back cover can stamp", () => {
  const line = app.split("\n").find((l) => l.includes('unlock("finish-bonus-run-one-page-short-of-sweep")'));
  assert.match(line, /if \(!perfect && cleared === BONUS_ROUNDS - 1\) unlock/);
});

test("the only-what's-left switch follows the page when the browser keeps nothing", () => {
  const refuse = () => { throw new Error("no storage"); };
  const fresh = (localStorage) => lift(APP, ["achOnlyLeft", "setAchOnlyLeft"], { ACH_LEFT_KEY: "k", achLeft: null, localStorage });
  const shut = fresh({ getItem: refuse, setItem: refuse });
  assert.equal(shut.achOnlyLeft(), false);
  shut.setAchOnlyLeft(true);
  assert.equal(shut.achOnlyLeft(), true);
  assert.equal(fresh({ getItem: () => "1", setItem() {} }).achOnlyLeft(), true, "it starts from what was saved");
  // The press turns over what is drawn, so one flipped in another tab never takes two presses.
  assert.match(app, /setAchOnlyLeft\(e\.currentTarget\.getAttribute\("aria-pressed"\) !== "true"\)/);
});
