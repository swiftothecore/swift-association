// So Many Signs: what its rows and captions may say, the note for a first wrong title, the pictures a
// phone's list carries, and the row each page leaves on the back cover.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { signsPair } from "../js/bonus.js";
import { SIGN_PALETTE } from "../js/signs.js";
import { lift } from "./helpers/lift.mjs";

// A ruler for the card builder, which measures with a canvas.
globalThis.document ??= {
  querySelector: () => null,
  createElement: () => ({ getContext: () => ({
    font: "",
    measureText(text) {
      const px = parseFloat(/([\d.]+)px/.exec(this.font)[1]);
      return { width: Array.from(String(text)).length * px * (/Courier/.test(this.font) ? 0.6 : 0.42) };
    },
  }) }),
};
const { buildBackSVG } = await import("../js/backcard.js");

const APP = "../../js/app.js";
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const data = JSON.parse(read("data/signs.json"));
const rows = (title) => data.songs[title].map(([kind, ids, note = ""]) => ({ kind, note, pics: ids.map((i) => data.names[i]) }));
const all = Object.keys(data.songs).flatMap((title) => rows(title).map((r) => ({ title, ...r })));
const openers = all.filter((r) => "LS".includes(r.kind));
const mark = (name) => data.marks[data.names.indexOf(name)];

/* ---------- the rows ---------- */

test("every picture a row names is drawn, once, in colours the page has", () => {
  assert.equal(data.names.length, data.marks.length);
  assert.equal(new Set(data.names).size, data.names.length);
  const used = new Set(Object.values(data.songs).flat().flatMap(([, ids]) => ids));
  assert.deepEqual([...used].sort((a, b) => a - b), data.marks.map((_, i) => i), "no picture missing, and none carried for nothing");
  for (const svg of data.marks) for (const [, c] of svg.matchAll(/data-c="(\w+)"/g)) assert.ok(c === "paper" || c === "white" || SIGN_PALETTE[c], c);
});

test("a song never opens on the picture its title is named for", () => {
  for (const [title, picture] of [["White Horse", "white horse"], ["Welcome To New York", "statue of liberty"], ["Cold As You", "cold"], ["gold rush", "gold medal"]])
    for (const r of rows(title).filter((x) => "LS".includes(x.kind))) assert.ok(!r.pics.includes(picture), `${title}: ${r.pics}`);
});

test("a row that names another song just as well is only ever turned over", () => {
  for (const [title, pics] of [["Would've, Could've, Should've", "plaster,no"], ["Mean", "city,angry"], ["closure", "envelope,thumbs up"]]) {
    const clues = data.songs[title], at = clues.findIndex(([, ids]) => ids.map((i) => data.names[i]).join() === pics);
    assert.equal(clues[at][0], "R", title);
    for (let i = 0; i < 12; i++) {
      const { first, second } = signsPair(clues, () => i / 12);
      assert.notDeepEqual(first.ids, clues[at][1]);
      assert.deepEqual(second.ids, clues[at][1], "and it is what the page turns up");
    }
  }
});

test("coloured eyes are one picture, and a floor is not a slice of lawn", () => {
  for (const r of all) assert.doesNotMatch(r.pics.join(), /(green|blue) heart,eyes glance/, r.title);
  assert.deepEqual(rows("State Of Grace")[1].pics, ["fire", "fire", "blue eyes", "blue eyes"]);
  for (const title of ["Honey", "The Alchemy"]) assert.ok(rows(title).some((r) => r.pics.includes("floorboards")), title);
  assert.doesNotMatch(mark("drawer"), /data-c="red"/, "no scarf in the drawer of a song that has none");
});

/* ---------- the captions ---------- */

test("a title row's caption is printed, so only a row that splits the title into a joke has one", () => {
  const said = all.filter((r) => r.kind === "T" && r.note);
  assert.equal(said.length, 24);
  for (const r of said) assert.notEqual(r.note.toLowerCase(), r.title.toLowerCase(), `${r.title} only says its own title`);
  const reveal = (title) => {
    const cards = {}, put = (sel) => ({ insertAdjacentHTML: (_, html) => { cards[sel] = html; }, classList: { add() {} }, remove() {} });
    const [first, second] = [data.songs[title][1], data.songs[title][0]].map(([kind, ids, note = ""]) => ({ kind, ids, note }));
    lift(APP, "revealSigns", { $: () => ({ querySelector: put }), turnSignsOver() {}, bonusSongHead: () => "", escapeHtml: (s) => s, censor: (s) => s,
      bonusPuzzle: { song: { title }, first, second } }).revealSigns(true);
    return cards["#bonusSignSecond"];
  };
  assert.match(reveal("Fortnight"), />fort, night</);
  assert.match(reveal("august"), />the title, spelled out</);
});

test("the captions spell as the lyrics do", () => {
  for (const r of all) assert.doesNotMatch(r.note, /colour|favourite|realise|(?<!')\btill\b/i, `${r.title}: ${r.note}`);
});

/* ---------- white things at night ---------- */

test("a mark whose whole meaning is white has a white to fill at night, and nothing to fill by day", () => {
  for (const name of ["white heart", "white square", "white horse"]) assert.match(mark(name), /^<path class="tint" data-c="white"/, name);
  assert.match(mark("white horse"), /class="ink on-white"/);
  const css = read("styles.css");
  assert.match(css, /\n {2}\.sign-mark \.tint\[data-c="white"\] \{ fill: none; \}/);
  assert.match(css, /dark"\] \.sign-mark \.tint\[data-c="white"\] \{ fill: var\(--ink\); \}/);
});

/* ---------- a first wrong title ---------- */

function miss(title, bonusEndless = false) {
  const els = { bonusInput: { value: title }, bonusSignsSay: { innerHTML: "" }, bonusSr: { textContent: "" }, bonusReject: { textContent: "" } };
  const song = { title, album: "x" };
  lift(APP, "judgeName", { settingsPauseActive: false, bonusLocked: false, bonusEnterHeldFor: "", bonusDdSteered: false, bonusDdItems: [song], bonusDdIndex: 0,
    bonusGame: { id: "so-many-signs" }, bonusPuzzle: { song: { title: "Mine", album: "y" } }, signsTurned: false, bonusEndless, $: (id) => els[id],
    normalizeTitle: (s) => s, typedTitleKey: (s) => s, resolveTypedTitle: () => song, typedTitleSong: () => null, enterTieOf: () => null, baseTitleOf: (t) => t,
    secondCutCounts: () => false, otherCut: () => false, bonusTimed: () => false, censor: (s) => s, escapeHtml: (s) => s.replace("&", "&amp;"),
    hideBonusDropdown() {}, renderBonusDropdown() {}, noteSessionSong() {}, unlock() {},
    turnSignsOver() { els.bonusSr.textContent = "Pictures: wave, city."; }, settleBonusRound() { assert.fail("a first miss does not end the page"); } }).judgeName();
  return els;
}
test("a first wrong title is answered in the line over the writing line, and read out", () => {
  const ten = miss("Wood");
  assert.equal(ten.bonusSignsSay.innerHTML, 'not <i class="bg-worth-miss">Wood.</i> now worth <b id="bonusWorth">2</b>');   // the turn writes the 1
  assert.equal(ten.bonusSr.textContent, "Not Wood. Now worth 1. Pictures: wave, city.");
  assert.deepEqual([ten.bonusReject.textContent, ten.bonusInput.value], ["", ""], "no note under the line, where a keyboard covers it");
  assert.match(miss("Wood", true).bonusSignsSay.innerHTML, /<\/i> the next miss ends it$/);
  assert.match(miss("Is It Over Now?").bonusSignsSay.innerHTML, />Is It Over Now\?</, "no full stop after a title that has its own");
});

test("the face-down card says what turning it costs", () => {
  const card = (bonusEndless) => {
    const body = { innerHTML: "" };
    lift(APP, "renderSignsPage", { bonusEndless, bonusLocked: true, ensureSignDefs() {}, bonusPuzzle: { first: {} }, signsRowHTML: () => "", bonusWritingLine: () => "",
      wireBonusTitle: () => null, $: () => ({ addEventListener() {} }) }).renderSignsPage(body);
    return body.innerHTML;
  };
  assert.match(card(false), /turn over<small>costs 1 point<\/small>/);
  assert.match(card(true), /pictures: then one miss ends it"/);
  assert.match(card(true), /<p class="bg-worth bg-worth--signs" id="bonusSignsSay"><\/p>/, "an endless page keeps the line, empty");
});

/* ---------- the pictures in the list's heading ---------- */

function listHead({ first, second = null, list, seen = 400, has = false, follow = true }) {
  const box = ([top, bottom]) => ({ top, bottom, height: bottom - top });
  let strip = null;
  const head = { querySelector: () => strip, insertAdjacentHTML: (_, html) => { strip = { html, dataset: { rows: /data-rows="([^"]*)"/.exec(html)[1] }, remove() { strip = null; } }; } };
  const dd = { classList: { contains: (c) => c === "show" || has, toggle: (c, on) => { has = on; } }, getBoundingClientRect: () => box(list), querySelector: () => head };
  const els = { bonusDropdown: dd, bonusInput: {}, bonusSignFirst: { getBoundingClientRect: () => box(first) }, bonusSignSecond: second && { getBoundingClientRect: () => box(second) } };
  let fits = 0; const rooms = [];
  lift(APP, "signsListHead", { $: (id) => els[id], window: { innerHeight: seen, visualViewport: null }, bonusGame: { id: "so-many-signs" },
    bonusPuzzle: { first: { ids: ["a", "b"] }, second: { ids: ["c"] } }, signsMarks: (ids) => ids.join(""), fitAnswerDropdown() { fits++; },
    CARD_ROOM: 144, getComputedStyle: () => ({ paddingTop: "57px" }), bringPageUp: (opening, room) => rooms.push([opening, room]) }).signsListHead(follow);
  return { rows: strip?.dataset.rows || "", html: strip?.html || "", has, fits, rooms };
}
test("a list prints the pictures it covers, and only those", () => {
  const open = listHead({ first: [40, 90], list: [260, 390] });
  assert.deepEqual([open.rows, open.has, open.fits], ["", false, 0], "in plain sight above the line, so the heading keeps its own words");
  const over = listHead({ first: [40, 90], list: [30, 200] });
  assert.deepEqual([over.rows, over.has, over.fits], ["bonusSignFirst", true, 1]);
  assert.equal(listHead({ first: [40, 90], second: [130, 180], list: [120, 240] }).rows, "bonusSignSecond", "the first card is still showing");
  assert.match(listHead({ first: [40, 90], second: [130, 180], list: [20, 240] }).html, />ab<i class="dd-signs-fold"><\/i>c</);
  assert.equal(listHead({ first: [-60, -10], list: [260, 390] }).rows, "bonusSignFirst", "carried off the top of the screen");
});
test("a shorter list that covers nothing goes back to its own heading", () => {
  // Every letter writes the heading afresh, but the class is on the card, where the last letter left it.
  const back = listHead({ first: [40, 90], list: [260, 390], has: true });
  assert.deepEqual([back.rows, back.has, back.fits], ["", false, 1]);
});
test("the taller heading still leaves a phone two titles under it", () => {
  assert.deepEqual(listHead({ first: [-60, -10], list: [260, 390] }).rooms, [["again", 171]]);
  assert.deepEqual(listHead({ first: [40, 90], list: [260, 390] }).rooms, [], "nothing carried, nothing moved");
  assert.deepEqual(listHead({ first: [-60, -10], list: [260, 390], follow: false }).rooms, [], "nor on a scroll");
  assert.match(readFileSync(new URL("../js/app.js", import.meta.url), "utf8"), /function bringPageUp\(opening = false, card = CARD_ROOM\)[^]*?\? 14 : card;/);
});
test("a row of pictures is one line at every width", () => {
  const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
  assert.doesNotMatch(/\.bg-sign-row \{[^}]*\}/.exec(css)[0], /wrap/);
  assert.match(css, /\.bg-sign \{ flex: 0 1 64px; min-width: 0; \}/);
  assert.equal(css.match(/\.bg-sign \{ flex-basis: 50px; \}/g).length, 2, "an upright phone, and one on its side");
});

test("on a phone the list stops at four titles, on this game alone", () => {
  const most = (id, phone) => lift(APP, "bonusDdMost", { bonusGame: { id }, phoneViewport: () => phone }).bonusDdMost();
  assert.deepEqual([most("so-many-signs", true), most("so-many-signs", false), most("redacted", true)], [4, 6, 6]);
});

/* ---------- the back cover ---------- */

const page = { first: { ids: [0, 1] } };
const kept = (paid, bonusEndless = false) => lift(APP, "signsKept", { bonusEndless }).signsKept(page, paid);
test("a page leaves its first row and what it paid, and a miss leaves the row alone", () => {
  assert.deepEqual([2, 1, 0].map((n) => kept(n).pts), ["2 pts", "1 pt", ""]);
  assert.equal(kept(1, true).pts, null, "an endless page is worth one page however it was named");
  const row = (t) => lift(APP, "signsTrackHTML", { escapeHtml: (s) => s, signsSaid: () => "Pictures: wave, city", signsMarks: (ids) => ids.join("") }).signsTrackHTML(t);
  assert.match(row(kept(2)), /aria-label="Pictures: wave, city">01<\/span><span class="bg-track-pts">2 pts<\/span>$/);
  assert.match(row(kept(0)), /<span class="bg-track-pts"><\/span>$/, "the column is kept, so the pictures line up");
  assert.doesNotMatch(row(kept(1, true)), /bg-track-pts/);
});

test("the saved picture draws the same rows, with the points in one column", () => {
  const DAY = { ink: "#2b2722", inkSoft: "#6f675a", paper: "#f5efe1", margin: "#b55", rule: "#ddd" };
  const pics = [mark("wave"), mark("white heart"), mark("lit match")];
  const back = (tracks, over = {}) => buildBackSVG({ vars: DAY, name: "So Many Signs", kicker: "pictures in, title out", eyebrow: "bonus games", remark: "a clean copy",
    score: "3", scoreSub: "/20", foot: "best 3 / 20", footer: "swiftassociation.com", tracks, ...over }, "");
  const tracks = [{ n: 1, ok: true, title: "Mine", pics, pts: "2 pts" }, { n: 2, ok: true, title: "Red", pics: pics.slice(1), pts: "1 pt" }, { n: 3, ok: false, title: "Lover", pics, pts: "" }];
  const svg = back([...tracks, ...Array.from({ length: 7 }, (_, i) => ({ n: i + 4, ok: true, title: "Red", note: "" }))]);   // all three in the first column
  const points = [...svg.matchAll(/<text x="([\d.]+)"[^>]*>(\d PTS?)<\/text>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(points.map((p) => p[1]), ["2 PTS", "1 PT"], "and nothing for the miss");
  assert.equal(points[0][0], points[1][0]);
  const ends = [...svg.matchAll(/((?:<svg class="sign-mark" x="[\d.]+"(?:(?!<\/svg>).)*<\/svg>)+)<\/g>/g)].map((m) => [...m[1].matchAll(/class="sign-mark" x="([\d.]+)"/g)].pop()[1]);
  assert.equal(ends.length, 3);
  assert.equal(new Set(ends).size, 1, "every row of pictures ends in the same place");
  assert.match(svg, /<pattern id="sign-hatch-sky"/, "it carries its own pencils");
  assert.match(svg, /\.tint\[data-c="white"\]\{fill:none\}/, "a white heart is not a black one");
  assert.match(svg, /<g color="#2b2722" opacity="0.42">/, "a lost page is faded back");
  assert.doesNotMatch(back([{ n: 1, ok: true, title: "Mine", note: "Speak Now" }]), /sign-/, "no other game carries them");
  const endless = back([{ n: 1, ok: true, title: "Mine", pics, pts: null }]);
  assert.doesNotMatch(endless, /PTS?</);
  assert.ok(+/.*class="sign-mark" x="([\d.]+)"/.exec(endless)[1] > +ends[0], "and with no points the pictures go out to the tick");
});
