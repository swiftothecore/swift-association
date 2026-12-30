// The Ruthless Game's pictures (js/ruthlesscard.js) and Track by Track's (js/trackcard.js): a stranger has to see what was timed, and that low wins.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RUTHLESS_LENSES } from "../js/bonus.js";
import { lift } from "./helpers/lift.mjs";

globalThis.document ??= { documentElement: {}, querySelector: () => null, createElement: () => ({ getContext: () => ({ font: "", measureText(text) {
  const px = parseFloat(/([\d.]+)px/.exec(this.font)[1]), width = Array.from(String(text)).length * px * (/Courier/.test(this.font) ? 0.6 : 0.42);
  return { width, actualBoundingBoxAscent: px * 0.7, actualBoundingBoxDescent: 0, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width };
} }) }) };
const R = await import("../js/ruthlesscard.js"), T = await import("../js/trackcard.js"), F = await import("../js/pictureframe.js");

const APP = "../../js/app.js", app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const vars = { ink: "#2b2722", inkSoft: "#6f675a", paper: "#f5efe1", paperEdge: "#efe7d4", bead: "#c8951f", margin: "#b55", rule: "#ddd" };
const texts = (svg) => [...svg.matchAll(/<text ([^>]*)>(.*?)<\/text>/g)].map(([, at, words]) => ({ words: words.replace(/<[^>]*>/g, ""), size: +/font-size="([\d.]+)"/.exec(at)[1], x: +/x="([-\d.]+)"/.exec(at)[1], y: +/ y="([-\d.]+)"/.exec(at)[1] }));
const said = (svg) => texts(svg).map((t) => t.words);
const ART = '<svg viewBox="0 0 144 220"></svg>';

const run = (named, over = {}) => R.buildRuthlessSVG({ vars, lens: "Verse 2", lensInk: "#60265a", time: "3:13.35", stand: `${named} of 10 named · best so far 2:16.25`, metronome: ART, beadDefs: "", footer: "November 17, 2026",
  songs: Array.from({ length: 10 }, (_, i) => ({ ok: i < named, title: "Song number " + i, words: i + 1, secs: `${i + 2}.37`, bead: "", fast: i === 0 && named > 0, swipe: { fill: "#8bb", edge: "#577" } })), ...over }, "");
const sheet = (played) => R.buildRuthlessSheetSVG({ vars, pencil: {}, footer: "November 17, 2026",
  sections: RUTHLESS_LENSES.map((l, i) => ({ label: l.label, ink: "#333", lines: [{ len: 82, words: [{ d: "M0 0", width: 90 }] }], time: i < played ? "2:16.25" : "", note: "named all 10", metronome: ART })) }, "");
const album = (over = {}) => T.buildTrackSVG({ vars, sleeve: ART, edition: "Taylor's Version · 21 tracks", time: "0:52.26", wrong: 2, beat: false, remark: "9.00 seconds slower than the best.", facts: ["2 wrong guesses", "best so far 0:43.26"], pause: "longest pause: Mine, 9.0 seconds", footer: "November 17, 2026", ...over }, "");
const board = (done) => T.buildTrackBoardSVG({ vars, footer: "November 17, 2026", sleeves: Array.from({ length: 12 }, (_, i) => ({ done: i < done, svg: ART })) }, "");

test("each says what the clock was for, and that the low time wins", () => {
  for (const svg of [run(7), sheet(6)]) assert.ok(said(svg).some((t) => /writes itself out, a word a second/.test(t)));
  assert.ok(said(run(7)).includes("10 SONGS, LOWEST TIME WINS"));
  assert.ok(said(sheet(6)).some((t) => /10 songs.*Lowest wins/.test(t)));
  for (const svg of [album(), board(7)]) assert.ok(said(svg).some((t) => /Every track in order.*fastest time wins/.test(t)));
});

test("nothing on them is set too small, or left undefined", () => {
  for (const svg of [run(0), run(4), run(10), run(10, { beat: true, night: true }), sheet(0), sheet(6), album(), album({ wrong: 0, beat: true, night: true }), album({ pause: "" }), board(1), board(12)]) {
    assert.doesNotMatch(svg, /undefined|NaN/);
    for (const t of texts(svg)) assert.ok(t.size >= F.TYPE, `${t.words} is ${t.size}`);
  }
});

test("a song handed back says so, and only one that was named can be the fastest", () => {
  const count = (svg, words) => said(svg).filter((t) => t === words).length;
  assert.deepEqual([count(run(7), "gave up"), count(run(7), "fastest"), count(run(7), "2 words"), count(run(7), "1 word")], [3, 1, 1, 1]);
  const long = run(7, { songs: [{ ok: true, title: "We Are Never Ever Getting Back Together", words: 3, secs: "3.37", bead: "", fast: true, swipe: { fill: "#8bb", edge: "#577" } }] });
  assert.equal(count(long, "fastest"), 1, "a long title does not push the word off");
  assert.deepEqual([count(run(0), "gave up"), count(run(0), "fastest")], [10, 0]);
  assert.equal(said(run(10, { beat: true })).filter((t) => /new best/i.test(t)).length, 1);
});

test("a section nobody has played says not yet, where its time would be", () => {
  const all = said(sheet(2));
  assert.equal(all.filter((t) => t === "not yet").length, RUTHLESS_LENSES.length - 2);
  assert.equal(all.filter((t) => t === "2:16.25").length, 2);
  for (const l of RUTHLESS_LENSES) assert.ok(all.includes(`[${l.label.toUpperCase()}]`), l.id);
});

test("an album's picture names its edition once and says each thing about the run once", () => {
  const all = said(album());
  for (const line of ["Taylor's Version · 21 tracks", "0:52.26", "2 wrong guesses", "9.00 seconds slower than the best."]) assert.equal(all.filter((t) => t === line).length, 1, line);
  assert.equal(all.filter((t) => /fastest yet/i.test(t)).length, 0);
  assert.equal(said(album({ beat: true })).filter((t) => /fastest yet/i.test(t)).length, 1);
});

test("the board counts the albums and never adds the times up", () => {
  for (const n of [1, 7, 12]) assert.ok(said(board(n)).includes(`${n}/12`));
  assert.doesNotMatch(said(board(7)).join(" "), /total|average|\d:\d\d/i);
});

test("the two boards offer a picture only once there is a time on them", () => {
  assert.match(app, /fresh \? "" : pictureButtons\("rlSheetCopyBtn"/);
  assert.match(app, /kept \? `<div class="tbt-board-keep">\$\{pictureButtons\("tbtBoardCopyBtn"/);
});

test("the message with each picture says how it went and links to the game", () => {
  const env = { SITE_URL: "https://x.y", yourTurn: (s, url) => `${s} ${url}`, outOf: (n, of) => `${n} of ${of}`, fmtTimeFine: () => "3:13.35", pictureDate: () => "", pictureDay: String, pictureLook: () => ({}), pictureFile: String };
  const keeps = [], ruthless = lift(APP, ["ruthlessFrom", "ruthlessPicture"], { ...env, ruthlessCard: { named: 7, pages: 10, secs: 1, lens: "Chorus" }, buildRuthlessMeta: () => ({}), unlock: (id) => keeps.push(id) }).ruthlessPicture();
  assert.equal(ruthless.words, "I named 7 of 10 songs in 3:13.35 in the Ruthless Game, chorus only. https://x.y/ruthless");
  assert.equal(lift(APP, "ruthlessFrom").ruthlessFrom("From the Top"), "from the top", "never from the top only");
  ruthless.kept();
  assert.deepEqual(keeps, ["save-first-bracelet-keepsake"], "the charm still counts a Ruthless run's picture");
  const best = lift(APP, ["ruthlessFrom", "ruthlessSheetPicture"], { ...env, buildRuthlessSheetMeta: () => ({ sections: [{ label: "Bridge", time: "4:00.00", best: 240 }, { label: "Verse 2", time: "" }, { label: "Chorus", time: "2:16.25", best: 136.25 }] }) }).ruthlessSheetPicture();
  assert.match(best.words, /is 2:16\.25, chorus only/, "the lowest of them");
  const twelve = lift(APP, ["trackTimed", "trackBoardPicture"], { ...env, loadTracks: () => ({ Red: { plays: 2, best: 90 }, Lover: { plays: 0 }, 1989: { plays: 3 } }), trackAlbums: () => ["Red", "Lover", "1989"], trackIndexNow: () => 0, commonNameSize: () => 1, sleeveName: String, albumSleeve: (...a) => a[2], albumColor: () => "" }).trackBoardPicture();
  assert.match(twelve.words, /1 of 3 Taylor Swift albums/, "an old entry with no time on it is not one to show");
});
