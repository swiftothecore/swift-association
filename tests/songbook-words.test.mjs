// The Songbook's Words tab: what a word's card counts, and what it must never give away.
import test from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";
import { mulberry32, fnv1a, escapeHtml } from "../js/util.js";
import { scarfStitch } from "../js/scarf.js";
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
  lift("../../js/app.js", ["sbWordEntry", "sbWordShare", "sbWordCount", "sbWordFound", "sbTally", "sbCardHTML"], env);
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

test("a word with every song used says so and asks for nothing more", () => {
  const env = card(), html = env.sbCardHTML(env.sbWordEntry("gold", { Daylight: 1, Dress: 1, "Hidden Answer": 1 }));
  assert.match(html, /<b>all 3<\/b> found/);
  assert.doesNotMatch(html, /sb-card-left/);
});
