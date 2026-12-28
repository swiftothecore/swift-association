// Challenges: each card's stated rule against what the page takes and what the results say.
import test from "node:test";
import assert from "node:assert/strict";
import { lift } from "./helpers/lift.mjs";
import { addedLettersRegex } from "../js/match.js";
import { wordTaken, normalizeLyric } from "../js/util.js";
import { UNRELEASED_ALBUM, STUDIO_ALBUMS } from "../js/config.js";

const APP = "../../js/app.js";

test("Deep Cut is not won on unreleased songs, which its own tally says are no album", () => {
  const run = (albums, album) => {
    const env = { STUDIO_ALBUMS, currentChallenge: { rule: "album5", need: 5, album: album || null },
      roundAlbums: albums, roundResults: albums.map(() => true) };
    lift(APP, ["deepCutLeader", "challengeWinCheck", "challengeTally"], env);
    return { won: env.challengeWinCheck(env.currentChallenge), got: env.challengeTally(env.currentChallenge).got };
  };
  assert.deepEqual(run(Array(5).fill(UNRELEASED_ALBUM)), { won: false, got: 0 });
  assert.deepEqual(run(Array(5).fill(STUDIO_ALBUMS[0])), { won: true, got: 5 });
  assert.deepEqual(run(Array(5).fill(STUDIO_ALBUMS[0]), STUDIO_ALBUMS[1]), { won: false, got: 0 }, "a dealt album counts alone");
});

test("a run already on its target says so, instead of counting more slips than it has pages", () => {
  const line = (rule, need, results) => {
    const wrap = { dataset: {}, style: {}, innerHTML: "", classList: { toggle() {} } };
    const env = { STUDIO_ALBUMS, MARGIN_BLIND: new Set(), MARGIN_ECHO: new Set(), TOTAL_ROUNDS: 13, gameType: "challenge",
      currentChallenge: { rule, target: need, need }, roundResults: results, roundAlbums: results.map(() => "Red"),
      score: results.filter(Boolean).length, sessionRounds: () => 13, runOver: () => results.length === 13,
      ensureChallMargin: () => wrap, $: () => null, tallyMarks: () => "", escapeHtml: String,
      challengeTally: () => null, comboRuleActive: () => false, beadScoredRule: () => false, deadRunReason: () => "play on" };
    lift(APP, ["deepCutLeader", "challengeWinCheck", "challengeSlips", "targetMetStamp", "renderChallengeMargin"], env);
    env.renderChallengeMargin();
    return wrap.innerHTML.replace(/<[^>]+>/g, "");
  };
  const hits = (n) => Array(n).fill(true);
  assert.equal(line("sea", 9, hits(12)), "target met", "page thirteen, nine needed, twelve in hand");
  assert.equal(line("album5", 5, hits(5)), "target met");
  assert.equal(line("sea", 9, hits(8)), "4 pages to spare");
  assert.match(line("album5", 5, hits(4)), /^8 pages to spare · a song from another album uses one$/);
  assert.match(line("sea", 9, [...hits(8), false, false, false, false]), /^no pages to spare/);
  assert.equal(line("sea", 9, hits(13)), "target met");
});

test("Common Thread's judge wants the one word, not a whole line copied off the page", () => {
  const env = { addedLettersRegex, wordTaken, normalizeLyric, lyricVocab: new Set(['love', 'you', 'all', 'night']), commonPuzzle: { word: 'love', accept: new Set(['love']) } };
  const { commonAnswerMatches: takes } = lift(APP, "commonAnswerMatches", env);
  for (const typed of ["it's a love story, baby, just say yes", 'love baby night heart', 'love-hate', 'love you']) assert.equal(takes(typed), false, typed);
  for (const typed of ['love', ' Love ', 'love!', '"loved"', 'loves', "love's"]) assert.equal(takes(typed), true, typed);
  env.commonPuzzle = { word: "New York", accept: new Set(["new york"]) };
  assert.equal(takes("New York"), true);
  assert.equal(takes('welcome to New York'), false);
});

test("Common Thread takes one word, not a handful with the thread somewhere among them", () => {
  const send = (typed, thread = "night") => {
    const env = { settingsPauseActive: false, roundLocked: false, roundClockPending: false, round: 1, enterHeldFor: "",
      gameType: "challenge", currentChallenge: { rule: "common" }, currentMode: {}, addedLettersRegex, wordTaken,
      lyricVocab: new Set(), playableWords: ["night", "New York"], commonPuzzle: { word: thread, lines: [], accept: new Set([thread]) },
      impostorRuleActive: () => false, tapKnowledgeActive: () => false, tapGridActive: () => false, lyricMatch: null,
      $: () => ({ value: typed, style: {} }), roundTimes: [], roundResults: [], roundAlbums: [], roundWords: [], roundSongs: [],
      softRejectFlash: () => { env.rejected = true; }, performance, clockRemaining: () => 2 };
    lift(APP, ["commonRuleActive", "commonAnswerMatches", "submitAnswer"], env);
    try { env.submitAnswer(null, false); } catch { /* the verdict's own drawing is not what is asked about */ }
    return env.rejected ? "kept" : env.roundResults[0];
  };
  assert.equal(send("night"), true);
  assert.equal(send("love night baby"), "kept", "three guesses in one go");
  assert.equal(send("I love you all night"), "kept", "a line copied off the page");
  assert.equal(send("day"), false);
  assert.equal(send("New York", "new york"), true, "a prompt word can be two words long");
});

// A Switch-Up page as submitAnswer meets it: "Getaway Car" is the only song, and its line the only line.
function switchPage(typed, lyricPage, extra = {}) {
  const song = { title: "Getaway Car", album: "reputation", lyrics: "You were driving the getaway car", _norm: "getaway car" };
  const input = { value: typed, style: {}, classList: { remove() {}, add() {} } };
  const env = { settingsPauseActive: false, roundLocked: false, roundClockPending: false, round: 2, enterHeldFor: "",
    gameType: "challenge", currentChallenge: { rule: "switchup" }, currentMode: { dropdown: true }, roundLyricOnly: lyricPage,
    hintTier: 0, currentWord: "driving", currentSongs: [song], currentLyricSongs: [song], roundBonusSongs: [], allSongs: [song],
    STUDIO_ALBUMS, AOTY_ALBUMS: [], performance, input, $: () => input, clockRemaining: () => 5, focusAlbum: null,
    rankMatches: () => [], isSlipList: () => false, typedTitleKey: (t) => t.toLowerCase(), pageTwin: (s) => s, acronymSongs: () => [], guestsNamed: () => [],
    typedTitleSong: (k) => (k === "getaway car" ? song : null), resolveTypedTitle: (t) => (/^getaway car$/i.test(t) ? song : null),
    matchLyricLine: (t) => (/driving/.test(t) ? { song, line: song.lyrics, tier: "perfect", bonus: 2 } : null),
    markSungLine: (m) => m,
    offLimitsLyricSong: () => null, sungPhraseLongEnough: (t) => t.split(" ").length >= 4, normalizeSungPhrase: (t) => t, MIN_LYRIC_WORDS: 4,
    nearTitle: (t) => t.startsWith("getaway c"), nearlyATitle: () => false,
    impostorRuleActive: () => false, tapKnowledgeActive: () => false, tapGridActive: () => false, isOffLimitsPick: () => false,
    roundTakesSong: (s) => s === song, softRejectFlash: (html) => { env.said = html; }, multiMissCost: () => 0,
    roundTimes: [], roundResults: [], roundAlbums: [], roundWords: [], roundSongs: [], commonRuleActive: () => false, ...extra };
  lift(APP, ["lyricModeNow", "effectiveDropdown", "submitAnswer"], env);
  lift(APP, ["titleOnlyNow", "switchRuleActive"], env);
  return env;
}
const sent = (typed, lyricPage) => {
  const env = switchPage(typed, lyricPage);
  try { env.submitAnswer(null, false); } catch { /* the verdict's drawing */ }
  return env.roundResults[1] ?? `kept: ${(env.said || "nothing said").replace(/<[^>]+>/g, "")}`;
};

test("a Switch-Up page that wants the title does not take a sung line", () => {
  assert.equal(sent("you were driving the getaway car", true), true, "a lyric page takes the line");
  assert.equal(sent("getaway car", false), true, "a title page takes the title");
  assert.equal(sent("you were driving the getaway car", false), "kept: a sung line won't count here. name the title");
  assert.equal(sent("getaway car taylors verison", false), "kept: nothing said", "nor calls a title badly spelt a line");
  const page = switchPage("", false, { settings: {}, dropdownLate: () => false, insuranceRuleActive: () => false, keycap: String });
  lift(APP, ["asksForTitleWord", "verseRuleActive", "inkRuleActive"], page);
  const ids = lift(APP, "typeHintSegments", page).typeHintSegments(page.input).map((s) => s.id);
  assert.equal(page.input.placeholder, "type the title…");
  assert.ok(!ids.includes("verse-bonus"), "and does not invite one");
});

test("a title sent in on a page that takes only a line is told so", () => {
  assert.equal(sent("Getaway Car", true), "kept: a title won't count here. sing the line the word is in");
  assert.equal(sent("getaway c", true), "kept: nothing said", "a title still being typed is not");
});
