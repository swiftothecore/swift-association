// The second look at what kept a phone busy, past the front page and the clocks (2026-12-25): opening a page,
// picking a reward, turning to an album, and getting the notebook open at all.
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const APP = "../../js/app.js";
const app = read("js/app.js"), css = read("styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
const fn = (src, name) => src.match(new RegExp(`function ${name}\\([\\s\\S]*?\\n}`))[0];

test("a page laid down without a turn is held still by one sheet, not by restyling all of it", () => {
  assert.doesNotMatch(css, /\.is-settling \*/);
  assert.match(css, /\.app\.is-settling::after \{[^}]*position: absolute; inset: 0;/);
  const on = new Set(), timers = [];
  const env = { showScreen() {}, screens: { stats: {}, start: {} }, settling: false, settlingTimer: 0, SECOND_TAP_MS: 350,
    clearTimeout() {}, setTimeout: (f) => timers.push(f), holdPageStill: (v) => { env.settling = v; v ? on.add("held") : on.delete("held"); } };
  lift(APP, ["layPageDown", "letPageSettle"], env);
  env.layPageDown("stats", env.screens.start);
  assert.ok(on.has("held"), "the second tap of a double tap lands on nothing");
  timers.at(-1)();
  assert.ok(!on.has("held"), "and the page is live after it");
});

test("the desk's tail is not handed down to every element", () => {
  assert.doesNotMatch(css, /--desk-tail/);
  assert.match(css, /body\[data-tail="long"\] \{ padding-bottom: 64px; \}/);
});

test("the ink edge leaves everything asleep alone, the tile itself included", () => {
  const ink = read("js/inkedge.js");
  const sleepers = ink.match(/const SLEEPER = "([^"]+)"/)[1].split(", ");
  for (const s of [".ach", ".cta-fx", ".sb-list"]) assert.ok(sleepers.includes(s), s);
  assert.match(ink, /TELLS && el\.closest\(SLEEPER\)/);
  // whatever sleeps must be able to say it has woken
  for (const s of sleepers) assert.match(css, new RegExp(`${s.replace(".", "\\.")} \\{[^}]*content-visibility: auto`), s);
});

test("the Songbook's albums stand at their height until they are reached", () => {
  assert.match(app, /<ul class="sb-list" style="--songs:\$\{shown\.length\}">/);
  const sizes = [...css.matchAll(/\.sb-list \{[^}]*contain-intrinsic-size: auto calc\(var\(--songs, 20\) \* (\d+)px\)/g)].map((m) => +m[1]);
  assert.deepEqual(sizes, [15, 30], "two songs to a row, and one on a phone");
  assert.doesNotMatch(css.match(/@keyframes sbArrive \{.*\}/)[0], /box-shadow|width|height/, "the arrival is a fade, which repaints nothing");
});

test("a Mastery pick asks nothing of the page it is about to replace", () => {
  const body = { attrs: { "data-ink": "red" }, getAttribute(a) { return this.attrs[a] ?? null; } };
  let reads = 0;
  const env = { document: { body, querySelector: () => ({ replaceWith() {} }), createElement: () => ({ setAttribute() {} }) },
    faviconKey: null, faviconWorn: null, faviconUrl: null, MAST_SHUFFLE: "shuffle", faviconBlobUrl: () => "blob:x", setTimeout() {}, URL: {},
    getComputedStyle: () => { reads++; return { getPropertyValue: () => body.attrs["data-ink"] }; } };
  lift(APP, ["paintFavicon"], env);
  env.paintFavicon(); env.paintFavicon();
  assert.equal(reads, 1, "the same ink is not looked up twice");
  body.attrs["data-gild"] = "leaf"; env.paintFavicon();
  assert.equal(reads, 2, "a leafed star still repaints the icon");
  body.attrs["data-ink"] = "shuffle"; env.paintFavicon(); env.paintFavicon();
  assert.equal(reads, 4, "and the shuffle, which follows the era, is always asked");
  assert.match(fn(app, "applySettings"), /queueMicrotask\(\(\) => window\.dispatchEvent\(new CustomEvent\("desk:refresh"\)\)\)/);
  assert.match(fn(app, "refreshSnowCaps"), /contains\("active"\) \? start\.getAnimations\(\) : \[\]/);
  assert.match(fn(read("js/anniversarycta.js"), "layoutAnniversaryArt"), /if \(!away\) lay\(\);/);
});

test("the apostrophe index is built when it is first read, once, from its own songs", () => {
  let words = 0;
  const { apostropheSpellings } = lift(APP, ["apostropheSpellings"], { normalizeLyric: (s) => { words++; return s.replace(/['’]/g, ""); } });
  const songs = [{ lyrics: "I could've been an angel's friend\nall the angels" }];
  const spellings = apostropheSpellings(songs);
  assert.equal(words, 0, "opening the notebook does not pay for it");
  assert.deepEqual([...spellings], [["couldve", "could've"]], "angels is sung without one too, so it is left out");
  const after = words;
  assert.deepEqual([...spellings], [["couldve", "could've"]]);
  assert.equal(words, after);
});

test("a page being left writes the desk down once", () => {
  const block = app.slice(app.indexOf("let deskPutAway = false;"), app.indexOf("/* ---------- Autumn leaves"));
  const on = {};
  let writes = 0;
  const target = { addEventListener: (t, f) => { on[t] = f; }, visibilityState: "hidden" };
  new Function("document", "window", "rememberDeskNow", block)(target, target, () => { writes++; });
  on.pagehide(); on.visibilitychange();
  assert.equal(writes, 1);
  on.pageshow(); on.visibilitychange();
  assert.equal(writes, 2, "a page come back to and put away again is written again");
});
