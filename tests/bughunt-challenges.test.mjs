import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { sungTitle } from "../js/bonus.js";

const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
// A top-level function lifted out of the source by name. `optional` lifts nothing when the
// function is not there, so a test can run against the code from before a helper existed.
function source(name, optional = false) {
  const found = app.match(new RegExp(`\\nfunction ${name}\\([^]*?\\n}`));
  if (!found && optional) return "";
  assert.ok(found, `missing ${name}`);
  return found[0];
}
const escapeHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const identity = (list) => list.slice();
// A song and its second pressing share a family, as installCorpus sets it.
function songs(...titles) {
  const out = titles.map((title) => ({ title, album: "Midnights", lyrics: "love love" }));
  for (const s of out) s._family = out.find((o) => o.title === s.title.replace(/ \(Remix\)$/, "")) || s;
  return out;
}

test("Odd One Out never spends two tiles on two pressings of one song", () => {
  const [karma, remix, a, b, c] = songs("Karma", "Karma (Remix)", "Anti-Hero", "Bejeweled", "Lavender Haze");
  const odd = { title: "Clean", album: "1989", lyrics: "" };
  const ctx = vm.createContext({
    currentSongs: [karma, remix, a, b, c], currentWord: "love", shuffle: identity,
    oddTilesNow: () => 4, effectiveStrict: () => false, wordRegex: () => /love/i,
    releasedSongs: () => [karma, remix, a, odd],
  });
  vm.runInContext(`let tapTiles = [];\n${source("oneVersionEach")}\n${source("buildOddGrid")}\n` +
    `buildOddGrid(); globalThis.tiles = tapTiles;`, ctx);
  const families = ctx.tiles.map((t) => t.song._family || t.song);
  assert.equal(ctx.tiles.length, 4);
  assert.equal(new Set(families).size, 4, ctx.tiles.map((t) => t.song.title).join(", "));
});

test("Sea of Songs counts a right song once, not once per pressing", () => {
  const [karma, remix] = songs("Karma", "Karma (Remix)");
  const decoys = Array.from({ length: 20 }, (_, i) => ({ title: "Decoy " + i, lyrics: "" }));
  const ctx = vm.createContext({
    currentSongs: [karma, remix], currentWord: "love", shuffle: identity,
    seaMinValidNow: () => 2, seaMaxValidNow: () => 2, SEA_GRID_SIZE: 16, Math,
    effectiveStrict: () => false, wordRegex: () => /love/i, releasedSongs: () => decoys,
  });
  vm.runInContext(`let seaTiles = [];\n${source("oneVersionEach")}\n${source("buildSeaGrid")}\n` +
    `buildSeaGrid(); globalThis.tiles = seaTiles;`, ctx);
  const valid = Array.from(ctx.tiles.filter((t) => t.valid), (t) => t.song.title);
  assert.deepEqual(valid, ["Karma"]);
});

test("a lost Impostor run or a spent One Of A Kind guess is a decided run", () => {
  const code = `${source("isGameOver")}\n${source("runOver")}\n${source("runDecided")}`;
  const base = {
    gameType: "challenge", TOTAL_ROUNDS: 13, roundLocked: true, round: 5,
    roundResults: [true, true, true, true, false], lives: 0, spiteSeconds: 0, comboClock: 0,
    surviveRuleActive: () => false, spiteRuleActive: () => false, comboRuleActive: () => false,
    insuranceRuleActive: () => false, insuranceDead: false, newSongFoundPage: 0,
    impostorRuleActive: () => false, impostorFailed: false,
    newSongRuleActive: () => false, challengeTargetSong: null, newSongLives: 3,
  };
  const impostor = vm.createContext({ ...base, impostorRuleActive: () => true, impostorFailed: true });
  vm.runInContext(code, impostor);
  assert.equal(vm.runInContext("isGameOver()", impostor), true);
  assert.equal(vm.runInContext("runDecided()", impostor), true);

  const newsong = vm.createContext({ ...base, newSongRuleActive: () => true,
    challengeTargetSong: { title: "Clean" }, newSongLives: 0 });
  vm.runInContext(code, newsong);
  assert.equal(vm.runInContext("runDecided()", newsong), true);

  // Still guessing, or still alive, is not over.
  const live = vm.createContext({ ...base, newSongRuleActive: () => true,
    challengeTargetSong: { title: "Clean" }, newSongLives: 1 });
  vm.runInContext(code, live);
  assert.equal(vm.runInContext("isGameOver()", live), false);
});

test("Whose Line? never deals a line that sings its own title through punctuation", () => {
  const cases = [
    { title: "...Ready For It?", bad: "Are you ready for it? Oh" },
    { title: "Question...?", bad: "Can I ask you a question?" },
    { title: "Sad Beautiful Tragic", bad: "What a sad, beautiful, tragic love affair" },
    { title: "Florida!!!", bad: "I need to forget, so take me to Florida" },
  ];
  for (const { title, bad } of cases) {
    const safe = "Something else entirely that has nothing to give away";
    const ctx = vm.createContext({ shuffle: identity, whoseMinWordsNow: () => 5, WHOSE_HARD_POOL: 5, sungTitle });
    vm.runInContext(`${source("hookLines")}\n${source("lineHoldsTitle", true)}\n${source("pickWhoseLine")}`, ctx);
    ctx.song = { title, lyrics: `${bad}\n${safe}` };
    assert.equal(vm.runInContext("pickWhoseLine(song, false)", ctx), safe, title);
  }
});

test("the list of titles that can't be played is not shown under a word that can't be read", () => {
  const note = { style: {}, innerHTML: "" };
  const wrap = { classList: { contains: () => false }, dataset: { fx: "1" } };   // Word Salad
  const ctx = vm.createContext({
    $: (id) => (id === "excludedNote" ? note : id === "wordDisplay" ? { parentNode: wrap } : null),
    effectiveNoTitle: () => true, effectiveDropdown: () => false, dropdownLate: () => false,
    wordConcealed: false, currentWord: "love", effectiveStrict: () => false,
    titleSongsForWord: () => [{ title: "Love Story" }, { title: "Lover" }],
    escapeHtml, censor: (s) => s, gameType: "classic", focusAlbum: null,
  });
  vm.runInContext(`${source("promptWordLegible")}\n${source("oneVersionEach")}\n${source("renderExcludedNote")}\nrenderExcludedNote();`, ctx);
  assert.equal(note.style.display, "none");
  assert.ok(!note.innerHTML.includes("Love Story"), note.innerHTML);
  // A legible word still gets the note, as Hard and Ultra show it.
  delete wrap.dataset.fx;
  vm.runInContext("renderExcludedNote();", ctx);
  assert.ok(note.innerHTML.includes("Love Story"));
});

test("the word's vanish takes the title list down with it", () => {
  assert.match(source("scheduleVanish"), /renderExcludedNote\(\)/);
});

for (const [name, extra] of [
  ["showPathFork", { dealPathOffer: () => [{ id: "encore", name: "Encore", desc: "x" }, { id: "swap", name: "Word Swap", desc: "y" }], perkMark: () => "" }],
  ["showDevilFork", { devilOfferPool: () => [{ id: "crunch", build: () => ({ name: "Time Crunch", desc: "x" }) }, { id: "drop", build: () => ({ name: "Redacted", desc: "y" }) }], devilMark: () => "",
    currentChallenge: { id: "devils-path" }, playedSideSeals: () => ({}), sealMarkup: () => "" }],
]) {
  test(`${name} does not call a missed fork page cleared`, () => {
    const overlay = { innerHTML: "", querySelectorAll: () => [] };
    const ctx = vm.createContext({
      document: { querySelector: () => null, createElement: () => overlay },
      $: () => ({ appendChild() {} }), escapeHtml, shuffle: identity, STUDIO_ALBUMS: [], albumWordMap: {},
      roundResults: [true, true, true, false], readCardAloud() {}, ...extra,
    });
    vm.runInContext(`${source("forkPageSaid", true)}\n${source(name)}\n${name}(4);`, ctx);
    assert.ok(!/page 4 cleared/.test(overlay.innerHTML), overlay.innerHTML);
    assert.match(overlay.innerHTML, /page 4 missed/);
  });
}

test("Devil's Path never shows a palindrome plain", () => {
  for (const fx of ["scramble", "reverse"]) {
    for (const word of ["dad", "eye"]) {
      const display = { innerHTML: "" };
      const ctx = vm.createContext({ $: () => display, escapeHtml, Math, hasAnagramPartner: () => false });
      vm.runInContext(`${source("scrambleWord")}\n${source("dropLetters")}\n${source("renderDevilFx")}`, ctx);
      ctx.wrap = { dataset: {} };
      vm.runInContext(`renderDevilFx(wrap, ${JSON.stringify(word)}, ${JSON.stringify(fx)});`, ctx);
      const shown = display.innerHTML.replace(/<[^>]+>/g, "");
      assert.notEqual(shown, word, `${fx} showed ${word} plain`);
    }
  }
});

test("Confidence Wager's beads are held, not banked", () => {
  const ctx = vm.createContext({
    score: 27, riskTarget: () => 26, beadScoredRule: () => true,
    pressRuleActive: () => false, doubleRuleActive: () => false,
  });
  vm.runInContext(source("challengeTally"), ctx);
  const wager = vm.runInContext(`challengeTally({ rule: "wager", target: 26 })`, ctx);
  assert.ok(!/banked/.test(wager.unit), wager.unit);
  ctx.pressRuleActive = () => true;
  assert.equal(vm.runInContext(`challengeTally({ rule: "press", target: 20 })`, ctx).unit, "beads banked");
});

// endChallenge reaches into most of the game, so it runs inside a scope that answers every name
// it doesn't set up here with a do-nothing stand-in.
function endChallengeHarness(state) {
  const folded = [];
  const stub = () => () => ({});
  const el = { innerHTML: "", textContent: "", style: {}, classList: { add() {}, remove() {}, toggle() {} },
    addEventListener() {}, querySelector: () => null };
  const known = {
    ...state, folded,
    foldCatalogue: (rounds) => { folded.push(...rounds); return { songs: {}, words: {} }; },
    challengeRecord: () => ({ attempts: 1, best: 0, returnRuns: 0, runs: 1 }),
    challengeWinCheck: () => false, challengeJudgedFigure: () => 0, challengeTally: () => null,
    challengeLedger: () => [], riskRuleActive: () => false, beadScoredRule: () => false,
    pressRuleActive: () => false, doubleRuleActive: () => false, riskTarget: () => 0,
    releasedSongs: () => [], recordGameMetrics: () => ({}), activeClock: () => ({ hour: 12 }),
    document: { querySelector: () => el }, $: () => el, escapeHtml, censor: (s) => s,
    playedSideSeals: () => ({}), sealMarkup: () => "", darkSideUnlocked: () => false,
    endRow: () => "", riskResultLine: () => "", judgedBestUnit: () => null,
    surviveTarget: () => 13, inkTarget: () => 0, deepCutLeader: () => ({ count: 0 }),
    accelSeconds: () => 10, roundInk: [], challengeCard: null,
    CHALLENGE_RETURN_RUNS: 7, TOTAL_ROUNDS: 13, INK_FLOURISH_PAGES: 10, PRESS_FLOURISH_RIDE: 5,
    Math, JSON, Date, Number, String, Array, Object, Set, Boolean,
  };
  const scope = new Proxy(known, {
    has: () => true,
    get: (t, k) => (k === Symbol.unscopables ? undefined : k in t ? t[k] : stub()),
    set: (t, k, v) => { t[k] = v; return true; },
  });
  const run = new Function("scope", `with (scope) { ${source("endChallenge")}\n${source("multiNamedRows")}\n endChallenge(); }`);
  run(scope);
  return folded;
}

test("every song a Name Three page took reaches the catalogue tally", () => {
  const folded = endChallengeHarness({
    currentChallenge: { id: "name-three", rule: "multi", name: "Name Three", need: 3 },
    gameType: "challenge", devNoLog: false, challengeDark: false,
    score: 1, gameTimedRounds: 0, verseBonus: 0, hintsUsed: 0,
    // Page one cleared with three songs, closed by Lover; page two lost with two named.
    roundResults: [true, false], roundSongs: ["Lover", null], roundAlbums: ["Lover", null],
    roundWords: ["love", "rain"],
    roundMultiNamed: [
      [{ title: "Love Story", album: "Fearless" }, { title: "Paper Rings", album: "Lover" }],
      [{ title: "Clean", album: "1989" }, { title: "Come In With The Rain", album: "Fearless" }],
    ],
  });
  const songsTallied = folded.filter((r) => r.correct && r.title).map((r) => r.title).sort();
  assert.deepEqual(songsTallied, ["Clean", "Come In With The Rain", "Love Story", "Lover", "Paper Rings"]);
  // The page's word is counted once, by its own row.
  assert.equal(folded.filter((r) => r.word === "love").length, 1);
});

test("a challenge with no blurb of its own still briefs the terms of the mode it borrows", () => {
  const MODES = {
    medium: { blurb: "10s · suggestions · all words · not in the title" },
    lyricist: { blurb: "20s · type a lyric line, not the title" },
  };
  const ctx = vm.createContext({ MODES, escapeHtml, BRIEF_CLOCK: /^\d+(?:\.\d+)?s\b/, briefWas: () => "" });
  vm.runInContext(`${source("challengeMode")}\n${source("briefTermsHTML")}`, ctx);
  const vanishing = { id: "vanishing-word", rule: "vanishing", mode: "medium" };
  assert.match(vm.runInContext("briefTermsHTML", ctx)(vanishing, null, 1), /<li>10s<\/li>/);
  const lyric = { id: "lyric-lover", rule: "verse", mode: "lyricist", target: 8 };
  assert.match(vm.runInContext("briefTermsHTML", ctx)(lyric, { ...lyric, target: 6 }, 1), /<li>20s<\/li>/);
  // A card with its own blurb is untouched.
  const own = { mode: "medium", blurb: "16s a page · suggestions" };
  assert.match(vm.runInContext("briefTermsHTML", ctx)(own, null, 1), /16s a page/);
});
