// Bugs found in the first stretch of app.js (routes, Stats, charms, the goal card, the Songbook),
// each run against the code lifted out of the source.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { lift } from "./helpers/lift.mjs";
import { ACH_BY_ID, BONUS_GAMES, MODES, MODE_ORDER } from "../js/config.js";

const APP = "../../js/app.js";
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const screensOn = (on) => new Proxy({}, { get: (_, k) => ({ classList: { contains: (c) => c === "active" && k === on } }) });

/* ---------- A sealed Daily's held charms ---------- */

// The seal coming off in Settings, over whatever page `on` names. `held` was earned by an earlier
// Daily; the run on the page earned "own-charm".
function releaseCtx(on, over = {}) {
  const saved = { "2026-12-18": { score: 13, revealed: true, held: ["held-charm"] } };
  const env = {
    saved, earnedAchievements: {}, newlyUnlocked: ["own-charm"], newlyFound: [], dailySealHeld: [], printed: null,
    ACH_BY_ID: { "held-charm": {}, "own-charm": {} }, CHALLENGE_ACH_IDS: new Set(), HELD_POLAROID: "polaroid:", HELD_STICKER: "sticker:", HELD_SKILL: "skill:",
    currentAchId: (id) => id, devNoLog: false, challengeRunActive: false, dailySealHolding: false, dailyRunDate: null, gameType: "classic",
    bonusGame: null, bonusEnded: false, Object, Date, Array,
    dailyResultIsSealed: () => false, activeScreenName: () => on,
    dailyPlayedDates: () => ({ "2026-12-18": 13 }), loadDailyResult: (d) => saved[d], saveDailyResult: (d, r) => { saved[d] = r; },
    ...over,
  };
  env.renderResultRecap = () => { env.printed = [...env.newlyUnlocked]; };
  env.renderAchievementsPage = () => { env.printed = Object.keys(env.earnedAchievements); };
  lift(APP, ["unlock", "releaseSealedDailyCharms"], env);
  return env;
}

test("taking the Daily seal off over a finished run leaves that run's own charms in its recap", () => {
  const env = releaseCtx("results");
  env.releaseSealedDailyCharms();
  assert.ok(env.earnedAchievements["held-charm"]);
  assert.deepEqual(env.printed, ["own-charm"], "the recap was redrawn off another day's charms");
});

test("taking the Daily seal off over a live challenge still earns the charms it was holding", () => {
  const env = releaseCtx("game", { challengeRunActive: true });
  env.releaseSealedDailyCharms();
  assert.equal(env.saved["2026-12-18"].held, undefined);
  assert.ok(env.earnedAchievements["held-charm"], "the charm left the saved day and was never earned");
  assert.equal(env.challengeRunActive, true, "the challenge's sandbox was left down");
});

/* ---------- The Songbook's sealed door ---------- */

test("a sealed Daily opened from the Songbook has a Stats calendar drawn to turn back to", () => {
  let press = null;
  const calls = [];
  const button = { dataset: { dailyDate: "2026-11-30" }, addEventListener: (_, fn) => { press = fn; } };
  const env = {
    settings: {}, statsView: null, statsCalendarMonth: "2026-02", statsBleedSeq: 0, calls,
    statsSealedDailyDates: () => ["2026-11-30"],
    $: () => ({ querySelector: () => button }),
    renderStats: (score, view) => { calls.push(`stats:${view}:${env.statsCalendarMonth}`); env.statsView = { viewMode: view }; },
    openArchivedDaily: (d) => calls.push("open:" + d),
  };
  lift(APP, ["renderSongbook", "openDailyOffStats"], env).renderSongbook();
  press({ currentTarget: button });
  assert.deepEqual(calls, ["stats:all:2026-11", "open:2026-11-30"]);
  assert.ok(env.statsView, "refreshStatsLayout has no view to redraw, so the page stays blank");
});

/* ---------- Browser back off a finished shelf game ---------- */

function popOn(bonusEnded, stepBackToEnding = () => false) {
  const start = app.indexOf('window.addEventListener("popstate",');
  const calls = [];
  let pop = null;
  const ctx = vm.createContext({
    screens: screensOn("bonusplay"), bonusEnded, stepBackToEnding, routing: false, goingHome: false, leavingForRun: false, PANEL_ROUTES: {}, routeOpeners: {},
    history: { state: null }, BOARD_PAGES: {}, activeScreenName: () => "bonusplay", setTimeout() {},
    window: { addEventListener: (_, fn) => { pop = fn; } }, currentRouteSlug: () => null,
    clearRoute: () => calls.push("clearRoute"), leaveBonusGame: (to, o) => calls.push(`leave:${to}:${o.flip}`),
    backToScreen: (to) => calls.push("back:" + to), scrollBackToAuto() {}, liveRunScreen: () => (bonusEnded ? null : {}), backInRun: () => calls.push("asks"), frontPageAtTop() {},
    closeFullSong() {}, closeCustomModal() {}, closeKeepsakes() {}, closeSettings() {}, settings: {},
  });
  vm.runInContext(app.slice(start, app.indexOf("// Boot: open the panel", start)), ctx);
  pop();
  return calls;
}

test("browser back leaves a finished shelf game for the front page, and never a live one", () => {
  assert.deepEqual(popOn(true), ["leave:start:false", "back:start"]);
  assert.deepEqual(popOn(false), ["asks"]);
  assert.deepEqual(popOn(true, () => true), [], "a drawer over the back cover takes the press, and the cover stays");
});

/* ---------- The pinned goal's door ---------- */

const pool = [
  ...MODE_ORDER.map((mode) => ({ cat: "difficulty", mode })),
  ...BONUS_GAMES.filter((g) => g.ready).map((g) => ({ cat: "bonus", bonus: g.id })),
  { cat: "ruthless", lens: "chorus" }, { cat: "ruthless", lens: "bridge" },
];
const doors = (id) => lift(APP, ["goalEntries", "goalDoors"], {
  MODES, poolOf: (m) => m.pool, BONUS_GAMES, buildRandomPool: () => pool, bonusTimed: (g) => !!(g && g.timed),
  ruthlessRecord: (lens) => ({ plays: lens === "chorus" ? 2 : 0 }),
}).goalEntries(ACH_BY_ID[id].earn);

test("a pinned goal only deals runs its charm can be won on", () => {
  const rare = doors("streak-3-rare-words-no-ultra").map((e) => e.mode);
  assert.ok(!rare.includes("ultra"), "a charm that says no Ultra opened an Ultra game");
  assert.ok(!rare.includes("easy"), "Easy never deals a rare word");
  assert.ok(rare.includes("medium") && rare.includes("hard"));
  for (const id of ["clean-sweep-bonus-game", "keep-bonus-back-cover"]) {
    const games = doors(id).map((e) => e.bonus);
    assert.ok(!games.includes("track-by-track"), `${id} has no page or back cover to win there`);
    assert.ok(games.includes("spot-the-slip"));
  }
  assert.deepEqual(doors("give-up-a-page-and-still-beat-last-ruthless-run").map((e) => e.lens), ["chorus"],
    "a lens with no last run has nothing to beat");
  assert.ok(doors("finish-first-bonus-run").some((e) => e.bonus === "track-by-track"), "an ordinary bonus goal keeps every door");
});

test("the goal for the longest record deals the longest record", async () => {
  const dealt = [];
  const env = {
    Math, currentGoal: () => ACH_BY_ID["write-out-the-longest-album"], RANDOM_CATEGORIES: [], BONUS_GAMES, goalEntries: () => [{ cat: "bonus", bonus: "track-by-track" }],
    trackIndexNow: () => ({}), trackAlbums: () => ["Red", "Midnights", "Lover"],
    buildAlbumSheet: (a) => ({ total: { Red: 30, Midnights: 22, Lover: 18 }[a] }),
    resolveRandomDifficulty: (e) => { e.album ||= "Lover"; }, dispatchRandom: (e) => { dealt.push(e.album); },
  };
  lift(APP, ["playGoal", "goalDoor", "goalEarn", "goalDestLabel", ...(app.includes("\nfunction longestTrackAlbum(") ? ["longestTrackAlbum"] : [])], env);
  await env.playGoal();
  assert.deepEqual(dealt, ["Red"]);
});

const plate = (id) => lift(APP, ["goalCardHTML", "goalPlateHTML", "goalDoor", "goalEarn", "charmDesc"], {
  currentGoal: () => ACH_BY_ID[id], earnedAchievements: {}, goalEntries: () => [], goalPool: () => [], ACH_GROUPS: [], ACHIEVEMENTS: Object.values(ACH_BY_ID), escapeHtml: String,
}).goalCardHTML();

test("a Daily goal says today's is done once it is, not that the Daily never opened", () => {
  assert.match(plate("perfect-daily"), /today's Daily is done/);
  assert.doesNotMatch(plate("perfect-daily"), /not open to you yet/);
  assert.match(plate("beat-first-dark-side"), /not open to you yet/);
});

/* ---------- Keyboard focus through a redraw ---------- */

// A body whose buttons are thrown away and rebuilt by each redraw, as innerHTML does.
function redrawnBody(ids, off = () => false) {
  const doc = { activeElement: null };
  const body = { made: {}, clientWidth: 600 };
  const build = () => {
    if (Object.values(body.made).includes(doc.activeElement)) doc.activeElement = null;
    for (const id of ids) {
      const b = { id, dataset: { statmode: id }, disabled: off(id), on: {} };
      b.addEventListener = (type, fn) => { b.on[type] = fn; };
      b.focus = () => { doc.activeElement = b; };
      b.press = () => { b.focus(); b.on.click({ currentTarget: b }); };
      body.made[id] = b;
    }
  };
  Object.defineProperty(body, "innerHTML", { set: build });
  body.querySelector = (q) => Object.values(body.made).find((b) => q === `[data-statmode="${b.id}"]` || q === b.id) || null;
  body.querySelectorAll = (q) => (q === "[data-statmode]" ? Object.values(body.made).filter((b) => !/^[.#[]/.test(b.id)) : []);
  return { doc, body };
}
const withHelper = (...names) => [...names, ...(app.includes("\nfunction redrawKeepingFocus(") ? ["redrawKeepingFocus"] : [])];

test("paging the Stats calendar or its tabs from the keyboard keeps focus on the control pressed", () => {
  let month = "2026-12";
  const { doc, body } = redrawnBody(["all", "infinite", ".stp-dp-nav-prev", ".stp-dp-nav-next"],
    (id) => id === ".stp-dp-nav-prev" && month === "2026-10");
  const env = {
    document: doc, $: () => body, statsCalendarMonth: null, lastStatsDifficulty: null, MODES, MODE_ORDER, MODALITY_MODES: [],
    todayKey: () => "2026-12-19", shiftMonthKey: (m, d) => (month = `2026-${+m.slice(5) + d}`),
  };
  lift(APP, withHelper("renderStats"), env);
  env.renderStats(null, "all");
  body.made[".stp-dp-nav-prev"].press();
  assert.equal(doc.activeElement, body.made[".stp-dp-nav-prev"], "focus fell off the page with the old arrow");
  body.made[".stp-dp-nav-prev"].press();   // October: the first month, so this arrow is now off
  assert.equal(doc.activeElement, body.made[".stp-dp-nav-next"]);
  body.made.infinite.press();
  assert.equal(doc.activeElement, body.made.infinite);
});

test("the Songbook's 'still hiding' switch keeps focus when it redraws the book", () => {
  const { doc, body } = redrawnBody(["#songbookHide"]);
  const glance = { on: null };
  const env = {
    document: doc, settings: {}, localStorage: { setItem() {} }, Object, Math,
    statsSealedDailyDates: () => [], releasedSongs: () => [{ title: "Red", album: "Red" }], allSongs: [],
    loadSongTally: () => ({ songs: {} }), sbHideFound: () => false, albumColor: () => "", albumRainbowSegs: () => "", sbBox: () => "",
    escapeHtml: String, censor: String, fillSongbookGlance: () => { glance.on = true; },
    $: (id) => (id === "songbookBody" ? body : body.made["#" + id]),
  };
  lift(APP, withHelper("renderSongbook"), env);
  env.renderSongbook();
  body.made["#songbookHide"].press();
  assert.equal(doc.activeElement, body.made["#songbookHide"]);
});
