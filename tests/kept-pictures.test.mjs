// The six pictures that are not of a run: the nemesis, the month's pass, the wax seals, the bonus shelf, the guest list, and
// the wall of polaroids (js/clipcard.js, js/passcard.js, js/sealcard.js, js/shelfcard.js, js/guestlistcard.js, js/wallcard.js),
// and when js/app.js offers them. What is drawn on the last is in keepsakes-drawer.test.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { POLAROIDS } from "../js/polaroidlist.js";
import { drawer, some } from "./helpers/drawer.mjs";
import { lift, liftSource } from "./helpers/lift.mjs";

// A ruler that knows only that type is wider than the hand.
globalThis.document ??= { documentElement: {}, querySelector: () => null, createElement: () => ({ getContext: () => ({ font: "", measureText(text) {
  const px = parseFloat(/([\d.]+)px/.exec(this.font)[1]), width = Array.from(String(text)).length * px * (/Courier/.test(this.font) ? 0.6 : 0.42);
  return { width, actualBoundingBoxAscent: px * 0.7, actualBoundingBoxDescent: 0, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width };
} }) }) };
const { buildClipSVG } = await import("../js/clipcard.js"), { buildPassSVG } = await import("../js/passcard.js");
const { buildSealSVG } = await import("../js/sealcard.js"), { buildShelfSVG } = await import("../js/shelfcard.js");
const { buildGuestListSVG } = await import("../js/guestlistcard.js");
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
const seals = (won, all) => buildSealSVG({ ...PAPER, title: `${won} of ${all} challenges beaten`, says: ["Each one bends the rules."], rest: [`${all - won} still to beat.`], tiers: [{ word: "Easy", seals: Array.from({ length: all }, (_, i) => ({ name: `Challenge ${i + 1}`, won: i < won, svg: WAX })) }] }, "");
const shelf = (played) => buildShelfSVG({ ...PAPER, games: Array.from({ length: 14 }, (_, i) => ({ cover: '<svg viewBox="0 0 96 128"><path d="M0 0"/></svg>', played: i < played, swept: i < played - 1, best: i < played ? `${i}/10` : "" })) }, "");

test("each draws in every light, whole, with nothing set too small to read in a message", () => {
  for (const light of LIGHTS) for (const svg of [clip(light), pass(31, 3, light)]) assert.doesNotMatch(svg, /undefined|NaN/);
  for (const svg of [clip(), clip({ word: "Grand Theft Auto", count: 121 }), clip({ word: "oh" }), pass(28), pass(31, 6), ...Array.from({ length: 13 }, (_, i) => seals(i + 1, 33)), seals(33, 33), shelf(1), shelf(14)]) {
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
  assert.equal((seals(13, 33).match(/class="motif"/g) || []).length, 13);
  assert.equal(texts(shelf(6)).filter((t) => /^\d+\/10$/.test(t.words)).length, 6);
  assert.equal(says(shelf(6)).filter((w) => w === "not yet").length, 8);
});

test("up to eleven seals stand alone under their names with one line for the rest, and from twelve the whole shelf is there", () => {
  for (let n = 1; n <= 11; n++) {
    const all = says(seals(n, 33));
    assert.equal((seals(n, 33).match(/class="motif"/g) || []).length, n);
    assert.equal(all.filter((w) => /^Challenge \d+$/.test(w)).length, n, `${n} names`);
    assert.ok(all.includes(`${33 - n} still to beat.`) && !all.includes("EASY"));
  }
  const full = says(seals(12, 33));
  assert.ok(full.includes("EASY") && full.includes("12 of 33") && !full.some((w) => /^Challenge \d/.test(w)));
  for (const n of [3, 12]) assert.ok(says(seals(n, 33)).includes("TAYLOR SWIFT SONG CHALLENGES"));
});

test("a best that is out of nothing says what it counts, and the shelf counts as the other sheets do", () => {
  const one = (g) => says(buildShelfSVG({ ...PAPER, games: [{ cover: "<svg ></svg>", played: true, ...g }, { cover: "<svg ></svg>" }] }, ""));
  assert.ok(one({ best: "38", unit: "points" }).join("|").includes("38|points"));
  assert.ok(!one({ best: "9/10", unit: "" }).includes("points"));
  assert.ok(one({ best: "9/10", swept: true }).join("|").includes("1|/ 2|PLAYED, 1 SWEPT"));
});

test("the shelf's picture has Track by Track's best off an album that has a time", () => {
  let games, env = { BONUS_GAMES: [{ id: "track-by-track", ready: true, timed: true }, { id: "only-here", ready: true }], shelfPlayed: () => 2, loadTracks: () => ({ Fearless: { plays: 1 }, Red: { plays: 2, best: 61.2 } }), fmtTimeFine: String,
    bonusOpenEnded: (g) => g.id === "only-here", bonusBest: () => 1, bestOfText: () => "1", sheetMeta: (m) => { games = m.games; return m; }, ADDRESS: "", SITE_URL: "", bonusTimed: (g) => !!g.timed, bonusRecord: () => ({}), zinePlayed: () => true,
    bonusCover: () => "", pictureFile: String, pictureDate: String, renderShelfPng() {}, yourTurn: String };
  lift("../../js/app.js", ["shelfPicture", "trackFastest", "trackTimed"], env).shelfPicture();
  assert.deepEqual(games.map((g) => [g.best, g.unit]), [["61.2", ""], ["1", "point"]]);
});

test("only black wax wears the pale line at night, and a place still to fill has a line round it only in high contrast", () => {
  const wax = (kind) => `<svg viewBox="0 0 68 68"><defs><path id="wax${kind}-a-blob" d="M10 10L60 10L60 60Z"/></defs><g filter="url(#wax${kind}-a-fx)"></g></svg>`;
  const sheet = (look) => buildSealSVG({ ...PAPER, ...look, title: "3 of 4", says: [], rest: [""], tiers: [{ word: "Easy", seals: ["aged", "dark", "jet", "", ...Array(9).fill("aged")].map((kind) => ({ name: "x", won: !!kind, svg: wax(kind) })) }] }, "");
  assert.equal(sheet({}).match(/-rim"/g), null);
  assert.deepEqual(sheet({ night: true }).match(/id="[^"]*-rim"/g), ['id="waxjet-a-rim"']);
  assert.doesNotMatch(sheet({}), /stroke-dasharray="2\.6/);
  assert.match(sheet({ highContrast: true }), /stroke-dasharray="2\.6/);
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
  assert.match(read("js/app.js"), /m\.from \? `Every \$\{month\} Daily/, "and the month it began in does not say every day over the empty ones");
});

test("the words with a month's pass are true of it, the month the Daily began in too", () => {
  const said = (m) => lift("../../js/app.js", ["passPicture"], { monthPunched: () => ({ key: "2026-12", yy: 2026, mm: 12, scores: [], from: 0, over: false, streak: 1, ...m }), MONTH_NAMES: Array(12).fill("December"), settings: {}, sheetMeta: (x) => x, TOTAL_ROUNDS: 13, SITE_URL: "x.y", pictureFile: String }).passPicture().words;
  assert.equal(said({ played: 7, outOf: 15 }), "I’ve done the daily Taylor Swift words 7 days out of 15 so far this month. Here are today’s: x.y");
  assert.equal(said({ played: 15, outOf: 15 }), "I’ve done the daily Taylor Swift words every day so far this month. Here are today’s: x.y");
  assert.equal(said({ played: 20, outOf: 31, over: true }), "I’ve done the daily Taylor Swift words 20 days out of 31 in December. Here are today’s: x.y");
  assert.equal(said({ played: 31, outOf: 31, over: true }), "I’ve done the daily Taylor Swift words every day in December. Here are today’s: x.y");
  assert.equal(said({ played: 18, outOf: 18, from: 12 }), "I’ve done the daily Taylor Swift words every day so far. Here are today’s: x.y");
  assert.equal(said({ played: 19, outOf: 19, from: 12, over: true }), "I’ve done the daily Taylor Swift words every day they were up in December. Here are today’s: x.y");
});

test("the punches are the page's own, and their colors go with it", () => {
  const css = read("styles.css"), card = read("js/passcard.js");
  for (const ink of ["#dce5d4", "#24504e", "#a84019"]) assert.ok(css.includes(ink) && card.includes(ink), ink);
});

test("the buttons are there only once there is something to take, and the drawings are kept for offline", () => {
  assert.match(app, /monthPunched\(\) \? `<div class="stp-item[^`]*passCopyBtn/);
  assert.match(app, /const SEALS_FROM = 3, SHELF_FROM = 6, GUESTS_FROM = 3, WALL_FROM = 5;/);
  assert.match(app, /defeated >= SEALS_FROM \? `[^`]*\$\{full[^\n]*sealsCopyBtn/);
  assert.match(app, /shelfPlayed\(\) < SHELF_FROM \? bonusCharmsLink\(\) : `[^`]*shelfCopyBtn/);
  assert.match(app, /admitted >= GUESTS_FROM \? `[^`]*\$\{admitted[^\n]*guestsCopyBtn/);
  for (const [up, there] of [[0, false], [4, false], [5, true], [24, true]]) {
    const d = drawer({ polaroids: some(POLAROIDS, up) }).open();
    assert.equal(!!d.$("keepsakesBodyCopy") && !!d.$("keepsakesBodySave"), there, `the wall with ${up} up`);
  }
  for (const file of ["clipcard", "passcard", "sealcard", "shelfcard", "guestlistcard", "wallcard", "charmcard"]) assert.ok(read("sw.js").includes(`js/${file}.js`), file);
});

/* ---------- The guest list ---------- */
const drawing = (h) => `<svg viewBox="0 0 96 ${h}" style="height:9px"><path class="webbing" d="M0 0"/></svg>`;
const list = (n, over = {}) => buildGuestListSVG({ ...PAPER, title: "My guest list", says: ["13 words, their own songs only."], count: { v: n, of: n, label: "admitted" }, address: "swiftassociation.com/guests",
  passes: Array.from({ length: n }, (_, i) => ({ pass: { w: 104, h: 160, svg: `<svg viewBox="0 -17 104 160"><path id="pass${i}" d="M0 0"/></svg>` }, straps: [drawing(44), drawing(74 + i), drawing(32)], ink: { strap: "#aa0000", deep: "#550000" }, tilt: 1 })), ...over }, "");

test("the guest list hangs every pass on two rails, in every light", () => {
  for (const n of [9, 10]) for (const light of LIGHTS) {
    const svg = list(n, light);
    assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
    assert.equal([...svg.matchAll(/id="pass\d/g)].length, n);
    assert.equal([...svg.matchAll(/fill="url\(#railWood\)"/g)].length, 2);
    assert.ok(texts(svg).every((t) => t.size >= TYPE));
    for (const [, x, w] of svg.matchAll(/<svg x="([\d.]+)" y="[\d.]+" width="([\d.]+)"/g)) assert.ok(+x > 60 && +x + +w < 726, "clear of the margin and the edge");
  }
});

test("the message names the best known three and counts the rest, and there is no list of nobody", () => {
  const ids = ["olivia-rodrigo", "wicked-soundtrack", "sabrina-carpenter", "beyonce"], names = { "olivia-rodrigo": "Olivia Rodrigo", "wicked-soundtrack": "Wicked", "sabrina-carpenter": "Sabrina Carpenter", beyonce: "Beyoncé" };
  const words = (inside) => { const all = ids.map((id) => ({ id, name: names[id], ink: {} }));
    const known = new Function(`return ${/const GUEST_KNOWN = (\[.*?\]);/.exec(app)[1]}`)();
    return lift("../../js/app.js", "guestListPicture", { GUESTS: all, GUEST_KNOWN: known, GUEST_LIST_STRAPS: [74], GUEST_LIST_TILTS: [1], guestsIn: () => all.filter((g) => inside.includes(g.id)), guestPassPicture: () => ({}), guestStrapDrawings: () => [],
      sheetMeta: (x) => x, ADDRESS: "a", TOTAL_ROUNDS: 13, countWord: (n) => ["no", "one", "two", "three", "four"][n], pictureFile: () => "", pictureDate: () => "", SITE_URL: "SITE" }).guestListPicture()?.words; };
  const rest = " in this Taylor Swift game: ", end = ". You get 13 words, and only their songs count. Pick a guest: SITE/guests";
  assert.equal(words(ids), "I’m on all four guest lists" + rest + "Sabrina Carpenter, Olivia Rodrigo, Beyoncé, and one more" + end);
  assert.equal(words(ids.slice(0, 3)), "I’m on 3 of the 4 guest lists" + rest + "Sabrina Carpenter, Olivia Rodrigo, and Wicked" + end);
  assert.equal(words([]), undefined);
});
