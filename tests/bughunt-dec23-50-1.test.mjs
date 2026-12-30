import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const source = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");

test("How to play opened from the corner turns back to the page it was opened on", () => {
  const press = (screen, back = {}) => {
    const env = { activeScreenName: () => screen, howToBackTarget: "start", glossaryBackTarget: "start", ...back };
    lift(APP, ["openHowTo", "backWithoutLoop", ...(source.includes("\nfunction openHowToFromCorner(") ? ["openHowToFromCorner"] : [])], env);
    const wired = source.match(/\$\("howToPlayLink"\)\.addEventListener\("click", (.+)\);/)[1];
    new Function("env", `with (env) { (${wired})(); }`)(env);
    return env.howToBackTarget;
  };
  assert.equal(press("results"), "results", "a finished run's results are one press away and cannot be reopened");
  assert.equal(press("records"), "records");
  assert.equal(press("start"), "start");
  assert.equal(press("howto", { howToBackTarget: "results" }), "results", "pressed again, it keeps its way back");
  assert.equal(press("glossary", { howToBackTarget: "results", glossaryBackTarget: "howto" }), "results", "and never backs onto a page that backs onto it");
});

test("a jump down the charms, the songbook or the glossary takes the keyboard with it", () => {
  const spot = () => ({ focused: 0, focus() { this.focused++; }, classList: { add() {}, remove() {}, contains: () => false }, scrollIntoView() {}, dataset: {} });
  const button = (dataset) => ({ dataset, on: {}, addEventListener(t, fn) { this.on[t] = fn; }, querySelector: () => null, closest: () => null });
  const has = (n) => source.includes(`\nfunction ${n}(`);
  // The charms page, its jumps wired the way it wires them.
  const theme = button({ achTheme: "core" }), stub = button({ achSealed: "core" }), seg = button({ sbJump: "Red" });
  const core = spot(), drawer = spot(), band = spot();
  const album = { ...spot(), dataset: { album: "Red" }, querySelector: () => band };
  const body = (sets) => ({ innerHTML: "", querySelector: () => null, querySelectorAll: (q) => sets[q] || [] });
  const document = {
    getElementById: (id) => ({ "achTheme-core": core, achSecretSection: drawer })[id],
    querySelectorAll: () => [album], querySelector: () => null, activeElement: null,
  };
  const env = { document, earnedAchievements: {}, ACHIEVEMENTS: [], ACH_GROUPS: [], achFamilies: () => [], loadCharmFolds: () => [], secretCharmsLeft: () => [],
    releasedSongs: () => [], allSongs: [], statsSealedDailyDates: () => [], loadSongTally: () => ({ songs: {} }), sbHideFound: () => false,
    $: (id) => id === "achievementsBody" ? body({ "[data-ach-theme]": [theme], "[data-ach-sealed]": [stub] }) : id === "songbookBody" ? body({ "[data-sb-jump]": [seg] }) : null };
  lift(APP, ["renderAchievementsPage", "renderSongbook", "songbookJump", ...(has("carryFocusTo") ? ["carryFocusTo"] : [])], env);
  env.renderAchievementsPage();
  env.renderSongbook();
  for (const [press, land] of [[theme, core], [stub, drawer], [seg, band]]) {
    press.on.click({ detail: 1 });
    assert.equal(land.focused, 0, "a pointer leaves the focus alone");
    press.on.click({ detail: 0 });
    assert.equal(land.focused, 1, "the next Tab carries on from where the jump landed");
  }
});

test("a four-figure count clears the picture on its stamp at every phone width", () => {
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  const on = (query, w) => query.split(",").some((part) => [...part.matchAll(/(min|max)-width: (\d+)px/g)].every(([, end, px]) => (end === "min" ? w >= px : w <= px)));
  const small = css.match(/@media ([^{]+)\{ \.stp-ps-val \{ font-size: calc\((\d+)px/);
  // the small phones' block shrinks the picture with the count
  const [, tiny, tinySize, tinyPic] = css.match(/@media ([^{]+)\{\s*\.stp-ps \{ gap[^}]*\}\s*\.stp-ps-val \{ font-size: calc\((\d+)px[^}]*\}\s*\.stp-ps-pic \{ width: (\d+)px/);
  const stacked = css.match(/@media ([^{]+)\{\s*\.stp-ps \{ grid-template-columns: minmax\(0, 1fr\)/)[1];
  const full = +css.match(/\.stp-ps-val \{[^}]*font-size: calc\((\d+)px/)[1];
  const picture = +css.match(/\.stp-ps-pic \{ grid-area: pic; display: block; width: (\d+)px/)[1];
  for (let w = 340; w <= 440; w++) {
    if (on(stacked, w)) continue;
    const size = on(tiny, w) ? +tinySize : on(small[1], w) ? +small[2] : full;
    // Measured in the browser at 390: 81px from the figure's left edge to the picture, half of every
    // px the page gains after that. Courier Prime is .6em a figure, tracked in .05em.
    const room = 81 + (w - 390) / 2 + (on(tiny, w) ? picture - tinyPic : 0);
    assert.ok("1,234".length * 0.55 * size + 3 <= room, `the count runs onto the picture at ${w}px`);
  }
});

test("the time per page stopwatch is shaded all the way round when every page ran out the clock", () => {
  const { statsWatchSVG } = lift(APP, "statsWatchSVG", { STATS_DIAL: 20 });
  for (const usual of [5, 12, 19.99, 20, 24]) {
    const [, from, large, to] = statsWatchSVG(usual, null).match(/class="stp-ps-wash" d="M29 29 L(\S+ \S+) A13\.5 13\.5 0 (\d) 1 (\S+ \S+) Z"/);
    const same = from.split(" ").map(Number).join() === to.split(" ").map(Number).join();
    assert.ok(!same, `an arc from a point to itself draws nothing (${usual}s)`);
    assert.equal(large, usual > 10 ? "1" : "0");
  }
});

test("back to your calendar lands on the calendar, on the day that was opened", () => {
  const start = source.indexOf('$("againBtn").addEventListener("click", () => {');
  const body = source.slice(start, source.indexOf("\n  });\n", start) + 6);
  let revealed = null, focused = null;
  const pass = {}, env = {
    archivedDailyDate: "2026-12-19", archivedOffBook: false, statsBackTarget: "start", $: () => ({ addEventListener: (_, fn) => fn() }),
    applyAgainBtnLabel() {}, refreshStatsLayout() {}, backToScreen: (_, done) => done(),
    revealAfterFlip: (find) => { revealed = find(); },
    document: { querySelector: (q) => (q.endsWith(".stp-dp") ? pass : { focus: () => { focused = q; } }) },
  };
  env.steppedBackOver = () => false;
  lift(APP, ["landOnStatsCalendar", "closeArchivedDaily"], env);
  new Function("env", `with (env) { ${body} }`)(env);
  assert.equal(revealed, pass, "Stats opens at its top, a screen and a half above the calendar");
  assert.match(focused ?? "", /2026-12-19/);
});

test("back from the songbook finds Stats and the charms where they were left", () => {
  for (const [from, y] of [["stats", 1475], ["achievements", 1095], ["start", 200]]) {
    const queue = [], window = { scrollY: y, scrollTo({ top }) { this.scrollY = top; } };
    // A turn lands on the new page's heading, as focusScreen has it.
    const turn = () => { env.activePageTurn = { whenDone: (fn) => queue.push(fn) }; queue.push(() => { window.scrollY = 0; }); };
    const env = { window, songbookBackTarget: "stats", flipAwayToScreen: turn, backToScreen: turn, activePageTurn: null, steppedBackOver: () => false, statsView: {} };
    const land = () => { env.activePageTurn = null; queue.splice(0).forEach((fn) => fn()); };
    lift(APP, ["openSongbook", "placeWindowAfterTurn", ...(source.includes("\nfunction closeSongbook(") ? ["closeSongbook", "backToPlace"] : [])], env);
    env.openSongbook(from);
    land();
    window.scrollY = 6500;
    const wired = source.match(/\$\("songbookBackBtn"\)\.addEventListener\("click", (.+)\);/)[1];
    new Function("env", `with (env) { (${wired})(); }`)(env);
    land();
    assert.equal(window.scrollY, from === "start" ? 0 : y, from);
  }
});

test("a charm section folded where the browser keeps nothing opens again", () => {
  const button = (dataset, id) => {
    const attrs = { "aria-expanded": "true" }, on = {};
    return { dataset, id, on, getAttribute: (k) => attrs[k], setAttribute: (k, v) => { attrs[k] = v; }, addEventListener: (t, fn) => { on[t] = fn; },
      closest: () => ({ classList: { toggle() {} }, querySelector: () => null, querySelectorAll: () => [] }), querySelector() { return this; }, classList: { toggle() {} } };
  };
  const section = button({ achFold: "core" }), family = button({ achFamFold: "craft" });
  const env = {
    earnedAchievements: {}, ACHIEVEMENTS: [], ACH_GROUPS: [], achFamilies: () => [], secretCharmsLeft: () => [], famFoldKey: (id) => `fam:${id}`,
    loadCharmFolds: () => [], setCharmFold() {},   // the write was refused
    isSectionFolded: () => false, isFamilyFolded: () => false,
    document: { activeElement: null, getElementById: () => ({ classList: { toggle() {} } }), querySelector: (q) => (q.includes("fam") ? family : section) },
    $: () => ({ innerHTML: "", querySelector: () => null, querySelectorAll: (q) => ({ "[data-ach-fold]": [section], "[data-ach-fam-fold]": [family] })[q] || [] }),
  };
  lift(APP, ["renderAchievementsPage", "setSectionFold", "setFamilyFold"], env);
  env.renderAchievementsPage();
  for (const fold of [section, family]) {
    fold.on.click({});
    assert.equal(fold.getAttribute("aria-expanded"), "false");
    fold.on.click({});
    assert.equal(fold.getAttribute("aria-expanded"), "true", "the second press opens it");
  }
});
