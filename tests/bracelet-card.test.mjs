// The picture of a finished run (js/braceletcard.js) and the page every picture is drawn on (js/pictureframe.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHALLENGES, CHALLENGE_SAID, DARK_SAID, ALBUM_COLORS } from "../js/config.js";
import { buildBraceletSVG, braceletLayout } from "../js/bracelet.js";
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

test("the words before a challenge's address stand right beside it, signed or not", () => {
  for (const signature of ["", "Al"]) {
    const { svg } = F.pageFoot({ vars: DAY, signature }, 400, { address: "swiftassociation.com/dare/the-1", lead: "try it at" });
    const at = (words) => new RegExp(`<text x="([\\d.]+)" y="([\\d.]+)" text-anchor="end"[^>]*>${words}<`).exec(svg).slice(1).map(Number);
    const [lead, y] = at("try it at"), [address, under] = at("swiftassociation.com/dare/the-1");
    assert.equal(y, under);
    assert.ok(Math.abs(address - F.measureText("swiftassociation.com/dare/the-1", F.typeFont(20, true)) - lead - 12) < 2, `${lead} to ${address}`);
  }
});

test("a run without an end counts what it took: songs, or lines on Lyricist", () => {
  const meta = app.match(/function buildCardMeta\(\)[\s\S]*?\n}\n/)[0];
  assert.equal(meta.split('v: correct + "/" + roundResults.length, l: `${what}s ${done}`').length, 3, "Infinite, and an endless Custom run");
});

test("what each game and each challenge asked fits its line, whole", () => {
  for (const c of CHALLENGES) for (const line of [CHALLENGE_SAID[c.id], ...(c.hard ? [DARK_SAID[c.id] || c.hard.offer] : [])]) {
    assert.ok(line, c.id);
    assert.ok(line.length <= 61, `${c.id}: ${line.length} letters`);   // and its full stop: a line that is one too long is left off the picture altogether
    assert.doesNotMatch(line, /'/, "curly, as everything else in type is");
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

test("a won challenge's stamp is the one rubber stamp, and heavier than the one that stands under it", () => {
  for (const dark of [false, true]) {
    const svg = card({ verdict: { won: true, dark }, star: "<svg></svg>", story: "CLEAN COPY" }), stamps = [...svg.matchAll(/filter="url\(#stampInk\)">(<rect.*?)<\/g>/g)].map((m) => m[1]);
    assert.equal(stamps.length, 2);
    const [big, small] = ["DEFEATED", "CLEAN COPY"].map((words) => +/stroke-width="([\d.]+)"/.exec(stamps.find((s) => s.includes(words)))[1]);
    assert.ok(big > small, `${big} and ${small}`);
  }
});

test("a highlighter is the album's color, or the title's own where a title names one, and the writing reads over it", () => {
  const paper = [245, 239, 225], over = (rgba, paper) => { const [r, g, b, a] = rgba.match(/[\d.]+/g).map(Number); return [r, g, b].map((v, i) => v * a + paper[i] * (1 - a)); };
  for (const title of ["All Too Well", "Maroon", "Lavender Haze", "Red", "The Black Dog"]) for (const hex of Object.values(ALBUM_COLORS).filter((c) => /^#\w{6}$/.test(c))) {
    const [day, night, pool] = songSwipe(title, hex);
    assert.ok(contrast(over(day, paper), [43, 39, 34]) >= 5, `${title} ${hex} by day`);
    assert.ok(contrast(over(pool, over(day, paper)), [43, 39, 34]) >= 5, `${title} ${hex} at the ends, where it lies twice`);
    assert.ok(contrast(over(night, [42, 36, 27]), [236, 229, 214]) >= 5, `${title} ${hex} at night`);
  }
  const vivid = (rgba) => { const c = over(rgba, [42, 36, 27]); return Math.max(...c) - Math.min(...c); };
  for (const [title, hex] of [["Opalite", "#e07830"], ["gold rush", "#7a5a38"], ["Christmas Tree Farm", "#bcdcec"]]) assert.ok(vivid(songSwipe(title, hex)[1]) > 45, `${title} keeps its color at night`);
  assert.equal(card({ headline: [{ v: "Maroon", l: "x", over: "x", song: "found", swipe: "red", pool: "blue" }] }).match(/stop-color="blue"/g).length, 4, "and the picture's ends are pooled in it");
  assert.notDeepEqual(songSwipe("Maroon", "#33447a"), songSwipe("Anti-Hero", "#33447a"));
  assert.deepEqual(songSwipe("Maroon", "#33447a"), songSwipe("Maroon", "#aa0000"), "maroon is maroon wherever it is filed");
  assert.match(app, /--swipe-day:\$\{byDay\}/, "the results page asks the same table");
});

test("the song One Of A Kind sends you for is marked in its own color while it is played, as on its results page", () => {
  const banner = app.match(/function renderNewSongBanner\(\)[\s\S]*?\n}\n/)[0], head = app.match(/function setHuntHeadline\(won\)[\s\S]*?\n}\n/)[0], css = read("styles.css");
  for (const part of [banner, head]) assert.match(part, /huntedInks\(challengeTargetSong\)/);
  for (const [name, when] of [["", "day"], [':root\\[data-theme="dark"\\] ', "night"]]) assert.match(css, new RegExp(`\\n  ${name}\\.chall-banner\\.is-hunt \\.chall-prog-name\\.is-found \\{\\s*--hl: var\\(--swipe-${when}\\)`));
});

test("the rule stops the same distance from both sides of the key on it, and every piece ends on a whole dash", () => {
  const strand = buildBraceletSVG([true, false], 0, -1, ["Red", null], {}), svg = card({ braceletMarkup: strand, beadKey: { hit: "a song, in its album’s color", miss: "a miss" } });
  const lines = [...svg.matchAll(/<line x1="([\d.]+)" y1="[\d.]+" x2="([\d.]+)" y2="[\d.]+" stroke-dasharray="4 ([\d.]+)"/g)].map((m) => m.slice(1).map(Number));
  assert.equal(lines.length, 2);
  assert.equal(lines[0][0], F.L);
  assert.equal(lines[1][1], F.R);
  assert.ok(Math.abs((lines[0][1] - F.L) - (F.R - lines[1][0])) < 0.2, "the key is in the middle");
  for (const [a, b, space] of lines) { const over = (b - a - 4) % (4 + space); assert.ok(Math.min(over, 4 + space - over) < 0.2, `${a} to ${b}`); }
});

test("a picture is twice its size, until it is so long that a phone would give up on it", () => {
  assert.deepEqual(F.pixelsFor(808, 820), [1616, 1640]);
  const [w, h] = F.pixelsFor(808, 2989);
  assert.ok(w * h < 5.01e6 && w >= 1080, `${w} by ${h}`);
});

test("a run too long for its picture comes in off the coil, at the end of the row where the coil is", () => {
  const first = (pages) => braceletLayout(pages, 0, pages, true, true).rows[0];
  assert.equal(braceletLayout(325, 0, 325, true, true).omitted, 0);
  assert.equal(first(400).dir, 1);
});

test("the app supplies difficulty and an explicit hint count to keepsakes", () => {
  const cardMeta = app.match(/function buildCardMeta\(\)[\s\S]*?\n}\n/);
  assert.ok(cardMeta, "could not locate buildCardMeta");
  assert.match(cardMeta[0], /currentMode\.label, l: "difficulty"/);
  assert.match(cardMeta[0], /String\(helped\), l: helped === 0 \? "hints used" : helped === 1 \? "page hinted" : "pages hinted"/);
  assert.match(cardMeta[0], /stats: stats\.slice\(0, 6\)/);
});
