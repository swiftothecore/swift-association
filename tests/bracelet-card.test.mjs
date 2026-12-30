// The picture of a finished run (js/braceletcard.js) and the page every picture is drawn on (js/pictureframe.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHALLENGES, CHALLENGE_SAID, DARK_SAID, ALBUM_COLORS } from "../js/config.js";
import { buildBraceletSVG } from "../js/bracelet.js";
import { songSwipe, contrast } from "../js/songswipe.js";

// A ruler that knows only that type is wider than the hand.
globalThis.document ??= { documentElement: {}, querySelector: () => null, createElement: () => ({ getContext: () => ({ font: "", measureText(text) {
  const px = parseFloat(/([\d.]+)px/.exec(this.font)[1]), width = Array.from(String(text)).length * px * (/Courier/.test(this.font) ? 0.6 : 0.42);
  return { width, actualBoundingBoxAscent: px * 0.7, actualBoundingBoxDescent: 0, actualBoundingBoxLeft: 0, actualBoundingBoxRight: width };
} }) }) };
const { buildCardSVG } = await import("../js/braceletcard.js");
const F = await import("../js/pictureframe.js");

const read = (file) => readFileSync(new URL("../" + file, import.meta.url), "utf8"), app = read("js/app.js");
const DAY = { ink: "#2b2722", inkSoft: "#6f675a", paper: "#f5efe1", paperEdge: "#efe7d4", bead: "#c8951f", margin: "#b55", rule: "#ddd" };
const card = (over = {}) => buildCardSVG({ vars: DAY, title: "Classic Game", says: ["13 words. A Taylor Swift song for each."], signature: "Betty",
  braceletMarkup: '<svg viewBox="0 0 520 132"></svg>', headline: [{ v: "9/13", l: "songs named" }], stats: [], footer: "September 6, 2026", ...over }, "");
const texts = (svg) => [...svg.matchAll(/<text ([^>]*)>(.*?)<\/text>/g)].map(([, at, words]) => ({ words: words.replace(/<[^>]*>/g, ""), size: +/font-size="([\d.]+)"/.exec(at)[1], x: +/x="([-\d.]+)"/.exec(at)[1], y: +/ y="([-\d.]+)"/.exec(at)[1] }));
const SIX = [["12:34", "time taken"], ["Easy", "difficulty"], ["74/77", "songs named"], ["+12", "verse bonus"], ["7", "pages hinted"], ["31", "old best"]].map(([v, l]) => ({ v, l }));

test("six facts keep every value over its own word, in two rows", () => {
  const svg = card({ stats: SIX }), all = texts(svg), at = (words) => all.find((t) => t.words === words);
  for (const { v, l } of SIX) assert.equal(at(v).x, at(l).x, l);
  assert.equal(new Set(SIX.map(({ l }) => at(l).y)).size, 2);
  assert.doesNotMatch(svg, /undefined|NaN/);
});

test("nothing on a picture is set too small to be read in a message", () => {
  for (const over of [{}, { stats: SIX }, { dailyDate: "September 6, 2026" }, { dark: true, shelf: "Challenges", verdict: { won: true, dark: true }, star: "<svg></svg>", story: "CLEAN COPY" }, { signature: "", address: "swiftassociation.com/?challenge=choose-your-path", lead: "try it at" }])
    for (const t of texts(card(over))) assert.ok(t.size >= F.TYPE, `${t.words} is ${t.size}`);
});

test("a perfect run is ruled off twice, both lines alike, and its number keeps the gold it has on the page", () => {
  const twice = /<path d="M[\d.]+ ([\d.]+)H[\d.]+M[\d.]+ ([\d.]+)H[\d.]+" fill="none" stroke="[^"]+" stroke-width="2"/, svg = card({ perfect: true, headline: [{ v: "13/13", l: "every song named" }] });
  assert.match(svg, twice, "one path and one width, so neither can come out the heavier");
  assert.doesNotMatch(card(), twice);
  assert.equal(F.inks({ vars: DAY }).gold, "#a97a14");
  assert.equal(F.inks({ vars: DAY, night: true }).gold, "#e9c25a");
  assert.match(svg, /fill="#a97a14">13/);
});

test("the foot always has the way to the game, once, beside any name the notebook takes", () => {
  for (const signature of ["", "Al", "Wilhelmina Fairchild"]) for (const address of [undefined, "swiftassociation.com/?challenge=confidence-wager"]) {
    const { svg } = F.pageFoot({ vars: DAY, signature }, 400, { over: "September 26, 2026", address, lead: address && "try it at" }), said = texts(svg).map((t) => t.words);
    assert.equal(said.filter((w) => w === (address || F.ADDRESS)).length, 1, said.join(" | "));
    assert.ok(said.includes("September 26, 2026") && (!signature || said.includes(signature)), said.join(" | "));
  }
});

test("what each game and each challenge asked fits its line, whole", () => {
  for (const c of CHALLENGES) for (const line of [CHALLENGE_SAID[c.id], ...(c.hard ? [DARK_SAID[c.id] || c.hard.offer] : [])]) {
    assert.ok(line, c.id);
    assert.ok(line.length <= 62, `${c.id}: ${line.length} letters`);
  }
});

test("the dark side's label is level with the middle of the capitals beside it", () => {
  const svg = card({ dark: true, title: "Vanishing Word" }), box = /<rect x="[\d.]+" y="([\d.]+)" width="[\d.]+" height="30"/.exec(svg), name = texts(svg).find((t) => t.words === "Vanishing Word");
  assert.ok(Math.abs(+box[1] + 15 - (name.y - name.size * 0.35)) < 0.1);
});

// The picture works on the strand's own markup, so a change to a miss in js/bracelet.js has to be seen here.
test("a strand leaves its page's shadow behind, and by day a miss is inked so it holds its place on the paper", () => {
  const strand = buildBraceletSVG([true, false], 0, -1, ["Red", null], {}), day = card({ braceletMarkup: strand }), night = card({ braceletMarkup: strand, night: true });
  assert.match(strand, /feDropShadow/);
  for (const svg of [day, night]) assert.doesNotMatch(svg.slice(svg.indexOf('viewBox="0 0 520')), /feDropShadow/, "Safari washes a see-through bead out under it");
  assert.match(strand, /fill="#fff" fill-opacity="0.26"/);
  assert.doesNotMatch(day, /fill="#fff" fill-opacity="0.26"/);
});

test("a highlighter is the album's color, or the title's own where a title names one, and the writing reads over it", () => {
  const over = (rgba, paper) => { const [r, g, b, a] = rgba.match(/[\d.]+/g).map(Number); return [r, g, b].map((v, i) => v * a + paper[i] * (1 - a)); };
  for (const title of ["All Too Well", "Maroon", "Lavender Haze", "Red", "The Black Dog"]) for (const hex of Object.values(ALBUM_COLORS).filter((c) => /^#\w{6}$/.test(c))) {
    const [day, night] = songSwipe(title, hex);
    assert.ok(contrast(over(day, [245, 239, 225]), [43, 39, 34]) >= 4.5, `${title} ${hex} by day`);
    assert.ok(contrast(over(night, [42, 36, 27]), [236, 229, 214]) >= 4.5, `${title} ${hex} at night`);
  }
  assert.notDeepEqual(songSwipe("Maroon", "#33447a"), songSwipe("Anti-Hero", "#33447a"));
  assert.deepEqual(songSwipe("Maroon", "#33447a"), songSwipe("Maroon", "#aa0000"), "maroon is maroon wherever it is filed");
  assert.match(app, /--swipe-day:\$\{byDay\}/, "the results page asks the same table");
});

test("the app supplies difficulty and an explicit hint count to keepsakes", () => {
  const cardMeta = app.match(/function buildCardMeta\(\)[\s\S]*?\n}\n/);
  assert.ok(cardMeta, "could not locate buildCardMeta");
  assert.match(cardMeta[0], /currentMode\.label, l: "difficulty"/);
  assert.match(cardMeta[0], /String\(helped\), l: helped === 0 \? "hints used" : helped === 1 \? "page hinted" : "pages hinted"/);
  assert.match(cardMeta[0], /stats: stats\.slice\(0, 6\)/);
});
