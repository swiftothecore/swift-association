// The picture of a finished bonus game (js/backcard.js), the facts it is handed (js/app.js), and a So Many Signs clue sent on
// its own (js/cluecard.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { BONUS_GAMES } from "../js/config.js";

// A ruler: every letter of the hand 0.42 of its size, and every typed one 0.6.
globalThis.document ??= { documentElement: {}, querySelector: () => null, createElement: () => ({ getContext: () => ({ font: "",
  measureText(text) { const px = parseFloat(/([\d.]+)px/.exec(this.font)[1]), width = Array.from(String(text)).length * px * (/Courier/.test(this.font) ? 0.6 : 0.42);
    return { width, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width + (/2$/.test(text) ? 0.1 * px : 0) }; } }) }) };   // a 2 leans out of its own box
const { buildBackSVG, setTrack, BACK_NOTES, BACK_ASKS } = await import("../js/backcard.js");
const { buildClueSVG } = await import("../js/cluecard.js");
const { L, R } = await import("../js/pictureframe.js");

const APP = "../../js/app.js", read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const DAY = { ink: "#2b2722", inkSoft: "#665e51", paper: "#f5efe1", paperEdge: "#efe7d4", bead: "#c8951f", margin: "#b55", rule: "#ddd" };
const NIGHT = { ...DAY, ink: "#ece5d6", inkSoft: "#b0a68f", paper: "#2b241b" };
const games = BONUS_GAMES.filter((g) => !g.timed);
const rows = (n, over = {}) => Array.from({ length: n }, (_, i) => ({ n: i + 1, ok: true, title: "Mine", note: "Speak Now", pts: null, ...over }));
const card = (over = {}) => buildBackSVG({ vars: DAY, name: "Name That Song", tint: "#35716c", asks: "The lyric is up. Name the song.", score: "7", scoreSub: "/10",
  label: "the song, and its album", notes: "its album", dare: "Can you beat 7?", footer: "December 30, 2026", address: "swiftassociation.com/play/name-that-song", tracks: rows(10), ...over }, "");
const height = (svg) => +/<svg [^>]*height="([\d.]+)"/.exec(svg)[1];
const texts = (svg) => [...svg.matchAll(/<text ([^>]*)>([^<]*)</g)].map(([, a, t]) => ({ t, x: +/x="([\d.-]+)"/.exec(a)[1], size: +/font-size="([\d.]+)"/.exec(a)[1], fill: /fill="([^"]+)"/.exec(a)?.[1], end: /text-anchor="end"/.test(a) }));

const LONG = ["We Are Never Ever Getting Back Together", "This Is Why We Can't Have Nice Things", "Miss Americana & The Heartbreak Prince", "Mine"];

test("every game that ends on a back cover says what stands beside each song, and what it asked", () => {
  for (const g of games.filter((x) => x.id !== "track-by-track")) {
    assert.ok(BACK_NOTES[g.id]?.[0], g.id);
    assert.ok((BACK_ASKS[g.id] || g.line).length > 20, g.id);
    // A friend has no page in front of them, so nothing on the picture may point at one.
    assert.doesNotMatch(BACK_ASKS[g.id] || g.line, /\b(this page|above|below|she wrote it)\b/i, g.id);
  }
});

test("a title is whole on its row whatever stands beside it, and so is the note", () => {
  for (const title of LONG) for (const over of [{ note: "" }, { note: "dragonflies", slip: "butterflies" }, { note: "waitress", pts: 1, of: 5 }, { pics: Array(4).fill({ svg: "<path/>" }), pts: 2 }, { note: "Carrie Underwood" }]) {
    const t = setTrack({ n: 1, title, ...over });
    assert.equal(t.lines.join(" "), title);
    assert.ok(t.lines.length <= 2 && [30, 27].includes(t.size), `${title} beside ${over.note}`);
    assert.equal(t.note, (over.note || "").toUpperCase());
  }
  assert.equal(setTrack({ title: "Mine", note: "0.50s" }).note, "0.50s", "a time keeps its small s");
});

test("no type on it is under 17, and nothing runs past the page's two edges", () => {
  for (const over of [{}, { endless: true, score: "26", scoreSub: " in a row", streak: { n: 26, out: true }, fact: "one missed page ends the run", stamp: "new best" },
    { tracks: LONG.map((title, i) => ({ n: i + 1, ok: !!i, title, note: "dragonflies", slip: "butterflies" })) }, { tracks: rows(1, { asked: "“a message out of a lyric booklet, as long as they come”" }) }])
    for (const { t, size, x } of texts(card(over).replace(/^[\s\S]*?(?=<rect x="74")/, "")).filter((m) => m.t.trim())) {
      assert.ok(size >= 17, `${t} at ${size}`);
      assert.ok(t === "NEW BEST" || x > L - 2 && x <= R, `${t} at ${x}`);
    }
});

test("it is as tall as the pages on it", () => {
  const each = height(card({ tracks: rows(8) })) - height(card({ tracks: rows(7) }));
  assert.equal(height(card()) - height(card({ tracks: rows(1) })), each * 9);
  assert.ok(height(card({ tracks: rows(1, { asked: "track 5 on Red" }) })) > height(card({ tracks: rows(1) })), "what a page asked has a line of its own");
});

test("it is dark at night, with its rows in the night's ink", () => {
  const night = card({ night: true, vars: NIGHT });
  assert.match(night, /fill="#3a3226"/);
  assert.doesNotMatch(night, /#fbf7ea/);
  assert.equal(texts(night).find((m) => m.t === "Mine").fill, NIGHT.ink);
  assert.match(read("styles.css"), /:root\[data-theme="dark"\] \.bg-back \{[^}]*#3a3226/, "the stock the card on the page has");
});

test("the slash stands clear of a 2, and close to everything else", () => {
  const gap = (score) => { const [n, s] = texts(card({ score, scoreSub: "/42" })).filter((m) => m.t === score || m.t === "/42"); return s.x - n.x - score.length * 116 * 0.42; };
  assert.ok(gap("42") > gap("41"), `${gap("42")} and ${gap("41")}`);
  const words = (score) => { const [n, w] = texts(card({ score, scoreSub: " points" })).filter((m) => m.t === score || m.t === "points"); return w.x - n.x; };
  assert.ok(words("2") > words("1"), "and so do words in the slash's place");
});

test("a long endless run is tallied, a stroke for each page it got through, and the cross only where a page ended it", () => {
  const strokes = (n, out) => { const svg = card({ endless: true, score: String(n), scoreSub: " in a row", streak: { n, out } });
    return [(/<path d="(M[^"]*Q[^"]*)"[^>]*stroke-width="2(?:\.5)?"[^>]*\/>/.exec(svg.slice(svg.indexOf("IN A ROW") + 1))?.[1].match(/M/g) || []).length, (svg.match(/M4 4 L12 12/g) || []).length]; };
  assert.deepEqual(strokes(26, true), [26, 1]);
  assert.deepEqual(strokes(63, false), [63, 0]);
  assert.deepEqual(strokes(147, true), [147, 1]);
  assert.deepEqual(strokes(10, false), [0, 0], "ten pages are all in the list");
});

test("a run lost on its first page is about the one song that did it", () => {
  const svg = card({ endless: true, score: "0", scoreSub: " in a row", streak: { n: 0, out: true }, tracks: [{ n: 1, ok: false, title: "The Man", note: "wearing", slip: "drinking" }], notes: "the word she sings" });
  const said = texts(svg), song = said.find((m) => m.t === "The Man");
  assert.ok(said.some((m) => m.t === "beaten by"));
  assert.ok(song.size > 40);
  for (const w of ["DRINKING", "WEARING"]) assert.ok(said.some((m) => m.t === w), w);
  assert.ok(!said.some((m) => m.t === "THE SONG, AND ITS ALBUM"), "and there is no list to head");
});

test("a clean sweep is gold: its number, its tape, and two lines of one thickness under its head", () => {
  const svg = card({ perfect: true, score: "10", stamp: "clean sweep" });
  const rule = /<path d="M[\d.]+ [\d.]+H[\d.]+M[\d.]+ [\d.]+H[\d.]+" fill="none" stroke="[^"]+" stroke-width="2"/;
  assert.match(svg, rule);
  assert.doesNotMatch(card(), rule);
  assert.notEqual(texts(svg).find((m) => m.t === "10" && m.size > 60).fill, DAY.ink);
});

/* ---------- What a page leaves behind ---------- */

test("each page keeps what it asked, and Only Here what it could have paid", () => {
  const kept = (id, p, paid = 1, bonusEndless = false) => lift(APP, ["pageKept", "signsKept", "bookletLine"], { bonusGame: { id }, bonusEndless,
    shortAlbum: (a) => a, albumInWords: (a) => (a === "Taylor Swift" ? "her debut album" : a) }).pageKept(p, paid);
  assert.deepEqual(kept("spot-the-slip", { fakeWord: "drinking" }), { slip: "drinking" });
  assert.deepEqual(kept("running-order", { track: 5, album: "Red" }), { asked: "track 5 on Red" });
  assert.deepEqual(kept("running-order", { track: 2, album: "Taylor Swift" }), { asked: "track 2 on her debut album" });
  assert.deepEqual(kept("the-capitals", { message: "Love and theft." }), { asked: "“Love and theft”" });
  const hand = { hand: [{ points: 1 }, { points: 5 }], optimal: [1] };
  assert.deepEqual(kept("only-here", hand, 1), { pts: 1, of: 5 });
  assert.deepEqual(kept("only-here", hand, 1, true), {}, "an endless page is worth one page");
  assert.equal(kept("so-many-signs", { first: { ids: [1, 2], kind: "S" } }, 2).story, true);
  assert.deepEqual(kept("word-cloud", {}), {});
});

test("Only Here's best is the same number on the shelf, on the card, and in the notebook", () => {
  const app = read("js/app.js"), one = (name) => new RegExp(`\\nfunction ${name}\\((.*?)\\) \\{ (.*?) \\}\\n`).exec(app);
  const net = one("bonusNet"), open = one("bonusOpenEnded"), text = one("bestOfText");
  const bestOfText = new Function("bonusMaxScore", `const bonusNet = (g) => { ${net[2]} }, bonusOpenEnded = (g) => { ${open[2]} }; return (g, best) => { ${text[2]} };`)(() => 50);
  assert.equal(bestOfText({ id: "only-here" }, 44), "44");
  assert.equal(bestOfText({ id: "word-cloud" }, 8), "8 / 50");
  // A best off a richer ten pages is not cut down to what this run's ten could pay, only to what the shelf cuts it to.
  assert.match(app, /bestOfText\(bonusGame, Math\.min\(rec\.best, bonusMaxScore\(bonusGame\)\)\)/);
  assert.match(app, /return Math\.min\(bonusRecord\(g\.id\)\.best, bonusMaxScore\(g\)\);/);
});

/* ---------- A clue on its own ---------- */

test("a clue asks and does not tell", () => {
  const { buildClueSVG: draw } = { buildClueSVG }, meta = { vars: DAY, pics: ['<path class="tint"/>', "<path/>", "<path/>"].map((svg) => ({ svg })), address: "swiftassociation.com/play/so-many-signs", signature: "Betty", footer: "November 17, 2026" };
  const svg = draw(meta, "");
  for (const signature of ["Betty", ""]) assert.ok(texts(draw({ ...meta, signature }, "")).some((m) => m.t === "play it at"), "the way to play is said as the bonus card says it");
  assert.equal((svg.match(/class="sign-mark"/g) || []).length, 3);
  assert.ok(texts(svg).some((m) => m.t === "Which Taylor Swift song is this?"));
  assert.ok(texts(svg).filter((m) => m.t.trim()).every((m) => m.size >= 17));
  assert.match(draw({ ...meta, story: true }, ""), /a song’s story, in pictures/);
  // Nothing the page hands it could say the answer.
  const wire = /function wireClueRow\(\)[\s\S]*?\n\}\n/.exec(read("js/app.js"))[0];
  assert.doesNotMatch(wire, /\.title|\.note|\.album/);
});

test("only a page that was got can be sent, and there is no row for a run that got none", () => {
  const html = (bonusLog, id = "so-many-signs", phone = false) => { const app = read("js/app.js"), pages = /const cluePages = (\(\) => .*);/.exec(app)[1];
    const env = { bonusGame: { id }, bonusLog, canSharePictures: () => phone, pictureButton: (id, verb, word) => `[${id}: ${verb} ${word}]` };
    env.cluePages = new Function("env", `with (env) { return ${pages}; }`)(env);
    return lift(APP, "clueRow", env).clueRow(); };
  assert.equal(html([{ ok: false, pics: [1, 2] }]), "");
  assert.equal(html([{ ok: true, pics: [1, 2] }], "redacted"), "");
  const one = html([{ ok: true, pics: [1, 2] }]);
  assert.match(one, /\[clueCopyBtn: Copy this clue\]<\/span>/, "one key, and no file to save");
  assert.match(html([{ ok: true, pics: [1, 2] }], undefined, true), /\[clueCopyBtn: Send this clue\]/);
  assert.doesNotMatch(one, /clueNext/, "nothing else to turn to");
  assert.match(html([{ ok: true, pics: [1, 2] }, { ok: true, pics: [3, 4] }]), /id="clueNext"/);
});
