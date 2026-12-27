// Choose Your Path, Devil's Path, and Impostor: the draws, the counts, and the words on the page that
// would be easy to change back without anything looking wrong.
import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import { readFileSync } from "node:fs";
import * as util from "../js/util.js";
import * as match from "../js/match.js";
import * as config from "../js/config.js";
import { sleeveName } from "../js/sleeves.js";
import { lift, liftSource } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const app = read("../js/app.js"), html = read("../index.html"), css = read("../styles.css").replace(/\/\*[^]*?\*\//g, "");
const { CHALLENGE_BY_ID, IMPOSTOR_WORDS, DARK_IMPOSTOR_WORDS, STUDIO_ALBUMS, TOTAL_ROUNDS } = config;
const section = (a, b) => {
  const start = app.indexOf(a), end = app.indexOf(b, start);
  assert.ok(start >= 0 && end > start, `Missing app section: ${a}`);
  return app.slice(start, end);
};
const text = (h) => h.replace(/<svg[^]*?<\/svg>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const { escapeHtml, shuffle } = util;

// Her songs as the game loads them, with the words the game deals.
const box = vm.createContext({ ...util, ...match, ...config, console,
  wordRegexCore: match.wordRegex, effectiveStrict: () => false, effectiveNoTitle: () => true, effectivePool: () => "normal",
  bothRuleActive: () => false, bothWords: [], currentWord: "",
  allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(), playableWords: [], challengeWordPools: null,
  albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5, lyricVocab: new Set(), lyricApostrophes: new Map(),
  currentSongs: [], roundBonusSongs: [], usedWords: [], perkAlbum: null, wordSpent: (w) => box.usedWords.includes(w) });
vm.runInContext(section("const MIN_LYRIC_WORDS =", "let currentMode =") + section("function wordRegex(", "// Marginalia warning:") +
  section("function songCount(", "/* Shuffle first, then put studio-album") + section("function snapshotCorpus()", "// Put Taylor") + section("function baseTitleOf(", "// The song a variant is") +
  section("function installCorpus(", "// These builders run synchronously") + section("function indexPlayableWords(", "/* ---------- Difficulty ---------- */"), box);
box.installCorpus(JSON.parse(read("../data/songs.json")), JSON.parse(read("../data/words.json")), { aliases: true });

/* ---------- Impostor ---------- */

test("no Taylor song sings a fake word, in any form of it", () => {
  const dealt = new Set(box.playableWords), all = box.allSongs.map((s) => `${s.title}\n${s.lyrics}`).join("\n");
  const vocab = [...new Set(match.canonicalMatchText(all).toLowerCase().match(/\p{L}+/gu))].join(" ");
  const sung = (word) => {
    const own = match.wordRegex(word, false);
    return (all.match(own) || [])[0] || match.siblingForm(word, vocab, own) || match.compoundForm(word, vocab, own, dealt);
  };
  assert.ok(box.allSongs.some((s) => s._unreleased), "the unreleased songs are asked too");
  assert.equal(sung("veiled"), "veil", "a form of a word she sings is caught");
  for (const word of IMPOSTOR_WORDS) assert.equal(sung(word), "", word);
  assert.equal(new Set(IMPOSTOR_WORDS).size, IMPOSTOR_WORDS.length);
});

test("half of the ordinary side's fakes are the dark side's plain ones", () => {
  assert.deepEqual([DARK_IMPOSTOR_WORDS.length, IMPOSTOR_WORDS.length], [45, 90]);
  assert.ok(DARK_IMPOSTOR_WORDS.every((w) => IMPOSTOR_WORDS.includes(w)));
});

test("Impostor's count names its goal, and says when it is met or gone without telling on the page", () => {
  const said = (c, real, caught, missed, over = false, { judged = over, had = over } = {}) => {
    const el = { querySelector: () => (had ? {} : null) };
    // The fakes are the last pages of the run, and the ones caught so far the first of them.
    const fakes = c.impostorCount || config.IMPOSTOR_COUNT, pages = [...Array(real).fill(true), ...Array(missed).fill(false), ...Array(caught).fill(true)];
    const impostorRounds = new Set(Array.from({ length: fakes }, (_, i) => (i < caught ? real + missed + i + 1 : TOTAL_ROUNDS - i)));
    lift(APP, "renderImpostorBanner", { impostorRuleActive: () => true, ensureChallBanner: () => el, currentChallenge: c, TOTAL_ROUNDS,
      IMPOSTOR_FLAG: "", impostorRounds, impostorFlagged: caught, score: real + caught, roundResults: pages, runOver: () => over, roundLocked: judged }).renderImpostorBanner();
    return text(el.innerHTML);
  };
  const light = CHALLENGE_BY_ID.impostor, dark = { ...light, ...light.hard };
  assert.equal(said(light, 2, 1, 0), "2/6 real words 1 caught");
  assert.equal(said(light, 7, 1, 0), "7 real words 1 caught target met. now don't get fooled");
  assert.equal(said(light, 9, 4, 0, true), "9 real words 4 caught target met");
  assert.equal(said(light, 0, 0, 3), "0/6 real words 0 caught", "nine real pages leave three to miss");
  assert.equal(said(light, 0, 0, 4), "0/6 real words 0 caught out of reach now");
  assert.equal(said(dark, 1, 1, 1), "1/7 real words 1 caught");
  assert.equal(said(dark, 1, 1, 2), "1/7 real words 1 caught out of reach now");
  // The line has a row of its own, so it never comes in under a verdict, only with the page after it.
  assert.equal(said(light, 7, 1, 0, false, { judged: true, had: false }), "7 real words 1 caught");
  assert.equal(said(light, 7, 1, 0, false, { judged: true, had: true }), "7 real words 1 caught target met. now don't get fooled");
});

test("the results name the word that ended an Impostor run, and where she sings it", () => {
  const env = { roundPrompts: ["wolves", "secret"], roundImpostorAct: [], censor: (t) => t, effectiveStrict: () => false,
    validSongs: () => [{ title: "Once", album: "Red", lyrics: "secret" }, { title: "A Single", album: null, lyrics: "secret secret secret" },
      { title: "Often", album: "Red", lyrics: "secret secret" }],
    oneVersionEach: (l) => l.slice(), isAlbumAnswer: (s) => !!s.album, escapeRegExp: util.escapeRegExp,
    albumsFirst: (a, b) => Number(!a.album) - Number(!b.album) };
  const { impostorReason } = lift(APP, ["impostorReason", "impostorProof", "timesSung"], env);
  assert.equal(impostorReason(), "");
  env.roundImpostorAct = ["flag"];
  assert.equal(impostorReason(), "", "a caught fake is not a reason");
  env.roundImpostorAct = ["flag", "falseflag"];
  assert.equal(impostorReason(), "You flagged “secret” on page\u00a02. She sings it in 3 songs, “Often” among them.");
  env.validSongs = () => [{ title: "Once", album: "Red", lyrics: "secret" }];
  assert.equal(impostorReason(), "You flagged “secret” on page\u00a02. She sings it in one song, “Once”.");
  env.roundImpostorAct = [, "fell"];
  assert.equal(impostorReason(), "“secret” fooled you on page\u00a02. No Taylor song sings it.");
  env.roundImpostorAct = [, "slipped"];
  assert.equal(impostorReason(), "“secret” slipped past you on page\u00a02. No Taylor song sings it.");
});

test("the list of pages says what each Impostor page was, and names a dangle as one", () => {
  const { IMPOSTOR_ACTS, BRACELET_TRINKET_COPY } = new Function(`${app.match(/const IMPOSTOR_ACTS = .*/)[0]}\n${section("const BRACELET_TRINKET_COPY = {", "\nfunction braceletFilledCount")}
    return { IMPOSTOR_ACTS, BRACELET_TRINKET_COPY };`)();
  assert.deepEqual(IMPOSTOR_ACTS, { flag: "impostor, caught", falseflag: "a real word, flagged", fell: "an impostor, answered", slipped: "an impostor, missed" });
  for (const said of Object.values(BRACELET_TRINKET_COPY)) assert.match(said, /^[a-z]+( [a-z]+)? dangle( for |$)/, "a horseshoe dangle for a win at risk, never a horseshoe for winning at risk dangle");
});

test("the flag and the eraser stand level with the word, above the keyboard and the suggestions", () => {
  const at = ['class="word-label">write a song with', 'id="wordAct"', 'id="flagBtn"', 'id="wordDisplay"', 'id="songInput"'].map((s) => html.indexOf(s));
  assert.ok(at.every((i, n) => i > 0 && (!n || i > at[n - 1])), String(at));
  assert.match(liftSource(APP, "renderPathSkip"), /\$\("wordAct"\)\.append\(btn\)/);
  assert.match(css, /\.word-act > button\[hidden\] \{ display: none; \}/, "or the flag stands beside the eraser");
  // They leave with the writing line and are given back with it, and nothing asks another element's
  // inline style about it: that has the browser write every running clock's style down on every tick.
  for (const name of ["submitAnswer", "advanceRound", "lockImpostorPage"]) assert.match(liftSource(APP, name), /showPlayArea\(/, name);
  assert.doesNotMatch(css, /\[style/);
});

test("Tab goes from the line to the word's button and on, in both directions", () => {
  const seen = [], input = { focus: () => seen.push("line") }, btn = { focus: () => seen.push("button") };
  const on = {}, handlers = section('  $("wordAct").addEventListener("keydown"', "\n  // The shared tap grid");
  new Function("$", "input", "stepOver", handlers)(() => ({ addEventListener: (t, f) => { on[t] = f; } }), input, (el) => seen.push(el === input ? "past the line" : "past the button"));
  const press = (shiftKey) => on.keydown({ key: "Tab", shiftKey, preventDefault: () => seen.push("held") });
  press(false); press(true);
  assert.deepEqual(seen.splice(0), ["past the line", "held", "line"]);
  const branch = section('else if (e.key === "Tab" && wordActBtn())', 'else if (e.key === "ArrowDown"').replace(/^else /, "");
  const fromLine = new Function("e", "wordActBtn", "stepOver", branch.replace(/\}\s*$/, "}"));
  for (const shiftKey of [false, true]) fromLine({ key: "Tab", shiftKey, preventDefault: () => seen.push("held") }, () => btn, (el) => seen.push(el === btn ? "past the button" : "?"));
  assert.deepEqual(seen, ["held", "button", "past the button"]);
});

/* ---------- Choose Your Path ---------- */

const perks = (env = {}) => {
  const c = vm.createContext({ escapeHtml, sleeveName, albumColor: () => "#123456", currentSongs: [], roundHintSong: null, extraSecondsPerRound: 0,
    baseSeconds: () => 10, bankedSeconds: 0, pathMulligans: 0, perkAlbum: null, perkReveals: new Set(), ...env });
  vm.runInContext(section("const forkClockSaid =", "const curseBanSaid =") + section("const PATH_BANK_CAP =", "const PERK_BY_ID =") +
    section("const PERK_SAYS = {", "// Choose Your Path: spend a Mulligan") + "\nObject.assign(globalThis, { PERKS, PERK_SAYS });", c);
  return c;
};

test("every perk says where it stands, or has a button of its own that does", () => {
  const c = perks({ currentSongs: [{ title: "“22”", album: "Red" }] });
  const silent = [...c.PERKS].map((p) => p.id).filter((id) => !c.PERK_SAYS[id]);
  assert.deepEqual(silent, ["swap", "pocket"]);
  const says = (id, set = {}) => { Object.assign(c, set); return text(c.PERK_SAYS[id]()); };
  c.PERKS.find((p) => p.id === "encore").apply();
  assert.equal(says("encore"), "13s a page");
  assert.deepEqual([says("bank"), says("bank", { bankedSeconds: 6.6 })], ["+0s this page", "+7s this page"]);
  assert.deepEqual([says("second"), says("second", { pathMulligans: 2 })], ["used up", "2 left"]);
  assert.equal(says("openbook"), "starts with “2”");
  assert.equal(says("liner"), "from Red");
  assert.equal(says("turf", { perkAlbum: "The Tortured Poets Department" }), "Tortured Poets");
  assert.equal(says("openbook", { currentSongs: [] }), "no song fits, so swap it");
});

test("a perk's card says the number its lever gives", () => {
  const c = perks({ perkBank: false, skipTokens: 0, perkHints: false, hintBudgetLeft: Infinity });
  const take = (id) => { const p = c.PERKS.find((x) => x.id === id); p.apply(); return p.desc; };
  assert.match(take("second"), /three times this run/);
  assert.equal(c.pathMulligans, 3);
  assert.match(take("pocket"), /^four hints/);
  assert.equal(c.hintBudgetLeft, 4);
});

test("a second chance is spent once a page, and says what was wrong", () => {
  const body = section("  if (!correct && currentChallenge && currentChallenge.rule === \"path\"", "  roundResults[round - 1] = correct;");
  const c = vm.createContext({ correct: false, currentChallenge: { rule: "path" }, pathMulligans: 3, pathGoPage: 0, round: 5, song: null, isTimeout: true, said: [], turned: 0,
    roundLocked: true, roundStart: 0, roundFirstKeyLeft: [], performance, escapeHtml, censor: (t) => t, printedWord: (w) => w, currentWord: "drag",
    $: () => ({}), showPlayArea() {}, renderPerkBanner() {}, noteWrongSubmission() {}, startTimer() {}, softRejectFlash: (h) => c.said.push(text(h)) });
  const miss = (song) => vm.runInContext(`song = ${JSON.stringify(song || null)}; isTimeout = !song; (() => { ${body}\nturned++; })()`, c);
  miss(); miss();
  assert.deepEqual([c.pathMulligans, c.turned], [2, 1], "one dead word costs one, and the page turns");
  c.round = 6;
  miss({ title: "Karma" });
  assert.deepEqual([c.pathMulligans, c.turned], [1, 1]);
  assert.deepEqual([...c.said], ["out of time. one more go", "“Karma” never sings “drag”. one more go"]);
});

test("Home Turf deals words that are the album's own", () => {
  vm.runInContext(section("const TURF_OWN =", "/* ---------- The forward page turn"), box);
  box.pickAlbumWord = () => assert.fail("nine pages ran the album's own words dry");
  for (const album of STUDIO_ALBUMS) {
    box.perkAlbum = album; box.usedWords = [];
    const here = [], own = [];
    for (let i = 0; i < 9; i++) {
      const w = box.pickTurfWord(), held = box.validSongs(w, false, true);
      here.push(held.filter((s) => s.album === album).length);
      own.push(w);
    }
    assert.ok(here.every((n) => n >= 2), `${album}: ${own}`);
    assert.equal(new Set(own).size, 9, `${album} dealt a word twice`);
  }
});

test("Crowd Pleaser has words enough for the rest of a run, and none of them is Easy's", () => {
  const [, least, most] = app.match(/if \(perkCrowd\) \{[^]{0,200}?n >= (\d+) && n <= (\d+)/);
  assert.match(perks().PERKS.find((p) => p.id === "crowd").desc, +least === 10 ? /ten songs or more/ : /^$/);
  const n = (w) => box.songCount(box.validSongs(w, false, true)), common = box.wordBuckets.normal.filter((w) => n(w) >= least && n(w) <= most);
  assert.ok(common.length > 100, `${common.length} words`);
});

test("Off The Record puts the songs it lets in on the list", () => {
  const env = { effectiveNoTitle: () => false, gameType: "challenge", currentChallenge: { rule: "path" }, promptWordLegible: () => true,
    isWildcardRound: () => false, bothRuleActive: () => false, titleHoldsWord: (s) => /gold/.test(s.title), giveawaysHidden: true, perkNoTitleOff: true,
    currentSongs: [{ title: "gold rush" }, { title: "Daylight" }] };
  const { isGiveawayPick } = lift(APP, "isGiveawayPick", env);
  assert.equal(isGiveawayPick({ title: "gold rush" }), false);
  env.perkNoTitleOff = false;
  assert.equal(isGiveawayPick({ title: "gold rush" }), true, "an easy mode still leaves them to be typed out");
});

/* ---------- The hint button ---------- */

test("the hint button gives one number, and fills only the hints that can still be pressed", () => {
  const said = (hintTier, hintBudgetLeft, album = false) => {
    const btn = {};
    lift(APP, "paintHintBtn", { hintTier, hintBudgetLeft, hintRungs: () => (album ? 2 : 3),
      hintBudgetActive: () => Number.isFinite(hintBudgetLeft) }).paintHintBtn(btn);
    return [text(btn.innerHTML), (btn.innerHTML.match(/<i>/g) || []).length];
  };
  assert.deepEqual(said(0, Infinity), ["need a hint? 3 of 3 left", 3]);
  assert.deepEqual(said(1, Infinity), ["another hint? 2 of 3 left", 2]);
  assert.deepEqual(said(3, Infinity), ["no more hints", 0], "and none when there are none");
  assert.deepEqual(said(0, Infinity, true), ["need a hint? 2 of 2 left", 2], "Album Focus names the album already");
  assert.deepEqual(said(2, Infinity, true), ["another hint? 1 of 2 left", 1]);
  assert.deepEqual(said(0, 1), ["need a hint? 1 left this run", 1]);
  assert.deepEqual(said(0, 40), ["need a hint? 40 left this run", 3]);
  assert.deepEqual(said(1, 0), ["no more hints 0 left this run", 0]);
  assert.deepEqual(said(3, 2), ["no more on this page 2 left this run", 0]);
});

/* ---------- Devil's Path ---------- */

const devil = (noTitle = true) => {
  const c = vm.createContext({ devilCursesTaken: [], devilBannedAlbums: [], devilBannedInitials: [], effectiveNoTitle: () => noTitle, shuffle,
    baseSeconds: () => 10, extraSecondsPerRound: 0, escapeHtml, sleeveName, albumInWords: (a) => a, albumWordMap: Object.fromEntries(STUDIO_ALBUMS.map((a) => [a, ["x"]])), STUDIO_ALBUMS });
  vm.runInContext(section("const forkClockSaid =", "// Shrinking Timer: this round's clock") + section("function pickDevilAlbum(", "// The curse that bars a song") +
    section("const DEVIL_MARKS = {", "function showDevilFork(") + "\nObject.assign(globalThis, { DEVIL_CURSES, CURSE_SAYS, DEVIL_MARKS });", c);
  return c;
};

test("a bargain is always between two kinds of curse, and no run is dealt two clocks", () => {
  const cat = (c) => c.cat;
  const sides = [CHALLENGE_BY_ID["devils-path"].forks, CHALLENGE_BY_ID["devils-path"].hard.forks], c = devil();
  for (const forks of sides) for (let run = 0; run < 300; run++) {
    c.devilCursesTaken = [];
    for (const fork of forks) {
      const pair = [...c.dealDevilOffer()];
      assert.equal(pair.length, 2);
      assert.notEqual(cat(pair[0]), cat(pair[1]), `after page ${fork}: ${pair.map((p) => p.id)}`);
      c.devilCursesTaken.push(pair[run % 3 ? 0 : 1].id);
    }
    const taken = c.devilCursesTaken.map((id) => [...c.DEVIL_CURSES].find((x) => x.id === id));
    assert.ok(taken.filter((x) => x.cat === "time").length <= 1, c.devilCursesTaken.join());
    assert.equal(new Set(c.devilCursesTaken).size, forks.length);
  }
});

test("the last curse on the dark side bites on more than one page", () => {
  assert.ok(Math.max(...CHALLENGE_BY_ID["devils-path"].hard.forks) <= TOTAL_ROUNDS - 2);
});

test("every curse signed is listed by its drawing and what it does now", () => {
  const c = devil();
  for (const x of c.DEVIL_CURSES) assert.ok(c.DEVIL_MARKS[x.id], x.id);
  for (const id of ["drain", "ban2", "initials", "ban1"]) {
    [...c.DEVIL_CURSES].find((x) => x.id === id).build([]).apply();
    c.devilCursesTaken.push(id);
  }
  c.devilBannedAlbums = ["Taylor Swift", "The Tortured Poets Department"];
  assert.equal(text(c.devilHeldHTML()), "6s a page no debut album no T or S no Tortured Poets");
  assert.equal(c.devilHeldHTML().match(/cpc-mark/g).length, 4);
  const saysOne = [...c.DEVIL_CURSES].filter((x) => !/^ban/.test(x.id)).every((x) => c.CURSE_SAYS[x.id]());
  assert.ok(saysOne);
});

test("Devil's Path has no banner until something is signed", () => {
  let gone = 0;
  const env = { gameType: "challenge", currentChallenge: { rule: "devil" }, devilCursesTaken: [], $: () => ({ remove: () => { gone++; } }),
    ensureChallBanner: () => assert.fail("a banner with nothing on it"), devilHeldHTML: () => "" };
  lift(APP, "renderDevilBanner", env).renderDevilBanner();
  assert.equal(gone, 1);
});
