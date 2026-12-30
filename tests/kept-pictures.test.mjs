// The four pictures that are not of a run: the nemesis, the month's pass, the wax seals, and the bonus shelf (js/clipcard.js,
// js/passcard.js, js/sealcard.js, js/shelfcard.js), and when js/app.js offers them.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { liftSource } from "./helpers/lift.mjs";

// A ruler that knows only that type is wider than the hand.
globalThis.document ??= { documentElement: {}, querySelector: () => null, createElement: () => ({ getContext: () => ({ font: "", measureText(text) {
  const px = parseFloat(/([\d.]+)px/.exec(this.font)[1]), width = Array.from(String(text)).length * px * (/Courier/.test(this.font) ? 0.6 : 0.42);
  return { width, actualBoundingBoxAscent: px * 0.7, actualBoundingBoxDescent: 0, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width };
} }) }) };
const { buildClipSVG } = await import("../js/clipcard.js"), { buildPassSVG } = await import("../js/passcard.js");
const { buildSealSVG } = await import("../js/sealcard.js"), { buildShelfSVG } = await import("../js/shelfcard.js");
const { TYPE } = await import("../js/pictureframe.js");

const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8"), app = read("js/app.js");
const PAPER = { vars: { ink: "#2b2722", inkSoft: "#6f675a", paper: "#f5efe1", paperEdge: "#efe7d4", bead: "#c8951f", margin: "#b55", rule: "#ddd" }, footer: "November 17, 2026", signature: "Betty" };
const LIGHTS = [{}, { night: true }, { highContrast: true }, { night: true, highContrast: true }];
const texts = (svg) => [...svg.matchAll(/<text ([^>]*)>(.*?)<\/text>/g)].map(([, at, words]) => ({ words: words.replace(/<[^>]*>/g, ""), size: +/font-size="([\d.]+)"/.exec(at)[1] }));
const says = (svg) => texts(svg).map((t) => t.words);

const clip = (over = {}) => buildClipSVG({ ...PAPER, word: "ghost", count: 8, deck: "Eighth miss. Still at large.", tear: "polygon(0 1%,100% 0,99% 99%,1% 100%)", behind: "M0 0H9", ...over }, "");
const pass = (days, first = 0, over = {}) => buildPassSVG({ ...PAPER, month: "October", year: "2026", weekFrom: 1, first, from: 0, streak: 3, outOf: days, title: "My October Dailies", stars: 0,
  days: Array.from({ length: days }, (_, i) => i % 2 ? "" : `<svg class="p" viewBox="0 0 26 26"><path d="M1 1"/></svg>`), ...over }, "");
const WAX = '<svg viewBox="0 0 100 100"><defs></defs><path d="M10 10L90 10L90 90Z"/><g class="motif"/></svg>';
const seals = (won, all) => buildSealSVG({ ...PAPER, title: `${won} of ${all} challenges beaten`, says: ["Each challenge bends the rules."], tiers: [{ word: "Easy", seals: Array.from({ length: all }, (_, i) => ({ won: i < won, svg: WAX })) }] }, "");
const shelf = (played) => buildShelfSVG({ ...PAPER, games: Array.from({ length: 14 }, (_, i) => ({ cover: '<svg viewBox="0 0 96 128"><path d="M0 0"/></svg>', played: i < played, swept: i < played - 1, best: i < played ? `${i}/10` : "" })) }, "");

test("each draws in every light, whole, with nothing set too small to read in a message", () => {
  for (const light of LIGHTS) for (const svg of [clip(light), pass(31, 3, light)]) assert.doesNotMatch(svg, /undefined|NaN/);
  for (const svg of [clip(), clip({ word: "Grand Theft Auto", count: 121 }), clip({ word: "oh" }), pass(28), pass(31, 6), seals(0, 9), seals(33, 33), shelf(1), shelf(14)]) {
    assert.doesNotMatch(svg, /undefined|NaN/);
    for (const t of texts(svg)) assert.ok(t.size >= TYPE, `${t.words} is ${t.size}`);
  }
});

test("a month of any length, starting on any day, has every day in it once and only its own weeks", () => {
  for (const days of [28, 29, 30, 31]) for (let first = 0; first < 7; first++) {
    const svg = pass(days, first), grid = svg.slice(0, svg.indexOf('class="punched"')), weeks = Math.ceil((first + days) / 7);
    for (let d = 1; d <= days; d++) assert.equal(says(grid).filter((w) => w === String(d)).length, 1, `day ${d} of ${days} from ${first}`);
    assert.ok(!says(grid).includes(String(days + 1)));
    assert.equal(svg.match(/fill="url\(#passHatch\)"/g)?.length || 0, weeks * 7 - days, `${days} from ${first}`);
  }
});

test("a seal not won gives nothing away, and a game not played has no score and no word about it", () => {
  assert.equal((seals(3, 9).match(/class="motif"/g) || []).length, 3);
  assert.equal(texts(shelf(3)).filter((t) => /^\d+\/10$/.test(t.words)).length, 3);
  assert.doesNotMatch(shelf(3), /unplayed/i);
});

test("only black wax wears the pale line at night, and a place still to fill has a line round it only in high contrast", () => {
  const wax = (kind) => `<svg viewBox="0 0 68 68"><defs><path id="wax${kind}-a-blob" d="M10 10L60 10L60 60Z"/></defs><g filter="url(#wax${kind}-a-fx)"></g></svg>`;
  const sheet = (look) => buildSealSVG({ ...PAPER, ...look, title: "3 of 4", says: [], tiers: [{ word: "Easy", seals: ["aged", "dark", "jet", ""].map((kind) => ({ won: !!kind, svg: wax(kind) })) }] }, "");
  assert.equal(sheet({}).match(/-rim"/g), null);
  assert.deepEqual(sheet({ night: true }).match(/id="[^"]*-rim"/g), ['id="waxjet-a-rim"']);
  assert.doesNotMatch(sheet({}), /stroke-dasharray="2\.6/);
  assert.match(sheet({ highContrast: true }), /stroke-dasharray="2\.6/);
});

test("a last row with no scores under it does not leave their room empty", () => {
  const tall = (svg) => +/height="(\d+)"/.exec(svg)[1];
  assert.ok(tall(shelf(11)) - tall(shelf(10)) >= 30);
});

// monthPunched, stood up on a made-up diary.
const month = (key, played, { today = "2027-05-20", sealed = [] } = {}) => new Function("todayKey", "statsCalendarMonth", "dailyPlayedDates", "statsSealedDailyDates", "PASS_FROM", "LAUNCH_DATE", `${liftSource("../../js/app.js", "monthPunched")}; return monthPunched();`)(
  () => today, key, () => Object.fromEntries(played.map((d) => [`${key}-${String(d).padStart(2, "0")}`, 9])), () => sealed, 7, "2026-11-02");
const run = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

test("a month is offered from a week of punches, and never with a sealed Daily in it", () => {
  assert.equal(month("2027-03", run(1, 6)), null);
  assert.equal(month("2027-03", run(1, 7)).outOf, 31);
  assert.equal(month("2027-05", run(1, 20), { sealed: ["2027-05-20"] }), null);
});

test("a month is counted out of the days there were to play", () => {
  assert.equal(month("2027-05", run(1, 19)).outOf, 19, "today's is still to play, and is not held against anybody");
  assert.equal(month("2027-05", run(1, 20)).outOf, 20);
  assert.equal(month("2026-11", run(2, 30)).outOf, 29, "there was no Daily before the first");
  assert.equal(month("2027-02", [1, 2, 3, 9, 10, 11, 12, 20]).streak, 4);
});

test("the punches are the page's own, and their colors go with it", () => {
  const css = read("styles.css"), card = read("js/passcard.js");
  for (const ink of ["#dce5d4", "#24504e", "#a84019"]) assert.ok(css.includes(ink) && card.includes(ink), ink);
});

test("the buttons are there only once there is something to take, and the four drawings are kept for offline", () => {
  assert.match(app, /monthPunched\(\) \? `<div class="stp-item[^`]*passCopyBtn/);
  assert.match(app, /defeated >= PICTURE_FROM \? `[^`]*\$\{full[^\n]*sealsCopyBtn/);
  assert.match(app, /shelfPlayed\(\) < PICTURE_FROM \? bonusCharmsLink\(\) : `[^`]*shelfCopyBtn/);
  for (const file of ["clipcard", "passcard", "sealcard", "shelfcard"]) assert.ok(read("sw.js").includes(`js/${file}.js`), file);
});
