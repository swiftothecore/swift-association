import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import * as B from "../js/bonus.js";
import * as C from "../js/config.js";
import { mulberry32 } from "../js/util.js";

const APP = "../../js/app.js";
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const css = read("styles.css");
const all = JSON.parse(read("data/songs.json")).flatMap((g) => g.songs.map((s) => ({
  ...s, album: g.album, lyrics: (s.sections || []).flatMap((x) => x.lines || []).join("\n") })));
const released = all.filter((s) => s.album !== "Unreleased");
const pool = B.ruthlessPool(released).deal;
const wordIndex = B.buildWordIndex(released);
const song = (title) => released.find((s) => s.title === title);
const game = (id) => C.BONUS_GAMES.find((g) => g.id === id);

const classes = (...on) => { const has = new Set(on);
  return { has, add: (...c) => c.forEach((x) => has.add(x)), remove: (...c) => c.forEach((x) => has.delete(x)), contains: (c) => has.has(c) }; };
// A page of tape: each strip hides its own word. `gone` counts the strips lifted off the DOM.
const verse = (words) => {
  const strips = words.map((word) => {
    const strip = { style: {}, classList: classes(), gone: false, remove() { this.gone = true; } };
    return { dataset: {}, strip, word, classList: classes("bg-tape"), removeAttribute() {},
      querySelector: (sel) => (sel === ".bg-tape-word" ? { textContent: word } : sel === ".bg-tape-strip" ? strip : null) };
  });
  const down = () => strips.filter((s) => !s.classList.contains("is-open"));
  const page = { strips, down, heading: "", live: classes("bg-redact", "is-live") };
  page.body = { querySelectorAll: () => down(), querySelector: (sel) => (sel === ".bg-tape:not(.is-open)" ? down()[0] || null
    : sel === ".bg-redact" ? { classList: page.live, insertAdjacentHTML: (_, h) => { page.heading = h; } } : null) };
  return page;
};
const number = () => ({ classList: classes(), offsetWidth: 0, textContent: "6", before: [], tail: "", knocks: 0,
  addEventListener() { this.knocks++; }, insertAdjacentHTML(_, h) { this.before.push(h); }, after(t) { this.tail += t; } });
const peeling = (words, over = {}) => {
  const page = verse(words), worth = number(), clock = number(), lead = { gone: false, remove() { this.gone = true; } }, sr = { textContent: "" };
  const env = { bonusLocked: false, bonusEndless: false, redactPeeled: 0, redactWorth: 6, bonusClockDeadline: 0,
    REDACT_MIN_POINTS: C.REDACT_MIN_POINTS, REDACT_PEEL_MS: C.REDACT_PEEL_MS, REDACT_FREE_MS: C.REDACT_FREE_MS,
    motionReduced: () => false, animInstant: () => false, setTimeout() {}, performance: { now: () => 1000 },
    $: (id) => ({ bonusPlayBody: page.body, bonusWorth: env.bonusEndless ? null : worth, bonusWorthLead: lead, bonusSr: sr, bonusTimerLabel: { parentElement: clock } })[id], ...over };
  const { peelTape } = lift(APP, ["peelTape", "liftTape", "chargeWorth", "chargeClock", "knockSpent"], env);
  return { env, page, worth, clock, lead, sr, peel: (i) => { peelTape(page.strips[i]); return sr.textContent; } };
};

/* ---------- Redacted: the price ---------- */
test("a peel rules out the old price, and the last point says the rest are free", () => {
  const t = peeling(["a", "b", "c", "d", "e", "f", "g"]);
  assert.equal(t.peel(0), "a. Worth 5.");
  for (let i = 1; i < 4; i++) t.peel(i);
  assert.equal(t.worth.tail, "");
  assert.equal(t.lead.gone, false);
  assert.equal(t.peel(4), "e. Worth 1. The rest are free.");
  assert.deepEqual(t.worth.before.map((h) => h.match(/>(\d)</)[1]), ["6", "5", "4", "3", "2"]);
  assert.ok(t.worth.before.every((h) => /aria-hidden="true"/.test(h)));
  assert.equal(t.worth.textContent, 1);
  assert.equal(t.worth.tail, " · the rest are free");
  assert.equal(t.lead.gone, true);
  // Past the floor nothing is charged, so nothing is ruled out and the number does not flinch.
  assert.equal(t.peel(5), "f.");
  assert.equal(t.worth.knocks, 5);
  assert.equal(t.worth.before.length, 5);
  assert.equal(t.env.redactWorth, 1);
  assert.equal(t.env.redactPeeled, 6);
});

test("a page with nothing left to peel at its last point does not promise free ones", () => {
  const t = peeling(["a", "b", "c", "d", "e"]);
  for (let i = 0; i < 4; i++) t.peel(i);
  assert.equal(t.peel(4), "e. Worth 1.");
  assert.equal(t.worth.tail, "");
  assert.equal(t.lead.gone, false);
});

test("an endless peel costs two seconds, and never the last three", () => {
  const t = peeling(["a", "b", "c", "d"], { bonusEndless: true, bonusClockDeadline: 1000 + 7500 });
  assert.equal(t.peel(0), "a. 6 seconds left.");
  assert.equal(t.env.bonusClockDeadline, 1000 + 5500);
  assert.equal(t.peel(1), "b. 4 seconds left.");
  assert.equal(t.peel(2), "c. 2 seconds left.");
  assert.equal(t.clock.knocks, 3);
  assert.equal(t.peel(3), "d.", "under three seconds it is free");
  assert.equal(t.env.bonusClockDeadline, 1000 + 1500);
  assert.equal(t.clock.knocks, 3);
  assert.equal(t.env.redactWorth, 6, "and it is not paid for in points as well");
  // From here the clock keeps its own "3 seconds left" to itself: it landed a tick later and talked over the word just bought.
  assert.equal(t.env.bonusLowSaid, true);
  const early = peeling(["a"], { bonusEndless: true, bonusClockDeadline: 1000 + 9000, bonusLowSaid: false });
  early.peel(0);
  assert.equal(early.env.bonusLowSaid, false);
  // A peel that leaves a single second says so.
  assert.equal(peeling(["a"], { bonusEndless: true, bonusClockDeadline: 1000 + 3200 }).peel(0), "a. 1 second left.");
});

test("the page and the zine both give the endless price, and the free seconds outlast it", () => {
  assert.equal(C.REDACT_PEEL_MS, 2000);
  assert.ok(C.REDACT_FREE_MS > C.REDACT_PEEL_MS);
  assert.match(game("redacted").endlessTip, /each peel costs two seconds/);
  const ask = (bonusEndless) => {
    const body = { innerHTML: "", querySelectorAll: () => [], querySelector: () => null };
    lift(APP, "renderBonusRound", { bonusEndless, redactWorth: 6, bonusGame: { id: "redacted" }, escapeHtml: String, censor: String,
      SONG_ERA_ON_PAGE: new Set(), isSlipGame: () => false, isRuthlessRun: () => false, bonusWritingLine: () => "", $: () => body,
      bonusPuzzle: { label: "", rows: [[{ pre: "", core: "stay", post: "" }, { hide: true, key: "place", pre: "", core: "place", post: "," },
        { hide: true, key: "gone", pre: "(", core: "gone", post: "" }]] } }).renderBonusRound();
    return body.innerHTML;
  };
  assert.match(ask(false), /every strip you peel costs a point</);
  assert.match(ask(false), /id="bonusWorth">6</);
  assert.match(ask(true), /every strip you peel costs two seconds</);
  assert.doesNotMatch(ask(true), /bonusWorth/);
  // The strip is told which side a mark touches it, so it can stop short of the comma.
  assert.match(ask(false), /class="bg-tape has-post"[^>]*data-w="place"/);
  assert.match(ask(false), /class="bg-tape has-pre"[^>]*data-w="gone"/);
});

/* ---------- Redacted: the reveal ---------- */
test("the strips nobody bought lift off in reading order, inside half a second", () => {
  const reveal = (n, still = false) => {
    const page = verse(Array.from({ length: n }, (_, i) => `w${i}`)), left = page.down().slice(1), waits = [];
    page.strips[0].classList.add("is-open");
    lift(APP, ["revealRedacted", "liftTape"], { $: () => page.body, bonusPuzzle: {}, bonusSongHead: () => "heading",
      motionReduced: () => still, animInstant: () => false, setTimeout: (fn, ms) => waits.push(ms) }).revealRedacted();
    return { page, left, waits };
  };
  for (const n of [3, 9, 24]) {
    const { page, left, waits } = reveal(n);
    const starts = left.map((b) => parseInt(b.strip.style.animationDelay, 10));
    assert.equal(starts[0], 0);
    assert.ok(starts.every((s, i) => !i || s > starts[i - 1]), "one after another");
    assert.ok(starts.at(-1) < 500);
    assert.deepEqual(waits, starts.map((s) => s + 340), "each goes once its own lift is over");
    assert.ok(left.every((b) => b.classList.contains("was-taped") && b.disabled));
    assert.ok(!page.strips[0].classList.contains("was-taped"), "a bought word leaves no wash");
    assert.equal(page.heading, "heading");
    assert.ok(!page.live.contains("is-live"), "the rows close up again");
  }
  const { left, waits } = reveal(6, true);
  assert.ok(left.every((b) => b.strip.gone) && !waits.length, "with motion reduced they simply go");
});

/* ---------- Redacted: the tape ---------- */
test("the tape is flat, dims at night, and gives a thumb forty pixels", () => {
  const rule = (sel) => css.match(new RegExp(`\\n  ${sel.replace(/[.[\]()"*:>+]/g, "\\$&")} \\{([^}]*)\\}`))?.[1];
  assert.match(rule(".bg-tape-strip"), /background: #fffdf6; box-shadow/);
  assert.match(rule(':root[data-theme="dark"] .bg-tape-strip'), /background: #8a7e67/, "dim enough that the words left showing are read first");
  assert.doesNotMatch(css.slice(css.indexOf("  .bg-tape {"), css.indexOf("@keyframes bgPeel")), /gradient/);
  assert.match(css, /\.bg-tape-strip, \.bg-tape\.was-taped::before \{/, "the wash is the strip's own shape");
  const coarse = css.match(/@media \(pointer: coarse\) \{\n    \.bg-redact\.is-live[\s\S]*?\n  \}/)[0];
  assert.match(coarse, /--row: calc\(40px/);
  assert.match(coarse, /\.bg-tape:not\(\.is-open\)::after/);
});

/* ---------- Redacted: the back cover ---------- */
const aside = (id, log, endless = false) => {
  const els = {};
  const el = (k) => (els[k] ??= { textContent: "", innerHTML: "", style: {}, classList: classes(), addEventListener() {} });
  const env = { $: el, escapeHtml: String, censor: String, settings: {}, bonusGame: { ...game(id) }, bonusEndless: endless, bonusScore: 6, bonusRunStart: 0,
    bonusLog: log.map((t, i) => ({ n: i + 1, title: "x", note: "", ...t })), BONUS_ROUNDS: 10, chainRun: 0, ruthlessLensId: null,
    bonusTimed: () => false, bonusSweeps: () => false, bonusNet: () => false, bonusMaxScore: () => 60, bonusHasEndless: () => false,
    bonusRecord: () => ({ sweep: 0 }), endlessRecord: () => ({ plays: 3, best: 9 }), recordBonusRun: () => ({ best: 9, plays: 4, isBest: false }),
    bonusRemark: () => "", endlessRemark: () => "", fmtTimeFine: String, bonusCover: () => "", bonusCharmRow: () => "", endRow: () => "" };
  lift(APP, "endBonusRun", env).endBonusRun();
  return env.bonusBackRun.aside;
};
test("a Redacted run named blind says so on its back cover, and only then", () => {
  const ok = { ok: true, peels: 0 }, miss = { ok: false, peels: 0 };
  assert.equal(aside("redacted", [ok, ok, miss, ok, miss, ok]), "not one strip peeled");
  assert.equal(aside("redacted", [ok, miss]), "not one strip peeled");
  assert.equal(aside("redacted", [ok, miss, miss]), "", "nothing peeled and little named is no brag");
  assert.equal(aside("redacted", [ok, ok, { ok: true, peels: 1 }]), "");
  assert.equal(aside("word-cloud", [ok, ok]), "", "no other game has strips to leave alone");
  assert.equal(aside("redacted", [ok, ok], true), "3 short of your best", "an endless run keeps its own line");
});

/* ---------- Word Cloud: the words ---------- */
test("a song deals a different cloud each time, and the same one off the same seed", () => {
  const deal = (seed) => B.cloudWords(song("Begin Again"), wordIndex, 25, mulberry32(seed)).map((w) => w.word);
  assert.deepEqual(deal(4), deal(4));
  assert.ok(new Set([1, 2, 3, 4, 5, 6].map((s) => deal(s).sort().join())).size >= 5);
  for (const seed of [1, 2, 3]) {
    const counts = B.cloudWords(song("Begin Again"), wordIndex, 25, mulberry32(seed)).map((w) => w.count);
    assert.deepEqual(counts, counts.slice().sort((a, b) => b - a), "the most sung still come first");
  }
  // The dev panel's list has no seed and stays in letter order inside a tie.
  const ranked = B.cloudWords(song("Begin Again"), wordIndex, 400);
  assert.ok(ranked.every((w, i) => !i || w.count < ranked[i - 1].count || w.key.localeCompare(ranked[i - 1].key) > 0));
});

test("Word Cloud always deals, on wide pages and spare ones, with no tail off the front of the alphabet", () => {
  for (const words of [C.CLOUD_WORDS_WIDE, C.CLOUD_WORDS_SPARE]) {
    const rng = mulberry32(words); let tail = 0, early = 0;
    for (let i = 0; i < 1200; i++) {
      const p = B.buildCloudPuzzle(pool, wordIndex, rng, 120, null, { words, all: pool });
      assert.ok(p && p.words.length >= Math.min(words, 19), p ? `${p.song.title} dealt ${p.words.length}` : "a page failed to deal");
      const least = p.words.at(-1).count;
      for (const w of p.words) {
        assert.doesNotMatch(w.word, /^(i|you|he|she|it|we|they)['’](ll|d|ve|re)$/i, p.song.title);
        if (w.count === least) { tail++; if (/^[a-f]/i.test(w.word)) early++; }
      }
    }
    assert.ok(early / tail < 0.4, `${Math.round((100 * early) / tail)}% of the small words start with A to F`);
  }
});

test("a cloud keeps its own title out, even inside a longer word", () => {
  assert.ok(!B.cloudWords(song("Wood"), wordIndex, 400).some((w) => /wood/i.test(w.word)));
  assert.ok(B.cloudWords(song("it's time to go"), wordIndex, 400).some((w) => w.word === "sometimes"));
});

test("a joined pronoun never leads a cloud, and a real hook with an apostrophe still can", () => {
  const words = (title) => B.cloudWords(song(title), wordIndex, 25).map((w) => w.word);
  for (const [title, was] of [["Run", "we'll"], ["The Lucky One", "they'll"], ["cardigan", "you'd"], ["Last Kiss", "we'd"]])
    assert.ok(!words(title).includes(was), `${title} still shows ${was}`);
  assert.equal(words("Delicate")[0], "Isn't");
  assert.equal(words("The Tortured Poets Department")[0], "who's");
});

test("a cloud is noted by its biggest word, the longest where several tie", () => {
  const w = (word, count) => ({ word, count });
  assert.equal(B.cloudLead([w("wake", 9), w("wonderful", 3)]), "wake");
  assert.equal(B.cloudLead([w("else", 6), w("darling", 6), w("give", 6), w("chain", 2)]), "darling");
});

/* ---------- Word Cloud: the sizes ---------- */
test("a phone's smallest cloud words are never under 15px, and Large text lifts them", async () => {
  // Canvas measures and inks nothing here; the sizes are read straight off the markup.
  const ctx = { canvas: {}, measureText: (w) => ({ width: w.length * 4, actualBoundingBoxLeft: 0, actualBoundingBoxRight: w.length * 4,
    actualBoundingBoxAscent: 10, actualBoundingBoxDescent: 2, fontBoundingBoxAscent: 12, fontBoundingBoxDescent: 4 }),
    save() {}, restore() {}, translate() {}, rotate() {}, fillText() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) };
  const had = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  try {
    const { cloudMarkup } = await import("../js/cloud.js");
    const words = [["a", 12], ["b", 5], ["c", 2], ["d", 1]].map(([word, count]) => ({ word, count }));
    const sizes = (width, lift) => {
      const { html, width: laid } = cloudMarkup(words, { width, lift, rng: () => 0.5 });
      assert.ok(laid <= width);
      const px = [...html.matchAll(/font-size:([\d.]+)px/g)].map((m) => +m[1]);
      // The fit is the same for every word, so taking the head back to its authored size undoes it.
      const fit = Math.max(...px) / Math.min(82, width * 0.13);
      return { small: Math.min(...px) / fit, big: Math.max(...px) / fit };
    };
    for (const width of [256, 312, 326, 366]) assert.ok(sizes(width).small >= 14.9, `${width}: ${sizes(width).small}`);
    assert.ok(sizes(326).small > 16.5);
    let last = 0;
    for (let width = 256; width <= 900; width += 4) { const { small } = sizes(width); assert.ok(small >= last - 0.2, `smaller words in a wider box at ${width}`); last = small; }
    for (const width of [256, 326, 620]) {
      const plain = sizes(width), large = sizes(width, 1.2);
      assert.ok(large.small > plain.small * 1.15 && large.small < large.big * 0.81);
    }
  } finally { globalThis.document = had; }
});

test("changing the text size lays the cloud on the page again", () => {
  const paints = (up, cloud) => {
    let n = 0;
    lift(APP, "redrawUnderSettings", { screens: new Proxy({}, { get: (_, name) => ({ classList: { contains: () => name === up } }) }),
      isTrackRun: () => false, $: () => cloud, paintCloud: () => n++ }).redrawUnderSettings("textSize");
    return n;
  };
  assert.equal(paints("bonusplay", {}), 1);
  assert.equal(paints("bonusplay", null), 0);
  assert.equal(paints("game", {}), 0);
});

/* ---------- Word Cloud: the reveal and the listing ---------- */
const settle = (id, correct) => {
  const title = { classList: classes("bg-sheet-title") }, ask = { gone: false, remove() { this.gone = true; } };
  const box = { head: "", insertAdjacentHTML(_, h) { this.head = h; } };
  const env = { bonusGame: { id }, bonusEndless: false, bonusLog: [], bonusScore: 0, bonusRound: 1, BONUS_ROUNDS: 10, redactPeeled: 2, nashvillePassed: false,
    bonusPuzzle: { song: { title: "Run", album: "Red" }, words: [{ word: "else", count: 6 }, { word: "darling", count: 6 }] },
    SONG_ERA_AT_REVEAL: new Set(), isSlipGame: () => false, isFixRun: () => false, isRuthlessRun: () => false, shortAlbum: (a) => a, bonusPageScore: () => 0,
    settings: { autoAdvance: false }, escapeHtml: String, censor: String, performance: { now: () => 0 }, cloudLead: B.cloudLead, document: { body: { classList: classes() } },
    $: (k) => (k === "bonusCloud" ? box : { value: "", style: {}, classList: classes(), addEventListener() {}, querySelectorAll: () => [],
      querySelector: (sel) => (sel === ".bg-ask" ? ask : sel === ".bg-sheet-title" ? title : null) }) };
  lift(APP, ["settleBonusRound", "bonusSongHead"], env).settleBonusRound(correct, "");
  return { title, ask, box, row: env.bonusLog[0] };
};
test("a finished cloud is headed with its song, in the red pen when it was missed", () => {
  const got = settle("word-cloud", true), lost = settle("word-cloud", false);
  assert.match(lost.box.head, /bg-sheet-title">Run<[\s\S]*bg-sheet-meta">Red</);
  assert.ok(lost.ask.gone);
  assert.ok(lost.title.classList.contains("is-answer"));
  assert.ok(!got.title.classList.contains("is-answer"));
  assert.ok(settle("redacted", false).title.classList.contains("is-answer"), "as Redacted's is");
  assert.equal(lift(APP, "bonusAnswerCard", { bonusGame: { id: "word-cloud" }, bonusPuzzle: {}, isSlipGame: () => false }).bonusAnswerCard(), "",
    "and no card under it says the name again");
});

test("the listing keeps a cloud's biggest word, out of the red pen on the card and on its picture", async () => {
  const { row } = settle("word-cloud", false);
  assert.equal(row.note, "darling");
  assert.equal(row.plain, true);
  assert.equal(settle("redacted", false).row.plain, false);
  assert.match(css, /\[data-bonus-game="word-cloud"\] \.bg-track\.no \.bg-track-note \{ color: var\(--ink-soft\); \}/);
  const meta = lift(APP, "buildBackMeta", { bonusBackRun: { game: game("word-cloud"), tracks: [{ n: 1, ok: false, title: "Run", note: "darling", plain: true }] },
    window: { __devDate: "2026-12-26" }, censor: String, settings: {}, document: { documentElement: { dataset: {} } } }).buildBackMeta();
  assert.equal(meta.tracks[0].plain, true, "the picture is told too");
  const RED = read("js/backcard.js").match(/^const RED = "([^"]+)"/m)[1];
  const inkOf = (t) => lift("../../js/backcard.js", "track", { RED, COL_W: 300, esc: String, fitText: (s) => s, measureText: () => 40 })
    .track({ n: 1, title: "Run", note: "darling", ...t }, 0, 20, { ink: "ink", inkSoft: "soft" }).match(/letter-spacing="0.7" fill="([^"]+)"/)[1];
  assert.equal(inkOf({ plain: true }), "soft");
  assert.equal(inkOf({}), RED);
});

/* ---------- Name That Song: the miss ---------- */
test("\"right record\" stays beside the title it is about, on a phone either way up", () => {
  const parts = (correct, detail, late) => {
    const env = { $: () => ({ classList: classes(), querySelectorAll: () => [], querySelector: () => null, insertAdjacentHTML() {}, addEventListener() {}, dataset: {}, style: {} }),
      bonusGame: { id: "name-that-song" }, bonusPuzzle: { song: { title: "august", album: "folklore" }, line: "x" }, bonusLog: [], bonusRound: 1, bonusEndless: false, settings: {},
      SONG_ERA_AT_REVEAL: new Set(), nashvillePassed: false, slipFixing: false, isFixRun: () => false, isSlipGame: () => false, isRuthlessRun: () => false, bonusAnswerCard: () => "",
      bonusBannerText: () => "said", escapeHtml: String, censor: String, verdictMark: () => "", bonusPageScore: () => 0, verdictMarkup: (...a) => { env.got = a; return ""; }, document: { body: { classList: classes() } } };
    lift(APP, "settleBonusRound", env).settleBonusRound(correct, detail, late);
    return env.got;
  };
  const [head, body] = parts(false, "right record");
  assert.match(head, /<p class="bg-detail">right record<span class="sr-only">\.<\/span><\/p>$/);
  assert.doesNotMatch(body, /right record/);
  // What a page got says about its cut, and what one the clock took does, name no title in the verdict.
  for (const [correct, late] of [[true, false], [false, true]]) {
    const [top, under] = parts(correct, "NOTE", late);
    assert.doesNotMatch(top, /NOTE/);
    assert.match(under, /NOTE/);
  }
  assert.doesNotMatch(parts(false, "")[0], /bg-detail/);
  // On its side the way on stands beside the verdict, so the line goes under the two of them.
  assert.match(css, /\.bg-feedback\.show > :not\(\.banner, \.feedback-advance, \.sr-only\) \{ flex: 0 0 100%; order: 1; \}/);
});
