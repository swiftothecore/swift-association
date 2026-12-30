// The Songbook's Words tab: what a word's card counts, and what it must never give away.
import test from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";
import { mulberry32, fnv1a, escapeHtml } from "../js/util.js";
import { scarfStitch } from "../js/scarf.js";
import { wordLink } from "../js/sentlinks.js";
import { wordRegex, extractLineWithWord, highlightWord } from "../js/match.js";

const song = (title, lyrics, extra = {}) => ({ title, lyrics, ...extra });
function card(over = {}) {
  const daylight = song("Daylight", "first line\nit is golden"), dress = song("Dress", "a golden mark");
  const live = song("Dress (Live)", "a golden mark", { _family: dress });
  const demo = song("Demo", "gold on tape", { _unreleased: true });
  const allSongs = [daylight, dress, live, song("Hidden Answer", "all that gold"), demo];
  const env = {
    allSongs, Map, Set, Object, Math, mulberry32, fnv1a, escapeHtml, wordRegex, extractLineWithWord, highlightWord, scarfStitch,
    censor: String, fmtN: String, SB_LINES: 6, sbWordAll: false,
    songsContainingWord: () => allSongs.filter((s) => !s._unreleased), ...over,
  };
  lift("../../js/app.js", ["songsSinging", "sbWordEntry", "sbWordShare", "sbWordCount", "sbWordFound", "sbTally", "sbAskText", "sbCardHTML"], env);
  return env;
}

test("two versions of a song are one song on a word's card, and their answers add up", () => {
  const e = card().sbWordEntry("gold", { "Dress (Live)": 2, Dress: 1, Daylight: 5 });
  assert.deepEqual(e.list.map(({ song: s, n }) => [s.title, n]), [["Daylight", 5], ["Dress", 3]]);
  assert.deepEqual([e.got, e.total], [2, 3]);
});

test("an unreleased song keeps its line but stays out of the count", () => {
  const env = card(), e = env.sbWordEntry("gold", { Demo: 1, Daylight: 1 });
  assert.equal(e.list.length, 2);
  assert.deepEqual([e.got, e.total], [1, 3]);
  assert.match(env.sbCardHTML(e), /Demo \(unreleased\)/);
});

test("a card counts the songs still to find and never names one", () => {
  const env = card(), html = env.sbCardHTML(env.sbWordEntry("gold", { Daylight: 1, "No Longer Here": 4 }));
  assert.match(html, /it is <mark>golden<\/mark>/);
  assert.match(html, /2 more songs sing it/);
  assert.doesNotMatch(html, /Hidden Answer|Dress|No Longer Here/);
});

test("a word with every song used says so", () => {
  const env = card(), html = env.sbCardHTML(env.sbWordEntry("gold", { Daylight: 1, Dress: 1, "Hidden Answer": 1 }));
  assert.match(html, /<b>all 3<\/b> found/);
  assert.match(html, /every song that sings it/);
  assert.doesNotMatch(html, /more song/);
});

test("what a card asks a friend counts the songs and never names one", () => {
  const { sbAskText } = card({ playableWords: ["gold"], wordLink, plural: (n, w) => `${n} ${w}${n === 1 ? "" : "s"}` });
  const said = (got, total) => sbAskText({ word: "gold", got, total, list: [{ song: song("Daylight", "") }] }), link = "\nhttps://swiftassociation.com/word/gold";
  assert.equal(said(0, 17), "I can’t think of a Taylor Swift song with the word “gold” in it. There are 17. What have you got?" + link);
  assert.equal(said(0, 1), "I can’t think of a Taylor Swift song with the word “gold” in it. There is only 1. What have you got?" + link);
  assert.equal(said(1, 17), "I can only think of 1 Taylor Swift song with the word “gold” in it. There are 17. What have you got?" + link);
  assert.equal(said(4, 17), "I can only think of 4 Taylor Swift songs with the word “gold” in them. There are 17. What have you got?" + link);
  assert.equal(said(1, 1), "I know the only Taylor Swift song with the word “gold” in it. Do you?" + link);
  assert.equal(said(2, 2), "I know both Taylor Swift songs with the word “gold” in them. How many can you name?" + link);
  assert.equal(said(3, 3), "I know all 3 Taylor Swift songs with the word “gold” in them. How many can you name?" + link);
});

test("Left and Right walk the letters that have words, and stop at the ends", () => {
  const press = (key, { at = 1, focus = null, ...over } = {}) => {
    const clicked = [], focused = [];
    const letters = ["A", "C", "G"].map((c, i) => ({
      getAttribute: () => String(i === at), click: () => clicked.push(c), focus: () => focused.push(c),
    }));
    const body = {};
    const env = {
      songbookTab: "words", browseKeyIsFree: () => true, document: { body, activeElement: focus === null ? body : letters[focus] },
      screens: { songbook: { inert: false, classList: { contains: () => true } } },
      $: () => ({ querySelectorAll: () => letters, querySelector: () => ({ getBoundingClientRect: () => ({ top: 10 }) }) }), ...over,
    };
    lift("../../js/app.js", ["handleLetterArrow"], env);
    env.handleLetterArrow({ key, preventDefault() {} });
    return [clicked.join(""), focused.join("")];
  };
  assert.deepEqual(press("ArrowRight"), ["G", ""]);
  assert.deepEqual(press("ArrowLeft"), ["A", ""]);
  assert.deepEqual(press("ArrowRight", { at: 2 }), ["", ""]);
  assert.deepEqual(press("ArrowLeft", { at: 0 }), ["", ""]);
  assert.deepEqual(press("ArrowDown"), ["", ""]);
  assert.deepEqual(press("ArrowRight", { focus: 1 }), ["G", "G"], "a focused letter hands focus on");
  assert.deepEqual(press("ArrowRight", { songbookTab: "songs" }), ["", ""]);
  assert.deepEqual(press("ArrowRight", { browseKeyIsFree: () => false }), ["", ""], "a song open over the page has the keys");
});
