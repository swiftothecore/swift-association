// The two pictures that are not of a run: the searcher's count of a word (search/wordpicture.js) and the closed cover (js/coverpicture.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
globalThis.window ??= {};   // js/stickercover.js, whose foil the cover shares, hangs its tools on it
globalThis.document ??= { documentElement: {}, querySelector: () => null, getElementById: () => null, createElement: () => ({ getContext: () => ({ font: "", measureText(text) {
  const width = String(text).length * parseFloat(this.font.match(/([\d.]+)px/)?.[1] || 16) * 0.45;
  return { width, actualBoundingBoxRight: width };
} }) }) };
const { mayPrint, wordRows, wordSays, wordSVG } = await import("../search/wordpicture.js");
const { coverSVG, lamp } = await import("../js/coverpicture.js");
const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("a word, a few words, or a title may be printed, and nothing long enough to be a lyric", () => {
  const titles = new Set(["love story", "look what you made me do"]), lines = () => new Set(["one two three"]);
  for (const terms of [["love"], ["love story"], ["Look What You Made Me Do"], ["new york"], ["rain", "night"]]) assert.ok(mayPrint(terms, titles, lines), terms.join());
  for (const terms of [["one two three"], ["One two, three!"], ["any four words here"], ["a", "whole", "line", "in", "chips"]]) assert.ok(!mayPrint(terms, titles, lines), terms.join());
});

test("the sentence says what was counted, filters and all", () => {
  const says = (more) => wordSays({ terms: ["rain"], mode: "stem", songs: 1, lines: 2, ...more });
  assert.equal(says().words, "Taylor Swift sings “rain” in 1 song and 2 lines.");
  assert.equal(says({ section: "Bridge", pos: "end" }).lead, "In the bridge, Taylor Swift ends lines with");
  assert.equal(says({ section: "(intro)", mode: "contains" }).lead, "In the intro, Taylor Swift sings words containing");
  assert.equal(says({ mode: "exact" }).how, "Counts “rain” and no other forms.");
  assert.equal(says({ terms: ["love story"] }).how, "Counts “love story” in any form.");
  assert.match(says({ terms: ["rain", "night", "car"] }).words, /sings, in the same line, “rain”, “night”, and “car” in/);
});

test("a rare word has its songs by name, and a common one the four albums that sing it most", () => {
  const order = (al) => ["Fearless", "Red", "Lover", "folklore", "evermore"].indexOf(al), g = (title, album, n) => ({ title, album, n });
  const rare = wordRows([g("One", "Red", 2), g("Two", "Fearless", 1)], order);
  assert.deepEqual([rare.bar.map((a) => a.name), rare.rows.map((r) => [r.name, r.under, r.n]), rare.more], [["Fearless", "Red"], [["One", "Red", 2], ["Two", "Fearless", 1]], ""]);
  const common = wordRows([g("a", "Red", 2), g("b", "Red", 3), g("c", "Lover", 9), g("d", "folklore", 1), g("e", "evermore", 4), g("f", "Fearless", 7)], order);
  assert.deepEqual([common.rows.map((r) => [r.name, r.n]), common.more], [[["Lover", 9], ["Fearless", 7], ["Red", 5], ["evermore", 4]], "and 1 more album"]);
});

const look = { vars: { ink: "#2b2722", inkSoft: "#5b5448", paper: "#f5efe1", rule: "#ddd", margin: "#b23a3a" }, mark: { ink: "#5a3f1e", trim: "#a9791f" }, highlighter: "#f7c948", signature: "", heartHands: "" };
test("the searcher's picture has the word, the counts, and the way there, and every row's color", () => {
  const svg = wordSVG(look, { shown: "rain & snow", lead: "Taylor Swift sings", found: "in 1 song and 2 lines", how: "Counts it.", more: "", bar: [{ name: "Red", n: 2, color: "#a02020" }], rows: [{ name: "All Too Well", under: "Red", n: 2, color: "#a02020" }] });
  for (const said of ["rain &amp; snow", "in 1 song and 2 lines", "All Too Well", "2 lines", "swiftassociation.com/search", 'fill="#a02020"']) assert.ok(svg.includes(said), said);
  assert.ok(!svg.includes("wordBar"), "one album needs no bar");
});

// The page's half: the buttons under the count, lifted out of search.js.
function keys({ phone = false, copyPng = async (draw) => { await draw(); }, share = "shared", draw = async () => "png" } = {}) {
  const src = read("search/search.js"), from = src.indexOf("async function takePicture("), got = { said: [], saved: [], sheet: [], drawn: 0, timers: [] };
  const label = { innerHTML: "copy<span> picture</span>", set textContent(t) { this.innerHTML = t; } }, attrs = {};
  const btn = { querySelector: () => label, getAttribute: (k) => attrs[k], setAttribute: (k, v) => { attrs[k] = v; } };
  const env = vm.createContext({ wordFound: {}, pictureAtWork: null, console: { warn() {} }, onTouch: () => phone, copyPng, sayPicture: (w) => got.said.push(w), setTimeout: (fn) => got.timers.push(fn), Promise,
    wordPicture: () => ({ filename: "love.png", words: "words", draw: () => { got.drawn++; return draw(); } }), downloadPng: async (d, name) => { await d(); got.saved.push(name); }, sharePicture: async (...a) => { got.sheet.push(a); return share; } });
  vm.runInContext(src.slice(from, src.indexOf("\n}\n", from) + 2), env);
  return { got, label, attrs, press: (how) => env.takePicture(btn, how) };
}
test("the searcher's buttons copy, share, or save, and say so once", async () => {
  const copy = keys();
  await Promise.all([copy.press("copy"), copy.press("copy")]);
  assert.deepEqual([copy.got.said, copy.got.drawn, copy.label.innerHTML], [["Picture copied."], 1, "picture copied!"]);
  copy.got.timers.at(-1)();
  assert.deepEqual([copy.label.innerHTML, copy.attrs["aria-disabled"]], ["copy<span> picture</span>", "false"]);
  const phone = keys({ phone: true });
  await phone.press("share");
  assert.deepEqual([phone.got.sheet, phone.got.said], [[["png", "love.png", "words"]], ["Picture shared."]]);
  const shut = keys({ phone: true, share: "cancelled" });
  await shut.press("share");
  assert.deepEqual([shut.got.said, shut.got.saved, shut.label.innerHTML], [[], [], "copy<span> picture</span>"]);
});
test("a copy that is refused is saved instead, and a picture that will not draw says so", async () => {
  const refused = keys({ copyPng: async () => { throw new Error("no"); } });
  await refused.press("copy");
  assert.deepEqual([refused.got.saved, refused.label.innerHTML], [["love.png"], "saved it instead"]);
  const broken = keys({ draw: async () => { throw new Error("no"); } });
  await broken.press("save");
  assert.deepEqual([broken.label.innerHTML, broken.got.saved], ["couldn’t save it", []]);
  assert.match(broken.got.said[0], /wouldn’t save/);
});

const cover = { w: 660, h: 722, plate: { x: 120, y: 260, w: 360, h: 176 }, ribbonX: 459, elasticX: 561, silk: "#304e82", kicker: { y: 22, h: 11, text: "betty & co's notebook", size: 10, track: 2.5, ink: "#544b3f" },
  title: { y: 39, h: 90, size: 44, ink: "#43301a", gold: "#8a5e00", room: 308 }, sub: { y: 141, h: 13, size: 11 }, star: { d: "M1 1L2 2Z", ink: "#8a5e00" }, holo: false,
  stickers: [{ x: 10, y: 20, size: 64, rot: 4, art: '<svg viewBox="0 0 100 100"><path fill="#a02020" d="M0 0H9"/></svg>' }] };
test("the cover's picture wears the notebook's own name, silk, and stickers", () => {
  const day = coverSVG(look, cover), night = coverSVG({ ...look, night: true }, cover);
  for (const said of ["BETTY &amp; CO", "swiftassociation.com", "#304e82", 'translate(10 20)', 'fill="#a02020"']) assert.ok(day.includes(said), said);
  assert.ok(!night.includes('fill="#a02020"') && !night.includes("#c9ae7e"), "dimmed at night");
  assert.equal((coverSVG(look, { ...cover, stickers: [] }).match(/url\(#cut\)/g) || []).length, 0);
});
test("a dimmed color is the page's filter worked out, and nothing but a color is touched", () => {
  assert.equal(lamp('fill="#fff" href="#abc123x" d="M0 0"', [0.5, 1]), 'fill="#808080" href="#abc123x" d="M0 0"');
  assert.equal(lamp('fill="rgba(200, 100, 0, .3)"', [0.5, 1]), 'fill="rgba(100,50,0, .3)"');
});

test("the drawing of the cover is in step with the page's", () => {
  const css = read("styles.css"), js = read("js/coverpicture.js");
  for (const color of ["#c9ae7e", "#bb9c69", "#a2824f", "#5b4324", "#795c36", "#83663d", "#6a5029", "#4e3a1e", "#4b423b", "#2b2622", "#141210", "#332d28", "#8b6535", "#6d4c26", "#4d3416", "#f8f2e4", "#eadfc7"])
    assert.ok(css.includes(color) && js.includes(color), color);
  assert.match(css, /\.nb-cover-elastic \{ filter: brightness\(0\.62\) saturate\(0\.9\); \}/);
  assert.match(css, /\.nb-cover-plate \{ filter: brightness\(0\.76\); \}/);
  assert.match(css, /\.cover-sticker \{ filter: brightness\(0\.72\) saturate\(0\.94\); \}/);
  const cut = /<feMorphology[^>]*\/>\s*<feGaussianBlur[^>]*\/>/, flat = (s) => s.match(cut)[0].replace(/\s+</g, "<");
  assert.equal(flat(js), flat(read("index.html").split('<filter id="stickCut"')[1]));
});

test("the tag on the shut cover is there only when a sticker is, and goes when the cover does", () => {
  const app = read("js/app.js"), cut = (name) => app.slice(app.indexOf(`function ${name}(`), app.indexOf("\n}\n", app.indexOf(`function ${name}(`)) + 2);
  const word = { textContent: "copy" }, tag = { hidden: true, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, removeAttribute(k) { delete this.attrs[k]; }, addEventListener() {} };
  let stuck = null, offered = 0, phone = false;
  const env = vm.createContext({ $: () => tag, document: { querySelector: () => ({ querySelector: () => stuck }) }, keepsakeLabel: () => word, canSharePictures: () => phone, offerPicture: () => { offered++; } });
  vm.runInContext(app.match(/const COVER_TAG_SAYS = .*/)[0] + "\n" + cut("dressCoverPicture"), env);
  env.dressCoverPicture();
  assert.equal(tag.hidden, true, "a bare cover is everybody's");
  stuck = {};
  env.dressCoverPicture();
  assert.deepEqual([tag.hidden, offered, word.textContent], [false, 1, "copy"], "tied on once");
  for (const [text, says] of [["Copying…", "…"], ["Copied", "copied"], ["Couldn’t save", "failed"]]) { tag.wordKey(text); assert.equal(word.textContent, says); }
  phone = true; tag.wordKey = null;
  env.dressCoverPicture();
  assert.deepEqual([word.textContent, tag.attrs["aria-label"]], ["share", "Share a picture of the cover"]);
  assert.match(cut("endCoverAdmire"), /coverPictureTab"\)\.hidden = true/);
});
test("both pictures are kept for a page with no signal, and fetch their parts from the site's root", () => {
  const sw = read("sw.js"), frame = read("js/pictureframe.js");
  for (const file of ["js/coverpicture.js", "js/hearthands.js", "js/pictureframe.js", "js/tapeprints.js", "js/inkedge.js", "js/share.js", "search/wordpicture.js", "textures/oak-phone.webp"]) assert.ok(sw.includes(`"${file}"`), file);
  assert.equal((frame.match(/fetch\(/g) || []).length, (frame.match(/fetch\(new URL\([^)]*import\.meta\.url\)/g) || []).length);
});
