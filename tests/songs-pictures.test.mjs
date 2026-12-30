// The pictures of what was named: the setlist, the album quilt, the home album, and the word scarf.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { STUDIO_ALBUMS } from "../js/config.js";
import { quiltStarred } from "../js/quilt.js";
import { scarfSVG, scarfSwatch } from "../js/scarf.js";

// A ruler that knows only that type is wider than the hand.
globalThis.document ??= { documentElement: {}, querySelector: () => null, createElement: () => ({ getContext: () => ({ font: "", measureText(text) {
  const px = parseFloat(/([\d.]+)px/.exec(this.font)[1]), width = Array.from(String(text)).length * px * (/Courier/.test(this.font) ? 0.6 : 0.42);
  return { width, actualBoundingBoxAscent: px * 0.7, actualBoundingBoxDescent: 0, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width };
} }) }) };
const { buildSetlistSVG } = await import("../js/setlistcard.js");
const { buildQuiltSVG } = await import("../js/quiltcard.js");
const { buildHomeSVG } = await import("../js/homecard.js");
const { buildScarfSVG } = await import("../js/scarfcard.js");
const F = await import("../js/pictureframe.js");

const APP = "../../js/app.js", app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
const DAY = { ink: "#2b2722", inkSoft: "#6f675a", paper: "#f5efe1", paperEdge: "#efe7d4", bead: "#c8951f", margin: "#b55", rule: "#ddd" }, LOOK = { vars: DAY, signature: "Betty" };
const texts = (svg) => [...svg.matchAll(/<text ([^>]*)>(.*?)<\/text>/g)].map(([, at, words]) => ({ words: words.replace(/<[^>]*>/g, ""), size: +/font-size="([\d.]+)"/.exec(at)[1], y: +/ y="([-\d.]+)"/.exec(at)[1] }));
const readable = (svg) => { for (const t of texts(svg)) assert.ok(t.size >= F.TYPE, `${t.words} is ${t.size}`); assert.doesNotMatch(svg, /undefined|NaN/); };
const row = (song, over = {}) => ({ word: "love", song, miss: false, crossed: false, plain: false, bead: "<svg></svg>", ...over });
const list = (over = {}) => buildSetlistSVG({ ...LOOK, shelf: ["Classic Game · Normal", "Classic Game"], says: ["13 words. A Taylor Swift song for each."], gave: "the song I gave", pages: "", cross: "<svg></svg>",
  count: { v: 1, of: 1, label: "song named" }, over: "November 17, 2026", rows: [row("Red")], ...over }, "");

test("a setlist never cuts a name: a long one takes a second line, and a page's songs part between names", () => {
  const long = "We Are Never Ever Getting Back Together And Some More Of It Besides", three = "All Too Well (10 Minute Version) + Love Story + 22";
  for (const song of [long, three]) {
    const svg = list({ rows: [row(song), row("august")] }), said = texts(svg).map((t) => t.words);
    assert.doesNotMatch(svg, /…/);
    const from = said.findIndex((w) => song.startsWith(w) && w.length > 3);
    assert.equal(said.slice(from, said.indexOf("love", from)).join(" "), song);
  }
  assert.ok(texts(list({ rows: [row(three)] })).some((t) => t.words === "+ Love Story + 22"));
});

test("a list's titles are all one size, and so are its words, however long one of them is", () => {
  const sizes = (svg, words) => [...new Set(texts(svg).filter((t) => words.includes(t.words)).map((t) => t.size))];
  const songs = ["Red", "This Is Why We Can't Have Nice Things", "August"], words = ["love", "rollercoaster", "cobblestones"];
  const svg = list({ rows: songs.map((song, i) => row(song, { word: words[i], crossed: true })) });
  assert.equal(sizes(svg, songs).length, 1);
  assert.deepEqual(sizes(svg, words), [20]);
  const at = (said) => +new RegExp(` x="([-\\d.]+)"[^>]*>${said}</text>`).exec(svg)[1];
  assert.ok(at("the song I gave") - at("rollercoaster") >= 13 * 12 + 40, "with the red cross's room kept between them");
  const three = ["Our Song + Fearless + Mine", "Tim McGraw + Teardrops On My Guitar + Mary's Song (Oh My My My)"].map((song) => row(song)), hands = texts(list({ rows: three })).filter((t) => / \+ /.test(t.words));
  assert.equal(new Set(hands.map((t) => t.size)).size, 1);
});

test("a challenge's list says how it came out, and One Of A Kind's names the song it was all for", () => {
  const said = (over) => texts(list({ address: "swiftassociation.com/dare/one-of-a-kind", lead: "try it at", star: "<svg></svg>", ...over })).map((t) => t.words);
  assert.ok(!said({}).includes("CHALLENGE"));
  const lost = said({ verdict: { won: false, say: "not this time", why: "" }, needed: "20 needed" });
  assert.ok(lost.includes("not this time") && lost.includes("20 needed"));
  assert.ok(!said({ verdict: { won: false, say: "not this time", why: "a miss on page 4 ended it" }, needed: "9 needed" }).includes("9 needed"), "why it ended, where there is a reason");
  const long = said({ verdict: { won: false, say: "not this time", why: "“rollercoaster” was real, and flagged on page 13" } });
  assert.ok(long.includes("“rollercoaster” was real,") && long.includes("and flagged on page 13"), "a long reason takes a second line and stays on the paper");
  const won = said({ verdict: { won: true, dark: false }, needed: "9 needed" });
  assert.ok(won.includes("DEFEATED") && !won.includes("9 needed"));
  const hunted = { v: "Lavender Haze", l: "never found", over: "the one song to find", song: "lost" };
  for (const words of ["not this time", "the one song to find", "Lavender Haze", "never found"]) assert.ok(said({ verdict: { won: false, say: "not this time", why: "" }, hunted }).includes(words), words);
});

test("a list is scored, and called won or lost, as the run's own picture is", () => {
  const el = { textContent: "", children: [] };
  const meta = (card, results) => lift(APP, "setlistMeta", { gameType: "challenge", finishedStrand: { results }, currentMode: {}, pictureLook: () => ({ vars: {} }), $: (id) => (id === "recapPages" ? { children: [] } : el), multiRuleActive: () => false, impostorRuleActive: () => false,
    cardSays: () => [], verdictMark: () => "", XMLSerializer: class {}, missesInked: String, buildCardMeta: () => ({ title: "x", stats: [], filename: "swift-x.png", ...card }) }).setlistMeta();
  const verdict = { won: false, say: "not this time" };
  const press = meta({ headline: [{ v: "0", l: "beads banked" }], stats: [{ v: "20", l: "needed" }], verdict }, [true, false]);
  assert.deepEqual([press.count, press.needed, press.verdict], [{ v: "0", of: undefined, label: "beads banked" }, "20 needed", verdict]);
  assert.deepEqual(meta({ headline: [{ v: "1/2", l: "pages cleared" }], verdict }, [true, false]).count, { v: 1, of: 2, label: "songs named" });
  assert.equal(meta({ headline: [{ v: "3", l: "answers from", name: "The Tortured Poets Department" }], verdict }, [true, false]).count.label, "answers from one album");
  const hunt = meta({ headline: [{ v: "Lavender Haze", l: "never found", song: "lost" }], verdict }, [true, true]);
  assert.deepEqual([hunt.count.v, hunt.hunted.v], [2, "Lavender Haze"]);
});

test("no line of the page runs through a row, however tall the rows are", () => {
  const svg = list({ rows: [row("Red"), row("All Too Well (10 Minute Version) + You'll Always Find Your Way Back Home + Forever & Always (Piano Version)"), row("22")] });
  const lines = [...svg.matchAll(/<path d="M0 (\d+)H760"/g)].map((m) => +m[1]);
  for (const t of texts(svg).filter((t) => t.y > 250)) for (const y of lines) assert.ok(y > t.y || y < t.y - t.size * 0.5, `${t.words} at ${t.y} and a line at ${y}`);
});

test("a page of several words has a wider column for them, and its row is only as tall as its writing", () => {
  const at = (svg, words) => +new RegExp(` x="([-\\d.]+)"[^>]*>${words}</text>`).exec(svg)[1], rules = (svg) => [...svg.matchAll(/<path d="M0 (\d+)H760"/g)].map((m) => +m[1]);
  const one = list({ rows: [row("Red"), row("22")] }), two = list({ rows: [row("Red", { word: "thousand + sound + street" }), row("22")] });
  assert.match(two, />the words<\/text>/);
  assert.match(one, />the word<\/text>/);
  assert.ok(at(two, "the song I gave") > at(one, "the song I gave") + 40);
  assert.equal(rules(two)[4] - rules(two)[3], 44 + 23, "one more line of type, and not one more line by hand");
});

test("a challenge's list says where to try it, clear of the page's lines", () => {
  for (const signature of ["Betty", ""]) {
    const svg = list({ signature, address: "swiftassociation.com/dare/name-three", lead: "try it at" }), said = texts(svg), lines = [...svg.matchAll(/<path d="M0 (\d+)H760"/g)].map((m) => +m[1]);
    for (const words of ["swiftassociation.com/dare/name-three", "November 17, 2026"]) {
      const { y } = said.find((t) => t.words === words);
      assert.ok(lines.every((l) => l > y || l < y - 11), `${words} at ${y} is struck by a line`);
    }
  }
});

test("a long title beside a big count takes two lines on the home album's slip, not three", () => {
  const title = "We Are Never Ever Getting Back Together", svg = buildHomeSVG({ ...LOOK, says: ["x"], count: { v: "4,312", label: "right answers" }, sleeve: '<svg viewBox="0 0 160 104"></svg>', dropDefs: "",
    songs: [title, "22", "Red"].map((t) => ({ title: t, count: 60, ink: "#123456" })), drops: [], found: 1, foundSays: "of 289", over: "x" }, "");
  const lines = [...svg.matchAll(/<text [^>]*fill="#123456"[^>]*>(.*?)<\/text>/g)].map((m) => m[1]);
  assert.deepEqual([lines.length, lines.slice(0, 2).join(" ")], [4, title]);
});

test("every one of the three pictures is readable, and a perfect one has the gold", () => {
  const quilt = (over) => buildQuiltSVG({ ...LOOK, title: "My album quilt", says: ["one line", "and another"], quilt: '<svg viewBox="-1 -1 638 624"></svg>', count: { v: 10, of: 12, label: "sewn in, 5 in gold" }, last: "", over: "November 17, 2026", ...over }, "");
  const home = buildHomeSVG({ ...LOOK, says: ["The album I’ve answered with the most."], count: { v: "4,312", label: "right answers" }, sleeve: '<svg viewBox="0 0 160 104"></svg>', dropDefs: "",
    songs: ["We Are Never Ever Getting Back Together", "22", "Red"].map((title) => ({ title, count: 1200, ink: "#333" })), drops: STUDIO_ALBUMS.map((name) => ({ art: '<svg viewBox="0 0 76 66"></svg>', name: "Taylor Swift", got: "5/16" })), found: 125, foundSays: "of 289 Taylor Swift songs named so far", over: "November 17, 2026" }, "");
  [list(), list({ perfect: true }), quilt(), quilt({ last: "The Tortured Poets Department was the last one: 13/13 on Hard." }), home].forEach(readable);
  // The sleeve says which album it is, so the page's own writing does not.
  assert.equal(texts(home)[3].words, "My home album");
  assert.match(app, /says: \["The album I’ve answered with the most\."\]/);
  const gold = F.inks(LOOK).gold;
  assert.ok(list({ perfect: true }).includes(gold) && !list().includes(gold));
  assert.ok(quilt({ perfect: true }).includes(gold) && !quilt().includes(gold));
});

test("a Daily's list is a picture from the next day, and never on its own", () => {
  const put = [], env = { gameType: "daily", dailyRunDate: "2026-12-30", todayKey: () => "2026-12-30", pictureButtons: () => "<buttons>", offerPicture: (...a) => put.push(a) };
  env.setlistWaits = new Function("env", `with (env) { return ${/const setlistWaits = (.*);/.exec(app)[1]}; }`)(env);
  const { offerSetlist } = lift(APP, ["offerSetlist"], env), draw = (song = true) => { let html = ""; offerSetlist({ querySelector: () => song || null, insertAdjacentHTML: (_, h) => { html = h; } }); return html; };
  assert.match(draw(), /Tomorrow this list can be a picture/);
  assert.equal(put.length, 0);
  env.todayKey = () => "2026-12-31";
  assert.match(draw(), /<buttons>/);
  assert.equal(put.length, 1);
  assert.equal(draw(false), "", "a list with no songs on it has nothing to give");
});

const quiltOf = (rows, done) => {
  const drawn = {}, env = { STUDIO_ALBUMS, quiltEntry: (a) => rows[a] || { id: a, best: 0, played: false }, quiltStarred, ALBUM_FOCUS_TARGET: 9, TOTAL_ROUNDS: 13, SITE_URL: "https://swiftassociation.com", countWord: (n) => (n === 12 ? "twelve" : String(n)),
    pictureLook: () => ({}), pictureDate: () => "2026-11-17", pictureDay: (d) => d, liftDrawing: () => "", quiltSVG: () => "", pictureFile: (...p) => p.filter(Boolean).join("-"), yourTurn: (said, link) => `${said} ${link}`,
    lastAlbum: (a) => (a === "Taylor Swift" ? "Her debut album" : a), renderQuiltPng: (m) => Object.assign(drawn, m) };
  const took = lift(APP, ["takeQuilt"], env).takeQuilt(done);
  took?.draw();
  return took && { ...took, ...drawn };
};
const sewn = (best) => ({ best, played: true, beaten: best >= 9, perfect: best === 13 }), all = (best) => Object.fromEntries(STUDIO_ALBUMS.map((a) => [a, { id: a, ...sewn(best) }]));

test("a quilt says how far along it is, and there is none before an album is played", () => {
  assert.equal(quiltOf({}), null);
  const one = quiltOf({ Red: sewn(5) }), some = quiltOf({ Red: sewn(13), Lover: sewn(9), "1989": { best: 12, played: true } });
  assert.deepEqual([one.title, one.count.v, one.count.label], ["My album quilt", 1, "started"]);
  assert.deepEqual([some.count.v, some.count.label, some.says[1].includes("With hints")], [2, "sewn in, 1 in gold", true]);
  assert.deepEqual([quiltOf(all(10)).title, quiltOf(all(13)).title, quiltOf(all(13)).perfect], ["The quilt is finished", "All twelve in gold", true]);
});

test("the run that finished the quilt hands the quilt over, and says which album was last", () => {
  const quilt = Object.values(all(10)), last = quiltOf({}, { quilt, album: "Taylor Swift", score: 10, level: "Normal" });
  assert.equal(last.last, "Her debut album was the last one: 10/13 on Normal.");
  const env = { gameType: "album", quiltDone: { quilt }, dailyResultIsSealed: () => false, $: () => ({ innerHTML: "<svg>" }), takeQuilt: (done) => ({ noun: "quilt", done }), setDone: () => (env.gameType === "album" ? "quilt" : ""), buildCardMeta: () => ({ filename: "x" }), runWords: () => "" };
  const { runPicture } = lift(APP, ["runPicture"], env);
  assert.equal(runPicture().noun, "quilt");
  env.gameType = "classic";
  assert.equal(runPicture().noun, "bracelet");
  assert.match(app, /quiltDone = null;\n  if \(lastSewn \|\| lastGold\)/, "the next album run starts without it");
});

const scarfOf = (filed, gold, of = 858) => {
  const drawn = {}, env = { SITE_URL: "https://swiftassociation.com", liftDrawing: (svg) => svg, scarfSVG, scarfSwatch, sheetMeta: (more) => ({ ...LOOK, footer: "November 17, 2026", ...more }), pictureDate: () => "2026-11-17",
    pictureFile: (...p) => p.join("-"), renderScarfPng: (m) => Object.assign(drawn, m) };
  const took = lift(APP, "scarfPicture", env).scarfPicture(Array.from({ length: of }, (_, i) => (i < gold ? 1 : i < filed ? 0.2 : 0)));
  took.draw();
  return { ...took, svg: buildScarfSVG(drawn, "") };
};
test("a scarf's picture counts the words on it, and leaves out a kind there is none of", () => {
  const some = scarfOf(379, 44), said = texts(some.svg).map((t) => t.words), gold = F.inks(LOOK).gold;
  readable(some.svg);
  for (const words of ["My word scarf", "379", "/ 858", "44", "335", "479", "every song found", "some songs found", "still to come"]) assert.ok(said.includes(words), words);
  assert.equal(some.words, "I’ve answered 379 of the 858 words in this Taylor Swift game, and every one is a stitch in my scarf. Start yours: https://swiftassociation.com");
  const all = scarfOf(858, 200), full = texts(all.svg).map((t) => t.words);
  assert.ok(!full.includes("still to come"));
  assert.match(all.words, /^I’ve answered all 858 words/);
  const done = scarfOf(858, 858);
  readable(done.svg);
  assert.ok(!texts(done.svg).some((t) => t.words === "some songs found"));
  assert.match(done.svg, new RegExp(`fill="${gold}"[^>]*>858<`));
  assert.doesNotMatch(done.svg, /NaN/);
});
test("the scarf in the picture closes at its end", () => {
  assert.equal(JSON.parse(readFileSync(new URL("../data/words.json", import.meta.url), "utf8")).length % 22, 0);
});
