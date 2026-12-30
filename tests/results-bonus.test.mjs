// The end of a bonus run: the back cover and its listing, the picture saved from it, the keys and the finds under it,
// Track by Track's finished sheet, and the Ruthless card.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import { escapeHtml } from "../js/util.js";
import { BONUS_GAMES } from "../js/config.js";

// A ruler for the card builder, which measures with a canvas.
const page = { documentElement: {}, querySelector: () => null, createElement: () => ({ getContext: () => ({ font: "",
  measureText(text) { return { width: Array.from(String(text)).length * parseFloat(/([\d.]+)px/.exec(this.font)[1]) * (/Courier/.test(this.font) ? 0.6 : 0.42) }; } }) }) };
globalThis.document ??= page;
const { buildBackSVG } = await import("../js/backcard.js");

const APP = "../../js/app.js";
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const css = read("styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
const rule = (sel) => css.match(new RegExp(`\\n  ${sel.replace(/[.[\]()"*:>+~]/g, "\\$&")} \\{([^}]*)\\}`))?.[1] || "";
const list = (hows, over = {}) => [...hows].map((h, i) => ({ n: i + 1, title: "Mine", note: "", ok: h === "r", ...over }));
// One-liners, which lift() cannot cut out of the file.
const roundHundredth = (n) => Math.round(n * 100) / 100;
const { bonusTimed, bonusNet } = { bonusTimed: (g) => !!(g && g.timed), bonusNet: (g) => !!g && g.id === "nashville" };

/* A finished run of one game, laid on its back cover. `best` is what the board held before it. */
function cover(id, { hows = "rrrrrrwwww", tracks = list(hows), score = 6, best = 0, plays = 2, ...over } = {}) {
  const els = {}, took = [];
  const el = () => ({ style: {}, classList: { add() {}, remove() {} }, addEventListener(_, fn) { this.press = fn; }, innerHTML: "" });
  const env = {
    $: (k) => (els[k] ??= el()), escapeHtml, censor: (s) => s, performance, BONUS_ROUNDS: 10, ruthlessLensId: null, bonusEndless: false, chainRun: 0,
    bonusScore: score, bonusRunStart: 1, bonusGame: BONUS_GAMES.find((g) => g.id === id), bonusLog: tracks, document: { body: { classList: { add() {}, remove() {} } }, get activeElement() { return over.active?.() ?? null; } },
    bonusTimed, bonusNet, bonusSweeps: () => false, bonusHasEndless: () => false, touchFirst: () => false, bonusMaxScore: () => (id === "only-here" ? 50 : 10),
    bonusBest: () => best, bonusRecord: () => ({}), endlessRecord: () => ({ best, plays: plays - 1 }), bestOfText: (g, n) => `${n} / 50`,
    recordBonusRun: () => ({ best: Math.max(best, score), plays, isBest: score > best }), bonusRemark: () => "", endlessRemark: () => "", fmtTimeFine: String,
    TITLE_IS_ANSWER: new Set(["name-that-song", "so-many-signs", "the-capitals"]), bonusCharmRow: () => "[the finds]", endRow: () => "[the keys]",
    offerPicture: (...ids) => took.push(ids.slice(0, 2)), canSharePictures: () => !!over.phone, keepsakeMark: () => "[a mark]", ...over,
  };
  lift(APP, ["endBonusRun", "dotted", "pictureButtons"], env).endBonusRun();
  const html = env.$("bonusPlayBody").innerHTML;
  return { html, els, took, run: env.bonusBackRun, rows: [...html.matchAll(/<li class="bg-track.*?<\/li>/g)].map((m) => m[0]),
    small: /bg-back-foot"><span>(.*?)<\/span>/.exec(html)[1].replace(/<i class="bg-dot"> <\/i>/g, " · ").replace(/\u00a0/g, " ") };
}
const DAY = { ink: "INK", inkSoft: "SOFT", paper: "PAPER", margin: "m", rule: "r" };
const picture = (tracks, over = {}) => buildBackSVG({ vars: DAY, name: "Only Here", kicker: "k", remark: "", score: "6", scoreSub: "/10", foot: "", footer: "", tracks, ...over }, "");

/* ---------- What the card says ---------- */

test("a new best says what it beat, once, and never beside a nought", () => {
  const plain = cover("name-that-song", { score: 9, best: 8 });
  assert.deepEqual([plain.run.stamp, plain.run.aside, plain.small], ["new best", "your best was 8", "best 9 / 50 · played 2"]);
  // Then What's chain has the small line already, so the old number goes into the small print.
  const chain = cover("then-what", { score: 9, best: 8, chainRun: 5 });
  assert.deepEqual([chain.run.aside, chain.small], ["longest chain · 5 lines", "old best 8 · played 2"]);
  const nought = cover("then-what", { score: 9, best: 0, chainRun: 5 });
  assert.equal(nought.small, "best 9 / 50 · played 2");
  assert.equal(cover("name-that-song", { score: 9, best: 0 }).run.aside, "");
});

test("an Only Here run is told how much there was to find, since its hands could never have paid fifty", () => {
  const tracks = list("rrrrrrrwww").map((t, i) => ({ ...t, top: i < 5 ? 5 : 3 }));
  assert.equal(cover("only-here", { tracks, score: 30, best: 41 }).run.aside, "40 was the most to find", "never how far short of the best");
  assert.equal(cover("only-here", { tracks, score: 30, best: 0, plays: 1 }).run.aside, "40 was the most to find");
  assert.equal(cover("only-here", { tracks, score: 39, best: 31 }).run.aside, "your best was 31");
  assert.equal(cover("only-here", { tracks: tracks.map((t) => ({ ...t, ok: true })), score: 40, best: 41 }).run.aside, "every point there was");
});

test("only a clean sweep puts its number in gold, on the card and in the picture", () => {
  assert.match(cover("name-that-song", { hows: "rrrrrrrrrr", score: 10 }).html, /<div class="bg-back is-sweep"/);
  assert.match(cover("name-that-song", { score: 9, best: 8 }).html, /<div class="bg-back"/);
  assert.match(rule(".bg-back.is-sweep .bg-back-score"), /color: #a97a14/);
  assert.match(picture(list("r"), { stamp: "clean sweep" }), /<tspan fill="#a97a14">6<\/tspan>/);
  assert.doesNotMatch(picture(list("r"), { stamp: "new best" }), /#a97a14/);
});

test("the back cover has two picture buttons in words, and its keys come before its finds", () => {
  const { html, took } = cover("name-that-song");
  for (const [id, word] of [["saveBackBtn", "Copy"], ["downloadBackBtn", "Save"]]) assert.match(html, new RegExp(`id="${id}"[^>]*>.*?data-keepsake-label>${word}</span><span class="bg-keep-rest"> picture<`));
  assert.deepEqual(took, [["saveBackBtn", "downloadBackBtn"]]);
  assert.match(cover("name-that-song", { phone: true }).html, /id="saveBackBtn"[^>]*>.*?data-keepsake-label>Share</, "a phone with a sheet for pictures shares it");
  assert.ok(html.indexOf("[the keys]") < html.indexOf("[the finds]"), "so the keys stay in one place however well the run went");
  // A charm earned with the card up goes to the same place as one that was there when it was laid.
  const put = [];
  const host = { querySelector: (q) => (q === ".bg-end-actions" ? { insertAdjacentHTML: (where, h) => put.push([where, h]) } : null) };
  lift(APP, "refreshBonusCharmRow", { document: { querySelector: () => host }, bonusCharmRow: () => "row" }).refreshBonusCharmRow();
  assert.deepEqual(put, [["afterend", "row"]]);
});

/* ---------- The listing ---------- */

test("the red pen is on the answer that was missed: the title where that was the answer, and otherwise the note", () => {
  const row = (id) => cover(id, { tracks: [{ n: 1, ok: false, title: "Mine", note: "Speak Now" }] });
  assert.match(row("name-that-song").html, /<ol class="bg-tracks is-named"/);
  assert.match(row("sing-it-back").html, /<ol class="bg-tracks"/);
  assert.match(rule(".is-named .bg-track.no .bg-track-title"), /color: var\(--red-pen\)/);
  assert.match(rule(".is-named .bg-track.no .bg-track-note"), /color: var\(--ink-soft\)/);
  const inks = (named) => [...picture([{ n: 1, ok: false, title: "Mine", note: "Speak Now", named }]).matchAll(/fill="([^"]*)">(?:Mine|SPEAK NOW)</g)].map((m) => m[1]);
  const [title, note] = inks(true), [plain, red] = inks(false);
  assert.equal(title, "#a8322e");
  assert.equal(note, plain, "the soft ink");
  assert.match(red, /^rgba\(160,62,46/);
});

test("a missed secret message takes the line under its title, and a found one stays beside it", () => {
  const [got, missed] = cover("the-capitals", { tracks: [{ n: 1, ok: true, title: "Mine", note: "Speak Now" }, { n: 2, ok: false, title: "Starlight", note: "“For Ethel”", said: true }] }).rows;
  assert.doesNotMatch(got, /is-said/);
  assert.match(missed, /class="bg-track no is-said"/);
  const said = rule(":is(.is-said, .is-under) > .bg-track-note");
  assert.match(said, /grid-area: 2 \/ 2/);
  assert.match(said, /white-space: normal/);
  assert.match(said, /top: 0/, "it has a line of its own, so it is not lifted to the middle of the title's");
});

test("a title too long for its row goes down a size, and only one still too long takes a second line", () => {
  // Each title is as many lines long as it says at full size, and at the smaller one, in a column 90 wide.
  const inked = () => { const on = new Set(); return { on, classList: { add: (c) => on.add(c), remove: (...c) => c.forEach((x) => on.delete(x)) } }; };
  const made = (full, small, wide = 80) => { const t = inked();
    return { ...t, parentNode: inked(), getBoundingClientRect: () => ({ width: 90 }), firstChild: { getBoundingClientRect: () => ({ width: wide }), getClientRects: () => Array(t.on.has("is-small") ? small : full).fill({}) } }; };
  const titles = [made(1, 1), made(2, 1), made(2, 2), made(1, 1, 95), made(4, 3)], set = {};
  titles[0].on.add("is-small").add("is-long");   // left from a narrower card
  titles[0].parentNode.on.add("is-under");
  const { fitTracks } = lift(APP, "fitTracks", { $: () => ({ style: { setProperty: (k, v) => { set[k] = v; } }, children: Array(7), querySelectorAll: () => titles }) });
  fitTracks();
  assert.deepEqual(titles.map((t) => [...t.on].join()), ["", "is-small", "is-small,is-long", "", "is-small,is-long"]);
  // One word wider than its column, or a title a word to a line: the note leaves it the whole row.
  assert.deepEqual(titles.map((t) => t.parentNode.on.has("is-under")), [false, false, false, true, true]);
  assert.equal(set["--rows"], 4, "seven pages part as four and three");
  assert.doesNotMatch(rule(".bg-track-title"), /ellipsis|nowrap/, "and none is ever cut");
});

test("the arrow that runs out hands the keyboard to the other one, so the next Enter cannot start a new run", () => {
  let active = null; const arrow = (id) => (made[id] ??= { style: {}, id, disabled: false, focus() { active = this; }, addEventListener(_, fn) { this.press = () => { active = this; fn(); }; } }), made = {}, other = {};
  const el = (k) => (/^bgTracks(Prev|Next)$/.test(k) ? arrow(k) : (other[k] ??= { style: {}, classList: { add() {}, remove() {} }, addEventListener() {}, innerHTML: "" }));
  cover("name-that-song", { tracks: list("r".repeat(21) + "w"), score: 21, bonusEndless: true, $: el, active: () => active });
  made.bgTracksPrev.press();
  assert.equal(active.id, "bgTracksPrev", "there are earlier pages still");
  made.bgTracksPrev.press();
  assert.ok(made.bgTracksPrev.disabled);
  assert.equal(active.id, "bgTracksNext");
});

test("a Ruthless page's title is never cut either", () => {
  assert.doesNotMatch(rule(".rl-page-title"), /ellipsis|nowrap|hidden/);
});

test("everything in a row stands on the title's middle, at every size of title", () => {
  const typed = /top: var\(--typed-y\)/;
  for (const sel of [".bg-track-n", ".bg-track-note", ".bg-track-pts"]) assert.match(rule(sel), typed, `${sel} rounds to the same pixel as the rest of the type`);
  assert.match(rule(".bg-track"), /--mid: calc\(0\.27 \*[^;]*;\s*--typed-y: calc\(0\.29 \*[^;]*- var\(--mid\)\)/);
  // Half the tick's fourteen pixels off the baseline: five of them below the type, and the drawing back by the rest.
  const px = (expr, mid = 4.32) => new Function(`return ${expr.replace(/calc/g, "").replace(/var\(--mid\)/g, mid).replace(/var\(--text-size-adjust\)/g, "0").replace(/px/g, "")}`)();
  const typedY = px(/--typed-y: ([^;]*);/.exec(rule(".bg-track"))[1]);
  assert.match(rule(".bg-track-mark"), /top: calc\(var\(--typed-y\) \+ 5px\)/);
  assert.ok(Math.abs(typedY + 5 + px(/translateY\((.*)\);/.exec(rule(".bg-track-mark .bg-mark-svg"))[1]) - (7 - 4.32)) < 0.001);
  assert.match(rule(".bg-track-title.is-small span"), /top: calc\(0\.27em - var\(--mid\)\)/);
  // The picture, by its numbers: the middle of each piece, for a title at full size, a size down, and on two lines.
  const middles = (title, over = {}) => {
    const svg = picture([{ n: 1, ok: true, title, note: "fireplace", pts: 5, ...over }]), end = svg.indexOf('stroke-dasharray="1 3"'), row = svg.slice(svg.lastIndexOf('font-size="10" fill="SOFT">1<', end) - 80, end);
    const text = [...row.matchAll(/<text x="[\d.]+" y="([\d.]+)"[^>]*?font-family="([^"]+)"[^>]*?font-size="([\d.]+)"/g)].map(([, y, face, size]) => y - (face === "Caveat" ? 0.27 : 0.29) * size);
    return [...text, +/<svg x="[\d.]+" y="([\d.]+)" width="15"/.exec(row)[1] + 7.5];
  };
  const sizes = new Set();
  for (const title of ["Mine", "I Knew You Were Trouble All", "This Is Why We Can't Have Nice Things"]) {
    const at = middles(title);
    assert.equal(at.length, 5, "a number, a title, a word, a digit, and a tick");
    for (const y of at) assert.ok(Math.abs(y - at[0]) < 0.02, `${title}: ${at}`);
    sizes.add(/font-family="Caveat" font-size="(1[57])"/.exec(picture([{ n: 1, ok: true, title, note: "fireplace", pts: 5 }]))[1]);
  }
  assert.deepEqual([...sizes].sort(), ["15", "17"], "both sizes were set");
});

test("two pages on a row of the picture share its height, and the page under the card grows by it", () => {
  const long = "This Is Why We Can't Have Nice Things", height = (svg) => +/<svg [^>]*height="([\d.]+)"/.exec(svg)[1];
  const rulesOf = (svg) => [...svg.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)"[^>]*stroke-dasharray="1 3"/g)].map((m) => [m[1], +m[2]]);
  const tracks = list("rrrrrrrrrr", { note: "reputation" }), even = picture(tracks), tall = picture(tracks.map((t) => (t.n === 7 ? { ...t, title: long } : t)));
  const ys = rulesOf(tall).map(([, y]) => y), was = rulesOf(even).map(([, y]) => y);
  assert.deepEqual(ys.slice(0, 5), ys.slice(5), "the dotted lines still meet across the card");
  assert.deepEqual(ys.slice(0, 5).map((y, i) => y - was[i]), [0, 16, 16, 16, 16]);
  assert.equal(height(tall) - height(even), 16);
});

/* ---------- The way in and out ---------- */

test("a run that has ended turns to its back cover once, however often it is asked", () => {
  const ask = (over) => { let turned = 0; const env = { bonusEnded: false, bonusDead: false, bonusEndless: false, bonusRound: 10, BONUS_ROUNDS: 10, bonusLog: [{}], screens: {}, turnToEnding: (card, end) => { turned++; end(); }, ...over };
    env.endBonusRun = () => { env.bonusEnded = true; };
    const { nextBonusRound } = lift(APP, "nextBonusRound", env); nextBonusRound(); nextBonusRound(); return turned; };
  assert.equal(ask({}), 1);
  assert.equal(ask({ bonusEndless: true, bonusDead: true, bonusRound: 4 }), 1);
});

/* ---------- Track by Track, and Ruthless ---------- */

test("a finished album can be kept as a picture, and one given up cannot", () => {
  const meta = (rec, secs) => lift(APP, ["buildTrackMeta", "fmtTimeFine"], { pressedStamp: (_look, words) => `[${words}]`, pictureLook: () => ({}), roundHundredth, trackCard: { album: "Red", secs, total: 30, wrong: 2, rec }, albumSleeve: () => "<svg ></svg>", trackAlbums: () => ["Red"], sleeveName: String }).buildTrackMeta();
  const beat = meta({ isBest: true, plays: 3, best: 100, was: 112.5 }, 100);
  assert.deepEqual([beat.title, beat.headline[0].v, beat.stats.map((s) => `${s.v} ${s.l}`)], ["Red", "1:40.00", ["30 tracks", "2 wrong", "12.50 seconds faster"]]);
  assert.match(beat.braceletMarkup, /\[fastest yet\]/);
  const slower = meta({ isBest: false, plays: 3, best: 90, was: 90 }, 100);
  assert.equal(slower.stats[2].v + " " + slower.stats[2].l, "1:30.00 your best");
  assert.doesNotMatch(slower.braceletMarkup, /fastest/);
  let head = "";
  lift(APP, "giveUpTrackRun", { trackSheet: { total: 3, slots: [{ n: 1, title: "Mine" }] }, trackAt: 0, escapeHtml, censor: String, closeTrackSheet: (h) => { head = h; }, trackKeepRow: () => "[picture]" }).giveUpTrackRun();
  assert.match(head, /no time kept/);
  assert.doesNotMatch(head, /\[picture\]/);
});

test("a Ruthless card says slower or faster in seconds, and prints a page's time without its empty minute", () => {
  const card = (secs, rec) => {
    const podium = { innerHTML: "", querySelector: () => ({ insertBefore() {} }) };
    lift(APP, ["endRuthlessRun", "fmtTimeFine", "trackSecsSaid", "dotted"], { roundHundredth, ruthlessLensId: "chorus", ruthlessLens: () => ({ label: "Chorus" }), bonusScore: secs, bonusLog: list("rrw").map((t, i) => ({ ...t, words: 3, note: ["0:02.37", "0:12.40", "1:05.00"][i] })),
      ruthlessRecord: () => rec, recordRuthlessRun: () => rec, FINALE_ERAS: ["gold"], ruthlessSnap: () => 1, escapeHtml, censor: String, performance,
      screens: { results: { classList: { add() {}, remove() {} }, querySelector: () => null } }, $: (id) => (id === "resultPodium" ? podium : { style: {}, addEventListener() {} }) }).endRuthlessRun();
    return { aside: /bg-back-chain">(.*?)<\/div>/.exec(podium.innerHTML)[1], times: [...podium.innerHTML.matchAll(/rl-page-time">([^<]*)</g)].map((m) => m[1]) };
  };
  assert.equal(card(57.1, { isBest: false, plays: 4, best: 50 }).aside, "7.10 seconds slower than your best");
  assert.equal(card(50, { isBest: true, plays: 4, best: 50, was: 62.25 }).aside, "12.25 seconds faster than your old best");
  assert.equal(card(50, { isBest: false, plays: 4, best: 50 }).aside, "level with your best");
  // A stored time no run could have made is no best (ruthlessEntry), so the run that replaces it has beaten nothing.
  assert.equal(card(50, { isBest: true, plays: 4, best: 50, was: 0 }).aside, "a time to beat");
  assert.deepEqual(card(50, { isBest: true, plays: 1, best: 50 }).times, ["2.37", "12.40", "1:05.00"]);
});
