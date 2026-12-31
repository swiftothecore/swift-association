// So Many Signs: what its rows and captions may say, the note for a first wrong title, the pictures a
// phone's list carries, and the row each page leaves on the back cover.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildSignsPuzzle, signsPair } from "../js/bonus.js";
import { BONUS_GAMES, SIGNS_EASY_PAGES } from "../js/config.js";
import { SIGN_PALETTE, signMark, signRow, signRowWidth } from "../js/signs.js";
import { lift } from "./helpers/lift.mjs";

// A ruler for the card builder, which measures with a canvas.
globalThis.document ??= {
  documentElement: {},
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
const at = (name) => data.names.indexOf(name), mark = (name) => data.marks[at(name)], pic = (name) => ({ svg: mark(name), edge: data.edges[at(name)] });

/* ---------- the rows ---------- */

const lyrics = new Map(JSON.parse(read("data/songs.json")).flatMap((a) => a.songs.map((song) => [song.title, song.sections.flatMap((x) => x.lines).join(" ")])));

test("every picture a row names is drawn, once, in colours the page has", () => {
  assert.equal(data.names.length, data.marks.length);
  assert.equal(new Set(data.names).size, data.names.length);
  const used = new Set(Object.values(data.songs).flat().flatMap(([, ids]) => ids));
  assert.deepEqual([...used].sort((a, b) => a - b), data.marks.map((_, i) => i), "no picture missing, and none carried for nothing");
  for (const svg of data.marks) for (const [, c] of svg.matchAll(/data-c="(\w+)"/g)) assert.ok(c === "paper" || c === "white" || SIGN_PALETTE[c], c);
});

test("a song never opens on the picture its title is named for", () => {
  for (const [title, picture] of [["White Horse", "a white horse"], ["Welcome To New York", "the Statue of Liberty"], ["Cold As You", "a freezing face"], ["gold rush", "a gold medal"], ["Maroon", "a maroon square"]])
    for (const r of rows(title).filter((x) => "LS".includes(x.kind))) assert.ok(!r.pics.includes(picture), `${title}: ${r.pics}`);
});

test("a row that names another song just as well is only ever turned over", () => {
  for (const [title, pics] of [["Would've, Could've, Should've", "a hand held out,an arrow and the word back,a girl"], ["Mean", "a city skyline,an angry face"], ["hoax", "a rock,a screaming face"]]) {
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
  for (const r of all) assert.doesNotMatch(r.pics.join(), /(green|blue) heart,eyes looking/, r.title);
  assert.deepEqual(rows("State Of Grace")[1].pics, ["fire", "fire", "blue eyes", "blue eyes"]);
  assert.ok(rows("New Year's Day").some((r) => r.pics.includes("a hardwood floor")));
  assert.doesNotMatch(mark("a dresser with an open drawer"), /data-c="red"/, "no scarf in the drawer of a song that has none");
});

test("no song carries the same row twice, and each has a row to open on and one to turn over", () => {
  for (const [title, clues] of Object.entries(data.songs)) {
    const ids = clues.map(([, list]) => list.join());
    assert.equal(new Set(ids).size, ids.length, title);
    const { first, second } = signsPair(clues, () => 0);
    assert.notEqual(first.ids.join(), second.ids.join(), title);
  }
});

test("a song no reader could name from its first row is not dealt", () => {
  for (const title of ["A Perfectly Good Heart", "Untouchable", "Bye Bye Baby", "Superman", "Better Man", "Forever Winter", "The Albatross", "The Manuscript", "Honey",
    "Patient Zero", "Cleveland!", "Pink Clouding", "Babylon"]) assert.equal(data.songs[title], undefined, title);
});

test("a run opens on rows the readers named, and then on anything", () => {
  const songs = Object.keys(data.songs).map((title) => ({ title })), signs = new Map(Object.entries(data.songs));
  const known = Object.values(data.songs).filter((clues) => clues.some((c) => c[3])).length;
  assert.ok(known > 150, `${known} songs to open a run on`);
  for (const clues of Object.values(data.songs)) for (const [kind, , , easy] of clues) assert.ok(!easy || "LS".includes(kind), "only an opening row is marked");
  let hard = 0;
  for (let i = 0; i < 400; i++) {
    const p = buildSignsPuzzle(songs, signs, Math.random, null, { easy: true });
    assert.ok(p.first.easy && "LS".includes(p.first.kind), p.song.title);
    if (!buildSignsPuzzle(songs, signs).first.easy) hard++;
  }
  assert.ok(hard > 10, "the later pages deal the rest too");
  const banned = new Set(Object.entries(data.songs).filter(([, clues]) => clues.some((c) => c[3])).map(([t]) => t));
  assert.ok(buildSignsPuzzle(songs, signs, Math.random, banned, { easy: true }), "with every easy song spent the page is still dealt");
  const dealt = (bonusRound, bonusEndless) => { let asked; lift(APP, "buildBonusPuzzle", { bonusGame: { id: "so-many-signs" }, bonusRound, bonusEndless, bonusSongs: () => [], bonusRecentSongs: [], bonusIndexes: () => ({}),
    signsData: { songs: signs }, SIGNS_EASY_PAGES, buildSignsPuzzle: (...a) => { asked = a[4]; } }).buildBonusPuzzle(); return asked.easy; };
  assert.deepEqual([dealt(1, false), dealt(SIGNS_EASY_PAGES, false), dealt(SIGNS_EASY_PAGES + 1, false), dealt(1, true)], [true, true, false, false]);
});

/* ---------- what the pictures are called, and the pen ---------- */

test("a screen reader is given what a player sees, never a drawing's file name", () => {
  for (const old of ["toast", "arms crossed no", "kneeling worship", "letter to j", "plaster", "lift buttons", "bin", "spanner", "sweet", "phone off", "zzz"]) assert.ok(!data.names.includes(old), old);
  for (const now of ["a Band-Aid", "an elevator", "a trash can", "a woman making an X with her arms", "a letter that starts Dear J"]) assert.ok(data.names.includes(now), now);
  for (const n of data.names) assert.doesNotMatch(n, /,/, `${n}: read in a list, a comma is another picture`);
  for (const n of data.names) assert.doesNotMatch(n, /colour|grey\b|tyre|licence|theatre|\blift\b/, n);
});

test("every line is as fine as it was drawn", () => {
  for (const svg of data.marks) for (const [tag] of svg.matchAll(/<\w+[^>]*class="(?:ink|tint-line)[^>]*>/g)) assert.doesNotMatch(tag, /\sstroke-width="/, "the page's own rule beats an attribute");
  // The house is drawn at 1.7, 1.4, 1.4, 1.3, and 1, and printed at 0.78 of each.
  const widths = (name) => [...mark(name).matchAll(/<\w+[^>]*>/g)].filter(([tag]) => /class="ink/.test(tag)).flatMap(([tag]) => +/stroke-width:([\d.]+)/.exec(tag)?.[1] || []);
  assert.deepEqual(widths("a house"), [1.33, 1.09, 1.09, 1.01, 0.78]);
  const css = read("styles.css"), saved = read("js/signs.js");
  for (const [pen, w] of [["ink", "1.17"], ["ink-fill", "1.33"]]) {
    assert.ok(css.includes(`.sign-mark .${pen} { stroke-width: ${w}; }`), pen);
    assert.ok(saved.includes(`.sign-mark .${pen}{stroke-width:${w}}`), `${pen} on the saved back cover`);
  }
});

/* ---------- the captions ---------- */

test("a title row's caption is printed, so only a row that splits the title into a joke has one", () => {
  const said = all.filter((r) => r.kind === "T" && r.note);
  assert.equal(said.length, 40);
  for (const r of said) if (r.note !== "the story of US") assert.notEqual(r.note.toLowerCase(), r.title.toLowerCase(), `${r.title} only says its own title`);
  const reveal = (title) => {
    const cards = {}, put = (sel) => ({ insertAdjacentHTML: (_, html) => { cards[sel] = html; }, classList: { add() {} }, remove() {} });
    const [first, second] = [data.songs[title][1], data.songs[title][0]].map(([kind, ids, note = ""]) => ({ kind, ids, note }));
    lift(APP, "revealSigns", { $: () => ({ querySelector: put }), turnSignsOver() {}, bonusSongHead: () => "", escapeHtml: (s) => s, censor: (s) => s,
      bonusPuzzle: { song: { title }, first, second } }).revealSigns(true);
    return cards["#bonusSignSecond"];
  };
  assert.match(reveal("Lavender Haze"), />lavender, haze</);
  assert.match(reveal("august"), />the title, spelled out</);
});

test("a caption is her line, word for word", () => {
  const plain = (s) => s.toLowerCase().replace(/[’]/g, "'").replace(/-/g, " ").replace(/[^a-z0-9' ]/g, "").replace(/\s+/g, " ").trim();
  for (const r of all.filter((x) => "LR".includes(x.kind))) {
    assert.ok(r.note, `${r.title} has a row with nothing under it`);
    const sung = ` ${plain(lyrics.get(r.title).replace(/\([^)]*\)/g, " "))} `, whole = ` ${plain(lyrics.get(r.title))} `;
    for (const part of r.note.replace(/\*/g, "").split("...").map(plain).filter(Boolean)) assert.ok(sung.includes(` ${part} `) || whole.includes(` ${part} `), `${r.title}: ${part}`);
  }
});

test("the words a row pictures are ruled under at the reveal", () => {
  for (const r of all.filter((x) => x.kind !== "T")) {
    const words = r.note.split("*").filter((_, i) => i % 2);
    assert.equal(r.note.split("*").length % 2, 1, `${r.title}: a star with no partner`);
    assert.ok(words.length && words.every((w) => w.trim() === w && w), `${r.title}: ${r.note}`);
  }
  const cards = {}, put = (sel) => ({ insertAdjacentHTML: (_, html) => { cards[sel] = html; }, classList: { add() {} }, remove() {} });
  lift(APP, "revealSigns", { $: () => ({ querySelector: put }), turnSignsOver() {}, bonusSongHead: () => "", escapeHtml: (s) => s.replace("&", "&amp;"), censor: (s) => s.replace("hell", "h***"),
    bonusPuzzle: { song: {}, first: { kind: "L", ids: [], note: "the *moon* & *hell* on the lake" }, second: { kind: "T", ids: [], note: "" } } }).revealSigns(true);
  assert.equal(cards["#bonusSignFirst"], '<p class="bg-sign-said">the <b>moon</b> &amp; <b>h***</b> on the lake</p>', "a starred-out word is not taken for a ruled one");
});

test("the captions spell as the lyrics do", () => {
  for (const r of all) assert.doesNotMatch(r.note, /colour|favourite|realise|(?<!')\btill\b/i, `${r.title}: ${r.note}`);
});

/* ---------- white things at night ---------- */

test("the cards stay pale at night, and only the back cover's list fills its whites", () => {
  for (const name of ["a white heart", "a blank white square", "a white horse"]) assert.match(mark(name), /^<path class="tint" data-c="white"/, name);
  assert.match(mark("a white horse"), /class="ink on-white"/);
  const css = read("styles.css");
  assert.match(css, /\n {2}\.sign-mark \.tint\[data-c="white"\] \{ fill: none; \}/);
  assert.match(css, /dark"\] :is\(\.bg-track-pics, \.bg-clue-pics\) \.tint\[data-c="white"\] \{ fill: var\(--ink\); \}/);
  assert.doesNotMatch(css, /dark"\] \.sign-mark/, "nothing re-inks a picture on its card");
  assert.match(css, /dark"\] :is\(\.bg-sign-card, \.dd-signs-card\) \{ --sign-card: #f5eedd; --ink: #2b2722;/);
  const lamp = /dark"\] :is\(\.bg-sign-card, \.dd-signs-card\)::after \{[^}]*\}/.exec(css)[0];
  assert.match(lamp, /background: rgba\(0, 0, 0, 0\.22\); pointer-events: none;/, "a shade over the card, not a filter round the marks' own");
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

test("the page says what it shows, and the face-down card what it buys and costs", () => {
  const card = (bonusEndless, first = "L", second = "T") => {
    const body = { innerHTML: "" };
    lift(APP, "renderSignsPage", { bonusEndless, bonusLocked: true, ensureSignDefs() {}, bonusPuzzle: { first: { kind: first }, second: { kind: second } }, signsRowHTML: () => "", bonusWritingLine: () => "",
      wireBonusTitle: () => null, $: () => ({ addEventListener() {} }) }).renderSignsPage(body);
    return body.innerHTML;
  };
  assert.match(card(false), /<p class="bg-ask">one line of a song, in&nbsp;pictures\. which&nbsp;song\?<\/p>/);
  assert.match(card(false, "S"), /<p class="bg-ask">a song's story, in&nbsp;pictures\./);
  assert.match(card(false), /turn over<small>for the title, in pictures<br>costs 1 point<\/small>/);
  assert.match(card(false, "L", "R"), /turn over<small>for another line<br>/, "a song whose title will not draw");
  assert.match(card(true), /aria-label="Turn over the second card for the title, in pictures: then one miss ends it"/);
  assert.match(BONUS_GAMES.find((g) => g.id === "so-many-signs").blurb, /^One line of a song/);
  assert.match(card(true), /<p class="bg-worth bg-worth--signs" id="bonusSignsSay"><\/p>/, "an endless page keeps the line, empty");
});

/* ---------- the pictures in the list's heading ---------- */

function listHead({ first, second = null, list, seen = 400, has = false, follow = true, titles = 200 }) {
  const box = ([top, bottom]) => ({ top, bottom, height: bottom - top });
  let strip = null;
  const head = { querySelector: () => strip, insertAdjacentHTML: (_, html) => { strip = { html, dataset: { rows: /data-rows="([^"]*)"/.exec(html)[1] }, remove() { strip = null; } }; } };
  const dd = { classList: { contains: (c) => c === "show" || has, toggle: (c, on) => { has = on; }, remove: () => { has = false; } }, getBoundingClientRect: () => box(list),
    querySelector: (sel) => sel === ".dd-list" ? { clientHeight: titles } : head };
  const els = { bonusDropdown: dd, bonusInput: {}, bonusSignFirst: { getBoundingClientRect: () => box(first) }, bonusSignSecond: second && { getBoundingClientRect: () => box(second) } };
  let fits = 0; const rooms = [];
  lift(APP, "signsListHead", { $: (id) => els[id], window: { innerHeight: seen, visualViewport: null }, bonusGame: { id: "so-many-signs" },
    bonusPuzzle: { first: { ids: ["a", "b"] }, second: { ids: ["c"] } }, signsMarks: (ids) => ids.join(""), signsPic: (i) => i, signWidth: () => 0.6, fitAnswerDropdown() { fits++; },
    CARD_ROOM: 144, getComputedStyle: () => ({ paddingTop: "57px" }), bringPageUp: (opening, room) => rooms.push([opening, room]) }).signsListHead(follow);
  return { rows: strip?.dataset.rows || "", html: strip?.html || "", has, fits, rooms };
}
test("a list prints the pictures it covers, and only those", () => {
  const open = listHead({ first: [40, 90], list: [260, 390] });
  assert.deepEqual([open.rows, open.has, open.fits], ["", false, 0], "in plain sight above the line, so the heading keeps its own words");
  const over = listHead({ first: [40, 90], list: [30, 200] });
  assert.deepEqual([over.rows, over.has, over.fits], ["bonusSignFirst", true, 1]);
  assert.equal(listHead({ first: [40, 90], second: [130, 180], list: [120, 240] }).rows, "bonusSignSecond", "the first card is still showing");
  assert.match(listHead({ first: [40, 90], second: [130, 180], list: [20, 240] }).html, /style="--n:2;--sum:1.2">ab<\/span><i class="dd-signs-fold"><\/i><span class="dd-signs-card" style="--n:1;--sum:0.6">c</);
  assert.equal(listHead({ first: [-60, -10], list: [260, 390] }).rows, "bonusSignFirst", "carried off the top of the screen");
});
test("a list with no room left for a title gives the pictures up", () => {
  const cramped = listHead({ first: [-60, -10], list: [20, 90], titles: 19 });
  assert.deepEqual([cramped.rows, cramped.has, cramped.fits], ["", false, 2]);
  assert.equal(listHead({ first: [-60, -10], list: [20, 140], titles: 44 }).rows, "bonusSignFirst");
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
  assert.match(css, /\.bg-sign \{ flex: 0 1 calc\(var\(--pic\) \* var\(--w, 1\)\); min-width: 0; \}/);
  assert.equal(css.match(/\.bg-sign-row \{ --pic: 50px; \}/g).length, 2, "an upright phone, and one on its side");
});

test("pictures are spaced by what is drawn, not by the square it was drawn in", () => {
  assert.equal(data.edges.length, data.marks.length, "every picture has been measured");
  data.edges.forEach(([l, r], i) => assert.ok(l > -3 && r < 27 && r - l > 4, data.names[i]));
  const row = ["a skull and crossbones", "an arrow pointing right", "a daisy", "an exclamation mark"].map(pic), size = 100;
  const boxes = [...signRow(row, 10, 0, size).matchAll(/x="([\d.]+)" y="0\.0" width="([\d.]+)" height="100" viewBox="([-\d.]+) 0 ([\d.]+) 24"/g)].map((m) => m.slice(1).map(Number));
  assert.equal(boxes.length, 4);
  boxes.forEach(([x, w, from, wide], i) => {
    assert.ok(Math.abs(from - row[i].edge[0]) < 0.01 && Math.abs(w / wide - size / 24) < 0.05, "cut at the sides, and drawn to the one scale");
    if (i) assert.ok(Math.abs(x - boxes[i - 1][0] - boxes[i - 1][1] - 25) < 0.2, "a quarter of the height between any two");
  });
  assert.ok(Math.abs(signRowWidth(row, size) - (boxes[3][0] + boxes[3][1] - 10)) < 0.2);
  assert.match(signMark(pic("a daisy")), /style="--w:0\.\d+" viewBox="[\d.]+ 0 [\d.]+ 24"/);
  assert.match(signMark({ svg: "" }), /style="--w:1" viewBox="0 0 24 24"/, "one with no measure keeps its square");
});

test("on a phone the list stops at four titles, on this game alone", () => {
  const most = (id, phone) => lift(APP, "bonusDdMost", { bonusGame: { id }, phoneViewport: () => phone }).bonusDdMost();
  assert.deepEqual([most("so-many-signs", true), most("so-many-signs", false), most("redacted", true)], [4, 6, 6]);
});

/* ---------- the back cover ---------- */

const page = { first: { ids: [0, 1] } };
const kept = (paid, bonusEndless = false) => lift(APP, "signsKept", { bonusEndless }).signsKept(page, paid);
test("a page leaves its first row and what it paid, and a miss leaves the row alone", () => {
  assert.deepEqual([2, 1, 0].map((n) => kept(n).pts), [2, 1, ""]);
  assert.equal(kept(1, true).pts, null, "an endless page is worth one page however it was named");
  const row = (t) => {
    const body = {};
    lift(APP, ["endBonusRun", "signsTrackHTML"], { $: (id) => (id === "bonusPlayBody" ? body : { style: {}, addEventListener() {} }), performance, document: { body: { classList: { add() {}, remove() {} } } }, ruthlessLensId: null, bonusEndless: false, bonusScore: 1, bonusRunStart: 0, BONUS_ROUNDS: 10,
      bonusGame: BONUS_GAMES.find((g) => g.id === "so-many-signs"), bonusLog: [{ n: 1, ok: true, title: "Mine", note: "", ...t }], bonusTimed: () => false, bonusSweeps: () => false, bonusNet: () => false, bonusHasEndless: () => false,
      bonusMaxScore: () => 20, bonusBest: () => 0, bonusRecord: () => ({}), endlessRecord: () => ({}), recordBonusRun: () => ({ best: 1, plays: 1 }),
      escapeHtml: String, censor: String, signsSaid: () => "Pictures: wave, city", signsMarks: (ids) => ids.join("") }).endBonusRun();
    return /<li class="bg-track.*?<\/li>/.exec(body.innerHTML)[0];
  };
  assert.match(row(kept(2)), /aria-label="Pictures: wave, city">01<\/span><span class="bg-track-pts">2<span class="sr-only"> points<\/span><\/span><span class="bg-track-mark"/, "a digit to look at, and points to hear");
  assert.match(row(kept(1)), />1<span class="sr-only"> point<\/span>/);
  assert.match(row(kept(0)), /<span class="bg-track-pts"><\/span>/, "the column is kept, so the pictures line up");
  assert.doesNotMatch(row(kept(1, true)), /bg-track-pts/);
});

test("the saved picture draws the same rows, with the points in one column", () => {
  const DAY = { ink: "#2b2722", inkSoft: "#6f675a", paper: "#f5efe1", margin: "#b55", rule: "#ddd" };
  const pics = ["an ocean wave", "a white heart", "a lit match"].map(pic);
  const back = (tracks, over = {}) => buildBackSVG({ vars: DAY, name: "So Many Signs", kicker: "pictures in, title out", remark: "a clean copy",
    score: "3", scoreSub: "/20", foot: "best 3 / 20", footer: "swiftassociation.com", tracks, ...over }, "");
  const tracks = [{ n: 1, ok: true, title: "Mine", pics, pts: 2 }, { n: 2, ok: true, title: "Red", pics: pics.slice(1), pts: 1 }, { n: 3, ok: false, title: "Lover", pics, pts: "" }];
  const svg = back([...tracks, ...Array.from({ length: 7 }, (_, i) => ({ n: i + 4, ok: true, title: "Red", note: "" }))]);
  const paid = (s) => [...s.matchAll(/<text x="([\d.]+)" y="[\d.]+" text-anchor="end"[^>]*font-size="17" fill="[^"]*">(\d*)<\/text>/g)].map((m) => [m[1], m[2]]);
  const points = paid(svg);
  assert.deepEqual(points.map((p) => p[1]), ["2", "1"], "and nothing for the miss");
  assert.equal(points[0][0], points[1][0]);
  const ends = [...svg.matchAll(/((?:<svg class="sign-mark" x="[\d.]+"(?:(?!<\/svg>).)*<\/svg>)+)<\/g>/g)].map((m) => [...m[1].matchAll(/class="sign-mark" x="([\d.]+)"/g)].pop()[1]);
  assert.equal(ends.length, 3);
  assert.equal(new Set(ends).size, 1, "every row of pictures ends in the same place");
  assert.match(svg, /<pattern id="sign-hatch-sky"/, "it carries its own pencils");
  assert.match(svg, /\.tint\[data-c="white"\]\{fill:none\}/, "a white heart is not a black one");
  assert.match(svg, /<g color="#2b2722" opacity="0.7">/, "a lost page is faded back");
  assert.doesNotMatch(back([{ n: 1, ok: true, title: "Mine", note: "Speak Now" }]), /sign-/, "no other game carries them");
  const endless = back([{ n: 1, ok: true, title: "Mine", pics, pts: null }]);
  assert.deepEqual(paid(endless), []);
  assert.ok(+/.*class="sign-mark" x="([\d.]+)"/.exec(endless)[1] > +ends[0], "and with no points the pictures go out to the tick");
});
