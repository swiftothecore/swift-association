// Bugs found in the challenge rules, the round's chrome and the results page, each run against the
// code lifted out of the source.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import * as bonus from "../js/bonus.js";
import { CHALLENGE_BY_ID, ALBUM_COLORS, CB_ALBUM_COLORS } from "../js/config.js";

const APP = "../../js/app.js";
const { sungTitle } = bonus;
const catalogue = JSON.parse(readFileSync(new URL("../data/songs.json", import.meta.url), "utf8"));
const linesOf = (title) => catalogue.flatMap((a) => a.songs).find((s) => s.title === title).sections.flatMap((x) => x.lines);

/* ---------- Whose Line? ---------- */

test("Whose Line? never deals a line that sings its song's title in other spelling", () => {
  const { lineHoldsTitle } = lift(APP, "lineHoldsTitle", { sungTitle });
  for (const [title, said] of [
    ["22", "But I'm feelin' twenty-two"],
    ["the 1", "If you would've been the one"],
    ["imgonnagetyouback", "I'm gonna get you back"],
    ["Mary's Song (Oh My My My)", "In the sky, oh, my, my, my"],
    ["I Can Fix Him (No Really I Can)", "No, really, I can"],
    ["Castles Crumbling", "My castle's crumbling down"],
  ]) {
    assert.ok(linesOf(title).includes(said), `${title} no longer sings "${said}"`);
    assert.equal(lineHoldsTitle(said, { title }), true, title);
  }
  // A short title closed up turns up inside other words, and those lines are fair.
  assert.equal(lineHoldsTitle("Some of them came home", { title: "ME!" }), false);
  assert.equal(lineHoldsTitle("We were both young when I first saw you", { title: "Love Story" }), false);
});

/* ---------- Sea of Songs ---------- */

test("Sea of Songs does not spend two decoy tiles on two pressings of one song", () => {
  const song = (title, lyrics = "nothing here") => ({ title, lyrics });
  const well = song("All Too Well"), ten = song("All Too Well (10 Minute Version)"), clean = song("Clean"), right = song("Lover", "love");
  well._family = ten._family = well; clean._family = clean; right._family = right;
  const env = {
    currentSongs: [right], currentWord: "love", shuffle: (l) => l.slice(), SEA_GRID_SIZE: 16, SEA_MIN_VALID: 2, SEA_MAX_VALID: 4,
    seaMinValidNow: () => 2, seaMaxValidNow: () => 4, effectiveStrict: () => false, wordRegex: () => /\blove\b/i,
    releasedSongs: () => [well, ten, clean, right], Math, Set, albumsFirst: () => 0, nearForm: () => "",
  };
  lift(APP, ["buildSeaGrid", "oneVersionEach", "leanSingers", "clearOfWord"], env);
  env.buildSeaGrid();
  assert.deepEqual(env.seaTiles.map((t) => t.song.title), ["Lover", "All Too Well", "Clean"]);
});

/* ---------- The Smallest Song ---------- */

test("switching Reduce motion on stops the tiny word where it stands", () => {
  let reduced = false, legs = 0, cancelled = 0;
  const el = { textContent: "gold", animate: () => ({ n: ++legs, cancel() { cancelled++; } }), getAnimations: () => [{ cancel: () => { cancelled++; } }] };
  const env = { tinyLeg: null, motionReduced: () => reduced, Math };
  lift(APP, "tinyWander", env).tinyWander({ dataset: { tiny: "1" }, clientHeight: 84 }, el, "gold", 120, { x: 0, y: 0, r: 0 });
  env.tinyLeg.onfinish();
  assert.equal(legs, 2);
  reduced = true;
  env.tinyLeg.onfinish();
  assert.equal(legs, 2, "another leg was drawn with Reduce motion on");
  assert.equal(env.tinyLeg, null);
  assert.ok(cancelled > 0, "the last leg's offset was left on the word");
});

/* ---------- Choose Your Path's fork ---------- */

test("Home Turf's two panels hand keyboard focus to each other", () => {
  const button = (dataset = {}) => ({ dataset, on: {}, addEventListener(t, fn) { this.on[t] = fn; } });
  const turf = button({ perk: "turf" }), back = button();
  const ov = { innerHTML: "", querySelector: () => back,
    querySelectorAll: (q) => (q === "[data-perk]" && /data-perk/.test(ov.innerHTML) ? [turf] : []) };
  const moves = [];
  const perk = { id: "turf", name: "Home Turf", desc: "x" };
  const env = {
    document: { querySelector: () => null, createElement: () => ov }, $: () => ({ appendChild() {} }),
    dealPathOffer: () => [perk], PERK_BY_ID: { turf: perk }, perkMark: () => "", escapeHtml: String, forkPageSaid: () => "",
    STUDIO_ALBUMS: ["Red"], albumWordMap: { Red: ["gold"] }, albumColor: () => "#a32a2a",
    turfScene: null, TURF_SCENES: ["signs", "quilt"], turfSlab: () => "", legTufts: () => "", sleeveName: String,
    redrawKeepingFocus: (root, b, sel, draw) => { draw(); moves.push([b === turf ? "turf" : "back", sel[0]]); },
  };
  lift(APP, "showPathFork", env).showPathFork(4);
  turf.on.click();
  assert.match(ov.innerHTML, /cpa-album/);
  back.on.click();
  assert.match(ov.innerHTML, /data-perk="turf"/);
  assert.deepEqual(moves, [["turf", ".cpa-album"], ["back", '[data-perk="turf"]']]);
});

/* ---------- What the cards say ---------- */

test("the dark chain does not promise to leave out the words it deals", () => {
  const dark = CHALLENGE_BY_ID["wrapped-chain"].hard;
  assert.equal(dark.pool, null);                     // Normal's pool, which holds every one of Easy's
  assert.equal(dark.extra, null);                    // so the base card's "common words" is not carried over
  assert.doesNotMatch(dark.desc, /no easy words/);
});

test("Thirty-One asks for what it is judged on: page 31 cleared, not reached", () => {
  const c = CHALLENGE_BY_ID["thirty-one"];
  // Missing on page 31 is reaching it, and the judge calls that a loss.
  const env = { round: 31, lives: 0, score: 30 };
  assert.equal(lift(APP, "challengeWinCheck", env).challengeWinCheck(c), false);
  for (const words of [c.tagline, c.desc, c.win]) assert.doesNotMatch(words, /reach/i);
});

/* ---------- Settings over a finished run ---------- */

test("the album palette and the censor redraw the strand of the run on the results page", () => {
  const drawn = [];
  const env = {
    SETTINGS_DRAWN_IN: new Set(["colorBlindAlbums", "censorExplicit", "clock"]),
    screens: Object.fromEntries(["start", "game", "bonusplay", "results"].map((k) => [k, { classList: { contains: (c) => k === "results" && c === "active" } }])),
    finishedStrand: { results: [true], albums: ["Red"], opts: { colors: ALBUM_COLORS, hinted: [] } },
    postmarkAt: "then", albumPalette: () => CB_ALBUM_COLORS, applyAgainBtnLabel() {}, multiRuleActive: () => false, dailyResultIsSealed: () => false, braceletMemoryOpen: () => false,
    $: (id) => (id === "verseAnthology" ? { style: { display: "none" }, classList: { contains: () => false } } : { hidden: true }),
    renderFinishedBracelet: (r, a, o) => drawn.push(o),
  };
  const has = (n) => new RegExp(`^function ${n}\\(`, "m").test(readFileSync(new URL("../js/app.js", import.meta.url), "utf8"));
  lift(APP, ["redrawUnderSettings", "repaintFinishedBracelet", "retintMultiBeads"].filter(has), env);
  env.redrawUnderSettings("clock");
  assert.equal(drawn.length, 0);
  env.redrawUnderSettings("colorBlindAlbums");
  env.redrawUnderSettings("censorExplicit");
  assert.equal(drawn.length, 2);
  assert.equal(drawn[0].colors, CB_ALBUM_COLORS);
  assert.equal(drawn[0].postmarkAt, "then", "the run's finishing time moved");
});

test("a multi page's bead reads its songs' colours again when the palette is switched", () => {
  const env = {
    multiRuleActive: () => true, albumColor: (a) => CB_ALBUM_COLORS[a], roundResults: [true, false, true],
    roundAlbums: ["Red", null, "Lover"], roundMultiNamed: [[{ album: "1989" }], [{ album: "Red" }], [{ album: "Lover" }]],
    roundBeadTints: ["#a32a2a", null, "#111111"], Array,
  };
  lift(APP, ["retintMultiBeads", "bandOf"], env).retintMultiBeads();
  assert.deepEqual(env.roundBeadTints, [[CB_ALBUM_COLORS["1989"], CB_ALBUM_COLORS.Red], null, CB_ALBUM_COLORS.Lover]);
});

/* ---------- The offers laid over a verdict ---------- */

test("a fork and a bank offer take the verdict under them out of the keyboard's way", () => {
  const ov = () => ({ innerHTML: "", dataset: {}, querySelectorAll: () => [], querySelector: () => null });
  const over = (name, args, env) => {
    const feedback = { inert: false };
    lift(APP, name, {
      document: { querySelector: () => null, createElement: ov }, $: (id) => (id === "feedback" ? feedback : { appendChild() {} }), ...env,
    })[name](...args);
    return feedback.inert;
  };
  assert.equal(over("showPathFork", [4], { dealPathOffer: () => [] }), true);
  assert.equal(over("showDevilFork", [4], { dealDevilOffer: () => [], devilCursesTaken: [] }), true);
  assert.equal(over("riskOverlay", [{ title: "", sub: "", cards: [] }, () => {}], {}), true);
  assert.match(readFileSync(new URL("../js/app.js", import.meta.url), "utf8"), /\$\("feedback"\)\.inert = false;/);
});

test("Crowd Pleaser says what it deals: common words, not popular songs", () => {
  const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
  const perk = app.match(/\{ id: "crowd",[^\n]*/)[0];
  assert.match(perk, /common ones, each sung in ten songs or more", apply: \(\) => \{ perkCrowd = true; \}/);
  assert.match(app, /if \(perkCrowd\) \{[^]{0,200}?n >= 10 && n <= 20/);   // what that lever deals from
  assert.doesNotMatch(perk, /popular songs/);
});

/* ---------- The margin on the last verdict ---------- */

test("the slips line stops counting pages once the last one is judged", () => {
  const said = (over, won, left) => {
    const wrap = { dataset: {}, style: {}, innerHTML: "", classList: { toggle() {} } };
    lift(APP, ["targetMetStamp", "renderChallengeMargin"], {
      $: () => null, challengeSlips: () => ({ left, of: 4, note: "a song from another album uses one" }), ensureChallMargin: () => wrap,
      runOver: () => over, challengeWinCheck: () => won, currentChallenge: { rule: "x" }, tallyMarks: () => "",
      MARGIN_ECHO: new Set(), challengeTally: () => ({ got: 9, need: 9, unit: "pages cleared" }), escapeHtml: String,
      deadRunReason: () => "Play it out. Quitting banks nothing.", comboRuleActive: () => false, roundLocked: false,
    }).renderChallengeMargin();
    return wrap.innerHTML;
  };
  // Won with nothing to spare on page thirteen: it warned that one more miss would lose it.
  assert.doesNotMatch(said(true, true, 0), /lose one|to spare/);
  assert.doesNotMatch(said(true, true, 2), /uses one/);
  // Lost there: there is nothing to play out, and quitting on it files the run.
  assert.match(said(true, false, -1), /out of reach now/);
  assert.doesNotMatch(said(true, false, -1), /Play it out|Quitting/);
  // Mid-run it reads as before.
  assert.match(said(false, false, -1), /Play it out/);
  assert.match(said(false, false, 0), /no pages to spare.*lose one and the target is out of reach/);
  assert.match(said(false, false, 2), /2 pages to spare.*a song from another album uses one/);
});
