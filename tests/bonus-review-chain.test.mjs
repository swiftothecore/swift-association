// Then What and Only Here: what a deal may not do, and what each page says about it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as B from "../js/bonus.js";
import { escapeHtml, mulberry32, normalizeLyric, stripLyricBrackets } from "../js/util.js";
import { ONLY_WIDE_PAGES, UNRELEASED_ALBUM } from "../js/config.js";
import { lift, liftSource } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const songs = JSON.parse(read("../data/songs.json")).flatMap(({ album, songs: list }) => list.map((s) => ({
  ...s, album, lyrics: s.sections.flatMap((x) => x.lines || []).join("\n") })));
const released = songs.filter((s) => s.album !== UNRELEASED_ALBUM), shelf = songs.filter((s) => !B.ruthlessBar(s));
const wordIndex = B.buildWordIndex(released);
const made = (title, lyrics) => ({ title, lyrics });
const text = (html) => html.replace(/<[^>]+>/g, "");

/* ---------- The count on a scrap ---------- */

test("a word sung with a dropped g is counted with the word sung in full", () => {
  const idx = B.buildWordIndex([made("A", "In the parkin' lot"), made("B", "No parking here"), made("C", "Parkin’ again")]);
  assert.deepEqual([...idx.get("parking")], ["A", "B", "C"]);
  assert.equal(idx.has("parkin"), false);
  assert.equal(idx.has("againg"), false);
  // Only where an apostrophe marks the g as dropped, and never a short word that ends the same way.
  const apart = B.buildWordIndex([made("A", "begin it thin"), made("B", "beginning, this thing")]);
  for (const w of ["begin", "thin", "beginning", "thing"]) assert.equal(apart.get(w).size, 1, w);
});

test("the scrap keeps the spelling its song sings, and its line and its drawing still find it", () => {
  const song = made("A", "Out in the parkin' lot\nthe parking lights");
  const cut = B.onlyLine(song, "parking");
  assert.deepEqual([cut.pre, cut.core, cut.post], ["Out in the ", "parkin'", " lot"]);
  assert.ok(B.lineSingsWord("Out in the parkin' lot", "parking"));
  assert.ok(B.lineSingsWord("the parking lights", "parking"));
});

test("every scrap dealt prints the number of songs the index holds, and has a line to be cut from", () => {
  const rng = mulberry32(3);
  for (let i = 0; i < 300; i++) {
    const p = B.buildOnlyHerePuzzle(shelf, wordIndex, rng, 120, null, { tight: i % 10 > 0 });
    for (const c of p.hand) {
      assert.equal(c.count, wordIndex.get(c.key).size, c.word);
      assert.ok(B.onlyLine(p.song, c.key), `${p.song.title} has no line for ${c.word}`);
    }
  }
});

/* ---------- The deal ---------- */

test("Only Here opens on one easy page and deals the closer hand from the second", () => {
  assert.equal(ONLY_WIDE_PAGES, 1);
  const asked = [];
  for (const bonusRound of [1, 2, 3]) lift(APP, "buildBonusPuzzle", { bonusGame: { id: "only-here" }, bonusRound, ONLY_WIDE_PAGES,
    bonusSongs: () => [], bonusRecentSongs: [], bonusRecentAlbums: [], bonusRecentFakes: [], onlyDealt: new Set(),
    buildOnlyHerePuzzle: (...a) => { asked.push(a[5].tight); } }).buildBonusPuzzle();
  assert.deepEqual(asked, [false, true, true]);
});

test("no other word in an Only Here hand pays what the rarest one does", () => {
  const rng = mulberry32(11);
  for (let r = 0; r < 60; r++) {
    const rec = new Set(), words = new Set();
    for (let n = 1; n <= 10; n++) {
      const p = B.buildOnlyHerePuzzle(shelf.filter((s) => !rec.has(s.title)), wordIndex, rng, 120, rec, { tight: n > ONLY_WIDE_PAGES, words });
      assert.ok(p, "the deal never fails");
      const best = p.hand[p.optimal[0]];
      for (const c of p.hand) if (c !== best) assert.ok(c.points < best.points, `${p.song.title}: ${best.word} ${best.count}, ${c.word} ${c.count}`);
      rec.add(p.song.title);
      p.hand.forEach((c) => words.add(c.key));
    }
  }
});

test("no two cards of a Then What pick are the same line with a word or a lead-in changed", () => {
  const key = (l) => normalizeLyric(stripLyricBrackets(l)) || normalizeLyric(l);
  const edits = (a, b) => {
    let row = b.map((_, j) => j + 1);
    a.forEach((x, i) => { let diag = i, left = i + 1; row = row.map((up, j) => { const v = Math.min(up + 1, left + 1, diag + (x === b[j] ? 0 : 1)); diag = up; left = v; return v; }); });
    return row[row.length - 1];
  };
  const rng = mulberry32(5);
  for (let i = 0; i < 400; i++) {
    const p = B.buildChainPuzzle(shelf, rng, 120, null, { cross: i % 2 === 1 });
    assert.ok(p, "the deal never fails");
    for (const { cards } of p.picks) for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) {
      const x = key(cards[a].text), y = key(cards[b].text), said = `${p.song.title}: "${x}" / "${y}"`;
      assert.ok(!` ${x} `.includes(` ${y} `) && !` ${y} `.includes(` ${x} `), said);
      assert.ok(edits(x.split(" "), y.split(" ")) >= 2, said);
    }
  }
});

/* ---------- Then What, the page ---------- */

const pick = (env) => {
  const armed = [], dealt = [], sr = { textContent: "" };
  lift(APP, "judgeChain", {
    bonusLocked: false, chainBusy: false, chainStep: 0, chainPage: 0, chainNow: 0, chainRun: 0, chainTaken: [], bonusEndless: false,
    bonusPuzzle: { picks: [{ cards: [{ text: "the true line", right: true }, { text: "a decoy" }] }] },
    CHAIN_PICKS: 4, CHAIN_PAY: [1, 1, 1, 1], CHAIN_BEAT_RIGHT_MS: 350, CHAIN_BEAT_WRONG_MS: 780, censor: (s) => s, asSentence: (t) => (/[.!?]["”]?$/.test(t) ? t : `${t}.`),
    motionReduced: () => false, animInstant: () => false, performance: { now: () => 0 }, bonusClockDeadline: 0,
    armChainBeat: (_, ms) => armed.push(ms), renderChainCards: () => dealt.push(1),
    $: (id) => (id === "bonusSr" ? sr : { querySelectorAll: () => [] }), ...env,
  }).judgeChain(env.tap ?? 1);
  return { armed, dealt: dealt.length, said: sr.textContent };
};

test("Reduced motion keeps the pause that reads the marks on a Then What pick, and Instant skips it", () => {
  assert.deepEqual(pick({ motionReduced: () => true }).armed, [780]);
  assert.deepEqual(pick({ motionReduced: () => true, tap: 0 }).armed, [350]);
  const now = pick({ animInstant: () => true });
  assert.deepEqual([now.armed, now.dealt], [[], 1]);
});

test("the wrong pick that ends an endless run is not told which pick comes next", () => {
  assert.equal(pick({ bonusEndless: true }).said, "Not that one. The next line was the true line. That ends the run.");
  assert.equal(pick({ bonusEndless: true, tap: 0 }).said, "Right. Pick 2 of 4.");
  assert.equal(pick({}).said, "Not that one. The next line was the true line. Pick 2 of 4.");
  const asked = { picks: [{ cards: [{ text: "Were there clues?", right: true }, { text: "a decoy" }] }] };
  assert.equal(pick({ bonusPuzzle: asked }).said, "Not that one. The next line was Were there clues? Pick 2 of 4.", "a line that ends itself takes no full stop");
});

test("a Then What page the clock ended says so, and any other short page is a broken chain", () => {
  const settled = (took) => {
    let said;
    const env = { bonusGame: { id: "then-what" }, bonusTimed: () => false, $: () => null, chainTaken: took.map((picked) => ({ picked, right: picked === 0 })),
      chainPage: took.filter((x) => x === 0).length, CHAIN_PAGE: 4, CHAIN_PICKS: 4,
      settleBonusRound: (ok, detail, isTimeout) => { said = [env.bonusBannerText(ok, isTimeout), text(detail)]; } };
    lift(APP, ["settleChain", "chainDetail", "bonusBannerText"], env).settleChain();
    return said;
  };
  assert.deepEqual(settled([0, 0, 0, 0]), ["sung it straight through", "4 of 4 lines"]);
  assert.deepEqual(settled([0, 1, 0, 0]), ["the chain broke", "3 of 4 lines"]);
  assert.deepEqual(settled([-1, -1, -1, -1]), ["the page ran out", "0 of 4 lines"]);
  assert.deepEqual(settled([1, 0, -1, -1]), ["the page ran out", "1 of 4 lines"]);
});

test("Then What names its sections in the verse alone, and says on the endless page what a miss costs", () => {
  const page = (bonusEndless) => {
    const body = { innerHTML: "" };
    lift(APP, ["renderBonusRound", "bonusSongHead"], { bonusGame: { id: "then-what" }, bonusEndless, escapeHtml, censor: (s) => s,
      isRuthlessRun: () => false, bonusPuzzle: { song: { title: "cardigan", album: "folklore" }, anchor: { label: "Verse 3" } },
      $: (id) => (id === "bonusPlayBody" ? body : null) }).renderBonusRound();
    return body.innerHTML;
  };
  assert.match(page(false), /<p class="bg-ask">tap the line that comes next<\/p>/);
  assert.match(page(true), /<p class="bg-ask">tap the next line\. one miss ends it<\/p>/);
  assert.match(page(false), /class="bg-sheet-meta">folklore</);
  assert.doesNotMatch(page(false), /verse 3/i);
});

/* ---------- Only Here, the page ---------- */

const hand = [{ word: "outskirts", key: "outskirts", count: 1, points: 5 }, { word: "Party", key: "party", count: 17, points: 1 },
  { word: "round", key: "round", count: 13, points: 1 }];

test("a right word says only what it paid, and any other is counted", () => {
  const detail = (i, bonusEndless) => text(lift(APP, "onlyDetail", { bonusEndless, escapeHtml, censor: (s) => s }).onlyDetail({ ...hand[i], best: i === 0 }));
  assert.equal(detail(0, false), "5 points");
  assert.equal(detail(0, true), "");
  assert.equal(detail(1, false), "party · in 17 songs · 1 point");
  assert.equal(detail(1, true), "party · in 17 songs");
});

test("a scrap says what both of its numbers are, and holds a mark against the word it touches", () => {
  const scraps = (reveal, bonusEndless = false) => {
    const wrap = { innerHTML: "", querySelectorAll: () => [] };
    lift(APP, "renderOnlyHand", { $: () => wrap, bonusPuzzle: { song: { title: "x" }, hand, optimal: [0] }, onlyPlayed: null, bonusEndless,
      onlyCuts: () => [{ pre: "on the ", post: " of" }, { pre: "see the ", post: ", the" }, { pre: "globe '", post: " and" }],
      escapeHtml, censor: (s) => s, scrapTear: () => "", measureText: (s) => s.length * 40 }).renderOnlyHand(reveal);
    return wrap.innerHTML;
  };
  const counts = (html) => [...html.matchAll(/bg-scrap-count">(.*?)<\/span>/g)].map((m) => text(m[1]));
  assert.deepEqual(counts(scraps(true)), ["only here +5", "17 songs +1", "13 songs +1"]);
  assert.deepEqual(counts(scraps(true, true)), ["only here", "17 songs", "13 songs"]);
  assert.deepEqual(counts(scraps(false)), []);
  assert.deepEqual([...scraps(false).matchAll(/class="bg-scrap-word([^"]*)"/g)].map((m) => m[1]), ["", " is-shut-r", " is-shut-l"]);
  // A word is told how wide it is, which is what keeps a long one inside a small phone's scrap.
  assert.deepEqual([...scraps(false).matchAll(/--w:([\d.]+)/g)].map((m) => +m[1]), [3.6, 2, 2]);
  assert.match(read("../styles.css"), /\.bg-scrap-word \{[^}]*font-size: min\(1em, calc\(\(100cqi - 10px\) \/ var\(--w\)\)\)/);
});

test("the hand turns over where it lies, so the instruction over it keeps its room", () => {
  assert.doesNotMatch(liftSource(APP, "revealOnlyHere"), /bg-ask|\.remove\(\)/);
  assert.match(liftSource(APP, "settleBonusRound"), /\.bg-ask"\)\.forEach\(\(el\) => \{ el\.style\.visibility = "hidden"; \}\)/);
});

test("the second half of a double tap does not ask about a word, and a reader's tap does", () => {
  const held = [];
  const run = (ms, byTap = true) => {
    const panel = { dataset: { at: "0" }, innerHTML: "", querySelector: () => null }, tip = { gone: false, remove() { this.gone = true; } };
    held.length = 0;
    lift(APP, "focusOnlyCard", { bonusPuzzle: { song: { title: "x" }, hand }, performance: { now: () => 5000 + ms }, onlyTurnedAt: 5000,
      $: (id) => ({ bonusOnlyFocus: panel, bonusOnlyTip: tip, bonusHand: { querySelectorAll: () => [] } })[id],
      pauseAutoAdvanceForReading: () => held.push(1), escapeHtml, censor: (s) => s, onlyLine: () => null, countWord: String }).focusOnlyCard(1, byTap);
    return [+panel.dataset.at, held.length, tip.gone];
  };
  assert.deepEqual(run(120), [0, 0, false]);
  assert.deepEqual(run(500), [1, 1, true]);
  assert.deepEqual(run(0, false), [1, 0, false], "the page's own opening focus is no tap");
});

test("the note that the scraps can be tapped is on page one alone", () => {
  const under = (bonusRound) => {
    let html = "";
    lift(APP, "revealOnlyHere", { bonusRound, performance: { now: () => 0 }, bonusPuzzle: { optimal: [0] }, onlyPlayed: null,
      $: (id) => (id === "bonusHand" ? { insertAdjacentHTML: (_, h) => { html += h; } } : { querySelector: () => null }) }).revealOnlyHere();
    return html;
  };
  assert.match(under(1), /tap any word to see who sings it/);
  assert.doesNotMatch(under(2), /tap any word/);
});

test("the back cover prints the rarest word on every page missed, and Then What's count out of four", () => {
  const row = (env, ok, isTimeout = false) => {
    const bonusLog = [];
    lift(APP, ["settleBonusRound", "pageKept"], { bonusLog, bonusRound: 1, BONUS_ROUNDS: 10, bonusScore: 0, ruthlessShown: 0, bonusEndless: false,
      nashvillePassed: false, isRuthlessRun: () => false, shortAlbum: (a) => a, SONG_ERA_AT_REVEAL: new Set(),
      settings: { autoAdvance: false }, $: () => ({ querySelectorAll: () => [], remove() {}, addEventListener() {}, innerHTML: "", value: "" }), CHAIN_PAGE: 4, ...env }).settleBonusRound(ok, "", isTimeout);
    return bonusLog[0];
  };
  const note = (...a) => row(...a).note;
  const only = (i, extra) => ({ bonusGame: { id: "only-here" }, bonusPuzzle: { song: { title: "x", album: "y" }, hand, optimal: [0] },
    onlyPlayed: i === null ? null : { ...hand[i], i, best: i === 0 }, bonusPageScore: () => (i === null ? 0 : hand[i].points), ...extra });
  assert.equal(note(only(0), true), "outskirts");
  assert.equal(note(only(1), false), "outskirts", "not the word that was tapped instead");
  assert.equal(note(only(null), false, true), "outskirts");
  assert.equal(note(only(0, { bonusEndless: true }), true), "outskirts");
  assert.equal(note(only(1, { bonusEndless: true }), false), "outskirts");
  // What it paid stands beside the word in a column of its own, on a miss too, since every card pays something.
  assert.deepEqual([[0, true], [1, false], [null, false]].map(([i, ok]) => row(only(i), ok).pts), [hand[0].points, hand[1].points, 0]);
  assert.equal(row(only(1), false).of, hand[0].points, "after what the word on the row would have paid");
  assert.equal("pts" in row(only(0, { bonusEndless: true }), true), false, "an endless page is worth one page");
  const chain = { bonusGame: { id: "then-what" }, bonusPuzzle: { song: { title: "x", album: "y" } }, bonusPageScore: () => 3 };
  assert.equal(note(chain, false), "3 of 4");
  assert.equal(note({ ...chain, bonusEndless: true }, false), "y");
  // Held whole beside a long title, like any other count.
  const isCount = new RegExp(liftSource(APP, "endBonusRun").match(/: \/(\^\\d\+ .*?\$)\/\.test\(t\.note\) \? " is-count"/)[1]);
  for (const n of ["3 of 4", "4 pts", "2 peeled"]) assert.match(n, isCount);
  assert.doesNotMatch("outskirts", isCount);
});

test("a line of the verse is a block from the moment it is inked in, so the next pick never breaks it elsewhere", () => {
  const css = read("../styles.css");
  assert.match(css, /\n  \.bg-chain-row \.bg-chain-text \{ display: block; \}/);
  assert.match(css, /\n  \.bg-chain-row\.is-new \.bg-chain-text \{ animation: [^;}]*; \}/);
});

test("a struck line takes the page's own pencil, so it is there at night too", () => {
  const css = read("../styles.css");
  const rule = (sel) => css.match(new RegExp(`\\n  ${sel.replace(/[.\s]/g, (c) => (c === "." ? "\\." : "\\s"))} \\{([^}]*)\\}`))[1];
  assert.match(rule(".bg-chain-row.is-miss .bg-chain-text"), /color: var\(--ink-soft\)/);
  assert.match(rule(".bg-chain-row.is-miss s"), /var\(--ink-soft\)/);
  assert.match(rule(".bg-chain-card"), /min-height: 44px/);
  assert.match(rule(".bg-scrap-count"), /white-space: nowrap/);
});
