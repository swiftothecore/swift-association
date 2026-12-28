// The four cards you answer without naming a song: Odd One Out, Whose Line?, and Sea of Songs, which
// the game deals and you tap, and Common Thread, which wants a word back.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift } from "./helpers/lift.mjs";
import * as match from "../js/match.js";
import { NEAR_WORDS, TAP_SKIP_WORDS, STUDIO_ALBUMS, CHALLENGE_BY_ID } from "../js/config.js";
import { sungTitle, lineSubstance } from "../js/bonus.js";
import { normalizeLyric } from "../js/util.js";

const APP = "../../js/app.js";
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const catalogue = JSON.parse(read("../data/songs.json")).flatMap((a) => a.songs.map((s) => (
  { ...s, album: s.album || a.album, lyrics: s.sections.flatMap((x) => x.lines || []).join("\n") })));
const dealt = []; (function walk(x) { if (typeof x === "string") dealt.push(x); else if (x && typeof x === "object") Object.values(x).forEach(walk); })(JSON.parse(read("../data/words.json")));
const page = (word) => ({ currentWord: word, playableWords: dealt, compoundDict: null, compoundDictFrom: null, NEAR_WORDS,
  siblingForm: match.siblingForm, compoundForm: match.compoundForm, wordRegex: match.wordRegex, effectiveStrict: () => false });

/* ---------- What the boards are dealt ---------- */

test("a tap board never offers as wrong a song that sings the word inside another, or in another tense", () => {
  const plain = { title: "Plain", lyrics: "nothing of the kind" };
  for (const [word, sung] of [["night", "midnight"], ["heart", "heartbeat"], ["self", "myself"], ["take", "took"], ["women", "woman"]]) {
    const env = page(word), near = { title: "Near", lyrics: `there was a ${sung} here` };
    lift(APP, ["clearOfWord", "nearForm"], env);
    assert.deepEqual(env.clearOfWord([near, plain], 1), [plain], `${sung} on a page for ${word}`);
    // Better a board with one on it than a board with a hole in it.
    assert.deepEqual(env.clearOfWord([near, plain], 2), [plain, near]);
  }
});

test("every listed near word is one she sings, and one the page would refuse", () => {
  const all = catalogue.map((s) => s.lyrics).join("\n"), words = new Set(dealt.map((w) => w.toLowerCase()));
  for (const [word, list] of Object.entries(NEAR_WORDS)) {
    assert.ok(words.has(word), `${word} is never dealt`);
    for (const near of list.split(" ")) {
      assert.match(all, new RegExp(`\\b${near}\\b`, "i"), `${near} is never sung`);
      assert.doesNotMatch(near, match.wordRegex(word, false), `${near} answers a page for ${word}`);
    }
  }
});

test("a typed miss is told about the near word too, in every mode", () => {
  const env = { ...page("night"), escapeHtml: String, censor: String };
  const { siblingClause } = lift(APP, ["siblingClause", "nearForm"], env);
  assert.match(siblingClause({ lyrics: "all of the midnights" }, "night"), /but it does sing<\/span> <span class="vw-sib">midnights</);
  assert.equal(siblingClause({ lyrics: "all day long" }, "night"), "night");
});

test("the songs that lean on the word come first, as printed before any other form of it", () => {
  const env = page("joke"), song = (title, lyrics) => ({ title, lyrics });
  lift(APP, "leanSingers", env);
  const order = env.leanSingers([song("once", "a joke"), song("forms", "jokes and jokes"), song("printed", "a joke, a joke"), song("once more", "one joke")]);
  assert.deepEqual(order.map((s) => s.title), ["printed", "forms", "once", "once more"]);
});

test("the boards that pick the songs leave out the words nobody could place", () => {
  const draw = (rule) => {
    const env = { gameType: "challenge", currentChallenge: { rule }, currentMode: { id: "medium" }, wordBuckets: { normal: ["enough", "exes"] },
      playableWords: ["enough", "exes"], effectivePool: () => "normal", usedWords: [], wordSpent: () => false, bothRuleActive: () => false,
      oddOneRuleActive: () => rule === "oddone", seaRuleActive: () => rule === "sea", TAP_SKIP_WORDS, effectiveStrict: () => false,
      effectiveNoTitle: () => false, validSongs: () => [1, 2, 3], songCount: (l) => l.length, oddTilesNow: () => 4, perkCrowd: false,
      openerWords: () => null, dailyRng: () => 0, dailyAlbumPool: null, normalTailOpen: () => false, noveltySeen: null, takesWarp: () => true };
    lift(APP, "pickWord", env);
    return env.pickWord();
  };
  assert.equal(draw("oddone"), "exes");
  assert.equal(draw("sea"), "exes");
  assert.equal(draw("vanishing"), "enough", "typed, a plain word is a gift");
});

/* ---------- Whose Line? ---------- */

const lines = (minWords) => {
  const env = { currentChallenge: { minWords }, WHOSE_HARD_POOL: 5, shuffle: (l) => l, whoseMinWordsNow: () => minWords, sungTitle, lineSubstance };
  return lift(APP, ["pickWhoseLine", "hookLines", "lineHoldsTitle"], env);
};

test("a line that sings its own title by ear is never dealt", () => {
  const { lineHoldsTitle: holds } = lines(5);
  for (const [title, line] of [["We Are Never Ever Getting Back Together", "no, we are never, ever, ever gettin' back together"],
    ["Forever & Always", "you told me forever and always"], ["The Last Time", "so this is the last time"], ["The Last Time", "last time I'm askin' you"],
    ["So Long, London", "so (so) long (long), London (oh)"]]) assert.equal(holds(line, { title }), true, `${title}: ${line}`);
  assert.equal(holds("I could stay here with you", { title: "Stay Stay Stay" }), false, "a word of the title is not the title");
  assert.equal(holds("the time I lost", { title: "The Last Time" }), false);
});

test("a line of nothing but sounds is never dealt, and an ordinary page's line has a word of its own", () => {
  assert.equal(lineSubstance("Woah, woah, woah, oh"), 0);
  assert.equal(lineSubstance("All that I can say is"), 1);
  assert.equal(lineSubstance("And when I meet the band"), 2);
  const album = catalogue.filter((s) => STUDIO_ALBUMS.includes(s.album));
  for (const [hard, min, least] of [[false, 5, 2], [true, 4, 1]]) {
    const { pickWhoseLine } = lines(min);
    for (const song of album) {
      const line = pickWhoseLine(song, hard);
      assert.ok(line, `${song.title} has no line left to deal`);
      assert.ok(lineSubstance(line) >= least, `${song.title}: ${line}`);
    }
  }
});

/* ---------- What a verdict says ---------- */

// The knowledge grids' reveal over stand-in tiles: what it wrote, and which tiles it left to be read.
function reveal({ odd = true, picked, right }) {
  const read = [], fb = { innerHTML: "" }, button = { addEventListener() {} };
  const tiles = ["Clean", "Style", "Wildest Dreams", "Shake It Off"].map((title, i) => ({ song: { title, lyrics: "" }, correct: i === 0 }));
  const tile = () => ({ classList: { add() {} }, insertAdjacentHTML() {} });
  const env = { $: (id) => (id === "tapGrid" ? { querySelectorAll: () => tiles.map(tile) } : id === "feedback" ? fb : button),
    tapTiles: tiles, tapPicked: picked, oddOneRuleActive: () => odd, currentWord: "rain", whosePuzzle: null, pageWave: () => null,
    settings: { autoAdvance: false }, escapeHtml: String, censor: String, verdictMark: () => "", turnSlip: () => "", sayWhoseLine: () => null,
    verdictMarkup: (head, body) => head + body, lyricCard: (s) => `[card ${s.title}]`, tileReads: (_b, s) => read.push(s.title) };
  lift(APP, "revealTapKnowledge", env).revealTapKnowledge(right);
  return { html: fb.innerHTML.replace(/<[^>]+>/g, ""), read };
}

test("Odd One Out shows where the song you tapped sings it, and lets you read the others", () => {
  const miss = reveal({ picked: 1, right: false });
  assert.equal(miss.html, "that one sings it[card Style]Clean never sings “rain”. tap another to read its line");
  assert.deepEqual(miss.read, ["Wildest Dreams", "Shake It Off"], "the tapped song's line is on its card");
  for (const [picked, right, said] of [[0, true, "that's the odd one"], [-1, false, "the page ran out"]]) {
    const page = reveal({ picked, right });
    assert.equal(page.html, `${said}Clean never sings “rain”. tap the others to read their lines`);
    assert.deepEqual(page.read, ["Style", "Wildest Dreams", "Shake It Off"]);
  }
  // Whose Line? writes its answer up where the line is, so its verdict does not say it twice.
  assert.equal(reveal({ odd: false, picked: 0, right: true }).html, "that's the one");
});

/* ---------- Common Thread ---------- */

test("the thread left whole on the line when the clock stops is the page answered", () => {
  const bell = (typed) => {
    const env = { settingsPauseActive: false, roundLocked: false, roundClockPending: false, round: 1, enterHeldFor: "",
      gameType: "challenge", currentChallenge: { rule: "common" }, currentMode: {}, addedLettersRegex: match.addedLettersRegex, wordTaken: (l, w) => l.includes(w),
      lyricVocab: new Set(), normalizeLyric, playableWords: ["island"], commonPuzzle: { word: "island", lines: [], accept: new Set(["island"]) },
      newSongRuleActive: () => false, impostorRuleActive: () => false, tapKnowledgeActive: () => false, tapGridActive: () => false, comboRuleActive: () => false, inkRuleActive: () => false, lyricMatch: null,
      $: () => ({ value: typed, style: {} }), roundTimes: [], roundResults: [], roundAlbums: [], roundWords: [], roundSongs: [], performance, clockRemaining: () => 0 };
    lift(APP, ["commonRuleActive", "commonAnswerMatches", "answerAtTheBell", "submitAnswer"], env);
    try { env.submitAnswer(null, true); } catch { /* the verdict's own drawing is not what is asked about */ }
    return [env.roundResults[0], env.commonAtBell];
  };
  assert.deepEqual(bell("island"), [true, true]);
  for (const typed of ["", "isl", "desert"]) assert.deepEqual(bell(typed), [false, false], typed || "an empty line");
});

test("a page with a second word in every line is passed over for one without", () => {
  const songs = { knife: ["the knife is out", "bring the knife", "the last knife"], "New York": ["in New York", "New York again", "a New York night"], movie: ["a movie scene", "this movie again", "one movie"] };
  const env = { playableWords: ["knife", "New York", "movie"], wordSpent: () => false, commonLinesNow: () => 3, commonMaxAcceptNow: () => 3,
    COMMON_MIN_SONGS: 3, COMMON_MAX_SONGS: 60, COMMON_GEN_ATTEMPTS: 10, shuffle: (l) => l.slice(), usedWords: [], normalizeLyric,
    addedLettersRegex: match.addedLettersRegex, songsThreadingWord: (w) => songs[w].map((lyrics, i) => ({ title: w + i, lyrics })),
    extractCommonLine: (lyrics) => lyrics, commonPuzzle: null };
  lift(APP, ["buildCommonPuzzle", "commonStrays", "commonAcceptSet"], env);
  env.buildCommonPuzzle();
  assert.equal(env.commonPuzzle.word, "movie", "“the” is in every line of one, and “York” alone would be refused on the other");
  env.playableWords = ["knife"]; env.buildCommonPuzzle();
  assert.equal(env.commonPuzzle.word, "knife", "with nothing better, a page is still dealt");
});

test("Common Thread says how fast you were, on the page's own clock", () => {
  for (const [seconds, words] of [[3.5, ["quick", "steady", "only just"]], [CHALLENGE_BY_ID["common-thread"].hard.seconds, ["quick", "steady", "only just"]]]) {
    const { commonSpeedWord: say } = lift(APP, "commonSpeedWord", { baseSeconds: () => seconds });
    assert.deepEqual([0.3, 0.6, 0.9].map((t) => say(true, t * seconds)), words);
    assert.equal(say(false, 1), "missed");
  }
  const note = (time, atBell = false) => {
    const fb = { innerHTML: "", querySelector: () => null };
    const env = { $: (id) => (id === "feedback" ? fb : { addEventListener() {} }), commonPuzzle: { word: "island", lines: [] }, songsThreadingWord: () => [],
      settings: { autoAdvance: false }, round: 1, roundTyped: [true], roundTimes: [time], commonAtBell: atBell, threadTime: (t) => t.toFixed(1).replace(/\.0$/, ""),
      escapeHtml: String, verdictMark: () => "", turnSlip: () => "", verdictMarkup: (head, body) => head + body };
    lift(APP, "revealCommon", env).revealCommon(true);
    return fb.innerHTML.replace(/<[^>]+>/g, "");
  };
  assert.equal(note(1.52), "that's the thread“island”, in 1.5 seconds");
  assert.equal(note(1.02), "that's the thread“island”, in 1 second");
  assert.equal(note(3.5, true), "just in time“island”, in 3.5 seconds");
  const line = (roundTimes, roundResults) => lift(APP, "fastestThreadLine", { roundTimes, roundResults, threadTime: String }).fastestThreadLine();
  assert.match(line([1.2, 0.4, 2], [true, false, true]), /fastest thread 1\.2s/, "a miss is never the fastest");
  assert.equal(line([3.5], [false]), "");
});

/* ---------- Where Sea of Songs sits ---------- */

// The page as the screen sees it: the word's line 260 down it, a grid under it, and a verdict once there is one.
function sea({ width = 390, height = 664, grid = 390, round = 1, y = 0, verdict = 0, touch = true }) {
  const box = (top, tall) => ({ getBoundingClientRect: () => ({ top: top - env.window.scrollY, bottom: top + tall - env.window.scrollY, height: tall }) });
  const foot = 395 + grid, way = verdict && { ...box(foot + 6 + verdict - 46, 46) };
  const env = { seaRuleActive: () => true, screens: { game: { classList: { contains: () => true } } }, round, motionReduced: () => false, touchFirst: () => touch,
    window: { scrollY: y, innerHeight: height, scrollTo: (o) => { env.window.scrollY = o.top; env.moved = o.behavior; } },
    document: { querySelector: () => box(260, 16) }, matchMedia: () => ({ matches: width <= 620 }), SEA_ROOM_PHONE: 132, SEA_ROOM_DESK: 52,
    $: (id) => (id === "tapGrid" ? box(395, grid) : id === "settingsGear" ? { getBoundingClientRect: () => (width <= 620 ? { top: height - 48, height: 34 } : { top: 18, height: 42 }) }
      : { ...box(foot + 6, verdict || 132), querySelector: () => way || null }), moved: null };
  lift(APP, "settleSeaPage", env).settleSeaPage();
  return { y: env.window.scrollY, moved: env.moved, foot: foot - env.window.scrollY, lead: 260 - env.window.scrollY, way: way && way.getBoundingClientRect().bottom };
}

test("all sixteen titles are on the screen as Sea of Songs opens, on a phone and on a short window", () => {
  for (const [width, height] of [[390, 664], [390, 844], [360, 740], [1440, 700]]) {
    const at = sea({ width, height, grid: width > 620 ? 275 : 390, touch: width <= 620 });
    assert.ok(at.foot <= height - 52, `${width}x${height}: the last row is at ${at.foot}`);
    assert.ok(at.lead >= 4, "the line over the word is still on the page");
    assert.equal(at.moved, height > 800 || at.y ? "smooth" : null);
  }
  assert.equal(sea({ width: 1440, height: 1000, grid: 275, touch: false }).moved, null, "a page that fits is left where it is");
});

test("every page of the run opens where the first one did, and a verdict moves it only when it has to", () => {
  const first = sea({}).y;
  assert.equal(sea({ y: first, round: 2 }).y, first);
  assert.equal(sea({ y: first, verdict: 90 }).y, first, "one line of verdict was given its room");
  const long = sea({ y: first, verdict: 160 });
  assert.ok(long.y > first && long.way <= 664, "the way on comes into view even past the word");
  const next = sea({ y: long.y, round: 3 });
  assert.deepEqual([next.y, next.moved], [first, "instant"], "and the next page is back in place before it can be tapped");
});

test("a mouse on a computer keeps its page still for a verdict, and a phone on its side does not", () => {
  assert.equal(sea({ width: 1440, height: 700, grid: 275, y: 100, verdict: 200, touch: false }).moved, null);
  const side = sea({ width: 844, height: 390, grid: 275, y: 256, verdict: 146 });
  assert.ok(side.way <= 390, `the way on is at ${side.way}`);
});

/* ---------- Whose Line? holds still ---------- */

// The page as the screen sees it: the question 290 down it, and the paper kept for the verdict ending at `foot`.
function whose({ height = 664, y = 0, foot = 780, rest = 0, touch = false }) {
  const box = (top, bottom) => ({ getBoundingClientRect: () => ({ top: top - env.window.scrollY, bottom: bottom - env.window.scrollY }) });
  const env = { whoseLineRuleActive: () => true, screens: { game: { classList: { contains: () => true } } }, pageRest: () => rest, touchFirst: () => touch, deskUnder() {},
    window: { scrollY: y, innerHeight: height, scrollTo: (o) => { env.window.scrollY = o.top; env.moved = o.behavior; } },
    $: (id) => (id === "whoseLine" ? box(290, 420) : box(570, foot)), moved: null };
  lift(APP, "settleWhosePage", env).settleWhosePage();
  return { y: env.window.scrollY, moved: env.moved };
}

test("Whose Line? is put where its whole verdict shows, once, and never past the question", () => {
  const first = whose({});
  assert.deepEqual(first, { y: 128, moved: "instant" });
  assert.equal(whose({ y: first.y }).moved, null, "the next page opens in the same place");
  assert.equal(whose({ height: 900 }).moved, null, "a page that fits is left where it is");
  assert.equal(whose({ height: 300 }).y, 280, "the question stays on the screen");
  assert.equal(whose({ height: 900, rest: 90, touch: true }).y, 90, "a phone rests where its other runs do");
});

test("Whose Line? lays its answer with the question, so showing it moves nothing", () => {
  const app = read("../js/app.js"), css = read("../styles.css");
  const deal = app.slice(app.indexOf("function renderWhoseLine("), app.indexOf("// Judge a tapped tile (index -1"));
  for (const part of ["whose-song", "near.prev", "near.next"]) assert.ok(deal.includes(part), part);
  const say = app.slice(app.indexOf("function sayWhoseLine("), app.indexOf("/* ---------- Both Of Us: the multi-word page"));
  assert.doesNotMatch(say, /insertAdjacentHTML|height:/);
  assert.match(css, /\.whose-line > \[aria-hidden\] \{ visibility: hidden; \}/);
  assert.match(css, /\[data-whose="auto"\] \+ \.feedback \{ min-height/);
  // Unseen is unsaid: the answer is on the page from the deal, and the question is read out off it.
  assert.match(app, /#whoseLine > :not\(\[aria-hidden\]\)/);
});
