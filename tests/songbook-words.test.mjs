// The Songbook's Words tab: what a word's card counts, and what it must never give away.
import test from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";
import { mulberry32, fnv1a, escapeHtml } from "../js/util.js";
import { scarfSwatch, scarfInk } from "../js/scarf.js";
import { wordLink } from "../js/sentlinks.js";
import { wordRegex, extractLineWithWord, highlightWord } from "../js/match.js";
import { MODES } from "../js/config.js";

const song = (title, lyrics, extra = {}) => ({ title, lyrics, ...extra });
function card(over = {}) {
  const daylight = song("Daylight", "first line\nit is golden"), dress = song("Dress", "a golden mark");
  const live = song("Dress (Live)", "a golden mark", { _family: dress });
  const demo = song("Demo", "gold on tape", { _unreleased: true });
  const allSongs = [daylight, dress, live, song("Hidden Answer", "all that gold"), demo], released = allSongs.filter((s) => !s._unreleased);
  const env = {
    allSongs, Map, Set, Object, Math, mulberry32, fnv1a, escapeHtml, wordRegex, extractLineWithWord, highlightWord, scarfSwatch,
    censor: String, fmtN: String, SB_LINES: 6, sbWordAll: false,
    songsContainingWord: () => released, wordBuckets: { easy: [] }, pickedMode: MODES.medium, playableWords: ["gold"], wordLink, plural: (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`,
    // Normal and the levels above it take no song with the word in its title. Here that is the hidden one, where a test asks.
    inTitle: [], validSongs: (word, strict, noTitle) => released.filter((s) => !(noTitle && env.inTitle.includes(s.title))), ...over,
  };
  lift("../../js/app.js", ["songsSinging", "sbWordEntry", "sbWordShare", "sbWordCount", "sbWordFound", "sbTally", "sbBarredHere", "sbTakenBy", "sbAskText", "sbLine", "sbLineAt", "sbCardHTML", "sbWordLists"], env);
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

test("a word answered only with an unreleased song is palest blue wherever it is drawn, and its question says so", () => {
  const env = card(), e = env.sbWordEntry("gold", { Demo: 1 });
  assert.match(env.sbWordCount(e), /<b>0<\/b> of 3 songs/);
  assert.ok(env.sbWordCount(e).includes(`--c:${scarfInk(0.0001)}`));
  assert.match(env.sbAskText(e), /^I can only think of an unreleased Taylor Swift song with the word “gold” in it\. There are 3 she’s released\. What have you got\?\n/);
  assert.ok(!env.sbWordCount(env.sbWordEntry("gold", {})).includes("--c:"), "one not answered at all is blank");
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
  assert.doesNotMatch(html, /more song|data-sb-play/);
});

test("a word with one song says it is the only one, and never \"all 1\"", () => {
  const env = card();
  assert.equal(env.sbWordFound({ got: 1, total: 1 }), "its <b>only</b> song");
  assert.equal(env.sbWordFound({ got: 0, total: 1 }), "<b>0</b> of 1 song");
  assert.equal(env.sbWordFound({ got: 2, total: 2 }), "<b>all 2</b> found");
});

test("one use of a song has no stroke beside it, and a screen reader is still told", () => {
  const { sbTally } = card();
  assert.doesNotMatch(sbTally(1, "x"), /<svg/);
  assert.match(sbTally(1, "x"), /sr-only">once</);
  assert.match(sbTally(2, "x"), /aria-label="2 times"/);
});

test("a card plays its word, and says Relaxed where the difficulty chosen would turn every song left away", () => {
  const foot = (over, counts = { Daylight: 1, Dress: 1 }) => { const env = card(over), html = env.sbCardHTML(env.sbWordEntry("gold", counts)); return html.slice(html.indexOf("sb-card-left")).replace(/<button[^>]*>/g, " [").replace(/<\/button>/g, "]").replace(/<[^>]*>/g, "").replace(/^[^>]*>/, "").trim(); };
  assert.equal(foot({}), "1 more song sings it [play this word] [ask a friend]", "a song left that Normal takes");
  const barred = { inTitle: ["Hidden Answer"] };
  assert.equal(foot(barred), "1 more song sings it, and only Relaxed and Lyricist take it [play it on Relaxed] [ask a friend]");
  assert.equal(foot({ ...barred, wordBuckets: { easy: ["gold"] } }), "1 more song sings it, and only Easy, Relaxed, and Lyricist take it [play it on Relaxed] [ask a friend]");
  assert.equal(foot({ inTitle: ["Hidden Answer", "Dress", "Dress (Live)"] }, { Daylight: 1 }), "2 more songs sing it, and only Relaxed and Lyricist take them [play it on Relaxed] [ask a friend]");
  assert.equal(foot(barred, { Daylight: 1 }), "2 more songs sing it [play this word] [ask a friend]", "one of the two is taken on Normal");
  for (const id of ["easy", "relaxed", "lyricist"]) assert.equal(foot({ ...barred, pickedMode: MODES[id] }), "1 more song sings it [play this word] [ask a friend]", `${id} takes it, so there is nothing to say`);
  assert.equal(foot({}, {}), "3 songs sing it [play this word] [ask a friend]", "a word not answered yet has no \"more\"");
});

test("a song pressed on a card opens at the line the card shows", () => {
  const sections = [{ lines: ["Goldie knows", ""] }, { lines: ["nothing here", "all that gold "] }], said = song("Two Forms", "Goldie knows\n\nnothing here\nall that gold", { sections });
  const env = card();
  assert.equal(env.sbLine(said, "gold"), "all that gold");
  assert.deepEqual(env.sbLineAt(said, "gold"), [1, 1]);
  assert.deepEqual(env.sbLineAt(said, "silver"), []);
});

test("the lists of words are only there once they are worth reading", () => {
  const entry = (left, share = 0) => ({ list: [1], got: share ? 1 : 0, total: 1, left: Array(left).fill("song") });
  const many = (n) => Array.from({ length: n }, (_, i) => `w${i}`), lists = (n, left) => {
    const words = many(n);
    return card({ SB_LETTERS_FROM: 25, SB_BARE_FROM: 100, playableWords: many(120), byAlphabet: (a, b) => a.localeCompare(b) }).sbWordLists(words, new Map(words.map((w, i) => [w, entry(i < left ? 1 : 2, i === 0)])));
  };
  assert.deepEqual(Object.keys(lists(24, 24)), ["answered"], "too few words for the letters");
  assert.deepEqual(Object.keys(lists(30, 0)), ["answered"], "no word is one song short");
  assert.deepEqual(Object.keys(lists(30, 4)), ["answered", "short"]);
  const all = lists(100, 4);
  assert.deepEqual(Object.keys(all), ["answered", "short", "bare"]);
  assert.deepEqual([all.short.words.length, all.bare.words.length], [4, 20]);
  assert.equal(all.answered.heads(["w0", "w1"], 31), "<i>2</i> of 31 answered, <i>1</i> finished");
  assert.equal(all.bare.heads(["w101"], 1), "<i>1</i> of 1 word not answered yet");
  assert.equal(all.short.heads(["w1"]), "<i>1</i> word, A to Z");
  assert.deepEqual(Object.keys(lists(120, 0)), ["answered"], "every word answered");
});

test("what a card asks a friend counts the songs and never names one", () => {
  const { sbAskText } = card();
  const said = (got, total) => sbAskText({ word: "gold", got, total, list: [{ song: song("Daylight", "") }] }), link = "\nhttps://swiftassociation.com/word/gold";
  assert.equal(said(0, 17), "I can’t think of a Taylor Swift song with the word “gold” in it. There are 17. What have you got?" + link);
  assert.equal(said(0, 1), "I can’t think of a Taylor Swift song with the word “gold” in it. There is only 1. What have you got?" + link);
  assert.equal(said(1, 17), "I can only think of 1 Taylor Swift song with the word “gold” in it. There are 17. What have you got?" + link);
  assert.equal(said(4, 17), "I can only think of 4 Taylor Swift songs with the word “gold” in them. There are 17. What have you got?" + link);
  assert.equal(said(1, 1), "I know the only Taylor Swift song with the word “gold” in it. Do you?" + link);
  assert.equal(said(2, 2), "I know both Taylor Swift songs with the word “gold” in them. Can you name them?" + link);
  assert.equal(said(3, 3), "I know all 3 Taylor Swift songs with the word “gold” in them. How many can you name?" + link);
});

test("Left and Right walk the letters that have words, and stop at the ends", () => {
  let heads = [];
  const press = (key, { at = 1, focus = null, ...over } = {}) => {
    const clicked = [], focused = [];
    heads = [];
    const letters = ["A", "C", "G"].map((c, i) => ({
      getAttribute: () => String(i === at), click: () => clicked.push(c), focus: () => focused.push(c),
    }));
    const body = {};
    const env = {
      songbookTab: "words", browseKeyIsFree: () => true, document: { body, activeElement: focus === null ? body : letters[focus] },
      screens: { songbook: { inert: false, classList: { contains: () => true } } },
      $: () => ({ querySelectorAll: () => letters, querySelector: (q) => ({ getBoundingClientRect: () => ({ top: 10 }), blur: () => heads.push(q) }) }), ...over,
    };
    lift("../../js/app.js", ["handleLetterArrow"], env);
    env.handleLetterArrow({ key, preventDefault() {} });
    return [clicked.join(""), focused.join("")];
  };
  assert.deepEqual(press("ArrowRight"), ["G", ""]);
  assert.deepEqual(heads, [".sb-letter-head"], "the keyboard's place is the new letter's heading, so the next Tab is its first word, and nothing is marked");
  assert.deepEqual(press("ArrowLeft"), ["A", ""]);
  assert.deepEqual(press("ArrowRight", { at: 2 }), ["", ""]);
  assert.deepEqual(press("ArrowLeft", { at: 0 }), ["", ""]);
  assert.deepEqual(press("ArrowDown"), ["", ""]);
  assert.deepEqual(press("ArrowRight", { focus: 1 }), ["G", "G"], "a focused letter hands focus on");
  assert.deepEqual(heads, []);
  assert.deepEqual(press("ArrowRight", { songbookTab: "songs" }), ["", ""]);
  assert.deepEqual(press("ArrowRight", { browseKeyIsFree: () => false }), ["", ""], "a song open over the page has the keys");
});

test('the list on show is written in the page\'s own entry, and comes back with it', () => {
  const history = { state: { panel: 'songbook' }, replaceState(s) { this.state = s; } };
  const was = { songbookTab: 'words', sbLetter: '', sbWord: 'advice', sbShow: 'bare', sbVisit: 'all',
    songbookBackTab: 'words', songbookBackAlbum: null, songbookBackScrollY: 395 };   // and the door, or a reload came back to another one
  const env = { ...was, history, routing: true, currentRouteSlug: () => 'songbook' };
  lift('../../js/app.js', ['keepSbPlace', 'takeSbPlace'], env);
  env.keepSbPlace();
  assert.equal(history.state.panel, 'songbook');
  Object.assign(env, { songbookTab: 'songs', sbWord: '', sbShow: 'answered', songbookBackTab: 'songs', songbookBackAlbum: 'Red', songbookBackScrollY: 0 });
  env.takeSbPlace();
  assert.deepEqual(Object.fromEntries(Object.keys(was).map((k) => [k, env[k]])), was);
});
