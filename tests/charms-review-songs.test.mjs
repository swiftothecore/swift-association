// The charms review's new ones about which songs answer a page. Played over the real catalogue: a page is a word's
// place taken by the song it was answered with, and what each one earns is read off the game's own hooks.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import * as util from "../js/util.js";
import * as match from "../js/match.js";
import * as config from "../js/config.js";
import * as storage from "../js/storage.js";
import * as feats from "../js/charmfeats.js";
import { lift, liftSource } from "./helpers/lift.mjs";

const APP = "../../js/app.js";
const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const app = read("../js/app.js");
const section = (a, b) => {
  const start = app.indexOf(a), end = app.indexOf(b, start);
  assert.ok(start >= 0 && end > start, `Missing app section: ${a}`);
  return app.slice(start, end);
};

/* ---------- A game on her songs ---------- */

const world = (() => {
  const c = vm.createContext({ ...util, ...match, ...config, console, feats, box: { value: "" }, $: () => c.box,
    wordRegexCore: match.wordRegex, effectiveStrict: () => false, indexPlayableWords() {}, bonusGame: null, focusAlbum: null,
    allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(), playableWords: [], challengeWordPools: null, albumWordMap: {},
    albumOrder: [], wordBuckets: {}, rareFindMax: 5, lyricVocab: new Set(), lyricApostrophes: new Map(), promptRxCache: new Map(),
    singingSoFar: () => false, cataloguePageHasWord: () => false, customInfinite: () => c.gameType === "custom" && c.pages === 0,
    sessionRounds: () => (c.gameType === "custom" && c.pages) || 13,
    today: "2026-06-15", todayKey: () => c.today, activeCorpus: "taylor", got: [], unlock: (id) => c.got.push(id), initialSongs: [],
    gameType: "classic", pages: 13, round: 0, roundSongs: [], runCarry: null });
  vm.runInContext(section("function wordRegex(", "// Marginalia warning:") + section("function baseTitleOf(", "// The song a variant is") + section("function installCorpus(", "// These builders run synchronously") +
    section("const TYPO_MIN_TITLE", "/* A title of ACRONYM_MIN_WORDS") +
    ["releasedSongs", "snapshotCorpus", "oneTypoApart", "titleWords", "isTrackNumber", "acronymSongs", "acronymSong", "catalogueCharmsLive", "ownRunSongs", "baseVersionOf", "lastTitleWords", "checkCatalogueCharms", "checkTypedTitleCharms"]
      .map((n) => `\n${liftSource(APP, n)}`).join(""), c);
  c.installCorpus(JSON.parse(read("../data/songs.json")), JSON.parse(read("../data/words.json")), { aliases: true });
  return c;
})();
const song = (title) => world.allSongs.find((s) => s.title === title) || assert.fail(`no song called ${title}`);
const game = (over = {}) => Object.assign(world, { gameType: "classic", pages: 13, round: 0, roundSongs: [], runCarry: null, today: "2026-06-15",
  activeCorpus: "taylor", got: [], initialSongs: [], ...over });
// One page, answered right with a title (as `typed`, where that matters) or missed with null, as the verdict has it.
function page(title, typed = title) {
  world.round++;
  world.roundSongs[world.round - 1] = title;
  world.got = [];
  if (!title) return world.got;
  world.box.value = typed;
  world.checkCatalogueCharms(song(title));
  world.checkTypedTitleCharms(song(title));
  return world.got;
}
const play = (titles, over) => { game(over); return titles.map((t) => [...page(t)]); };
const earned = (id, titles, over) => play(titles, over).flat().includes(id);

test("a song she never released, and only one of the nine", () => {
  const UNRELEASED = "answer-unreleased-song", nine = world.allSongs.filter((s) => s.album === config.UNRELEASED_ALBUM);
  assert.equal(nine.length, 9);
  for (const s of nine) assert.ok(earned(UNRELEASED, [s.title]), s.title);
  assert.ok(!earned(UNRELEASED, ["You'll Always Find Your Way Back Home", "Only The Young", "Better Man"]));
});

test("nothing of hers is earned on a guest's songs, or on everybody's at once", () => {
  for (const over of [{ gameType: "guest", activeCorpus: "olivia" }, { gameType: "guest" }, { gameType: "lineup", activeCorpus: "blend" }]) {
    assert.deepEqual(play(["I'd Lie", "London Boy", "So Long, London", "thanK you aIMee"], over).flat(), []);
  }
});

test("five titles running spell SWIFT, whatever comes before the first letter", () => {
  const SWIFT = "spell-swift-with-5-titles";
  assert.deepEqual(play(["Mine", '"Slut!"', "willow", "I'd Lie", "False God", "'tis the damn season"]).map((g) => g.includes(SWIFT)),
    [false, false, false, false, false, true], "on the last letter, and not before");
  assert.ok(earned(SWIFT, ["seven", "Wood", "ivy", "Fifteen", "The Man"]), "The Man starts with a T, and seven with an S");
  assert.ok(!earned(SWIFT, ["Style", "willow", null, "Invisible", "Fifteen", "Timeless"]), "a miss breaks it");
  assert.ok(!earned(SWIFT, ["Style", "willow", "Fifteen", "Invisible", "Timeless"]), "in that order");
  assert.ok(!earned(SWIFT, ["Style", "The Way I Loved You", "ivy", "Fifteen", "Timeless"]), "“The” is not passed over");
  assert.ok(feats.spellsSwift(["(Something)", "...Wood", "“ivy”", "Fifteen", "Timeless"]));
});

test("an Infinite run that carried on from a Classic one spells it on its own pages", () => {
  const SWIFT = "spell-swift-with-5-titles", over = { gameType: "infinite" };
  game(over);
  for (const t of ["Style", "willow", "ivy"]) page(t);
  world.runCarry = { from: 3 };
  assert.ok(![...page("Fifteen"), ...page("Timeless")].includes(SWIFT));
  assert.ok(["Style", "willow", "ivy", "Fifteen", "Timeless"].flatMap((t) => [...page(t)]).includes(SWIFT));
});

test("a number's song on the page of its number", () => {
  const COUNT = "answer-number-song-on-its-own-page";
  const at = (n, title, over) => { game({ round: n - 1, ...over }); return page(title).includes(COUNT); };
  for (const [n, title] of [[1, "the 1"], [7, "seven"], [15, "Fifteen"], [22, "22"]]) {
    assert.ok(at(n, title, { gameType: n > 13 ? "infinite" : "classic" }), title);
    assert.ok(!at(n + 1, title), `${title} a page late`);
  }
  assert.ok(!at(7, "the 1") && !at(1, "seven"));
  game({ round: 6 });
  assert.ok(!page(null).includes(COUNT), "a page 7 missed");
  assert.ok(at(15, "Fifteen", { gameType: "infinite", runCarry: { from: 13 } }), "a run carried on from Classic goes by the number it shows");
});

test("a Christmas song in January, and no other month or winter song", () => {
  const LIGHTS = "answer-christmas-song-in-january";
  assert.equal(world.allSongs.filter((s) => s.album === "Holiday Collection").length, 7);
  for (const today of ["2027-01-01", "2027-01-31"]) assert.ok(earned(LIGHTS, ["Christmas Tree Farm"], { today }));
  for (const today of ["2026-12-31", "2027-02-01", "2026-11-01"]) assert.ok(!earned(LIGHTS, ["Christmas Tree Farm"], { today }), today);
  assert.ok(!earned(LIGHTS, ["'tis the damn season", "New Year's Day"], { today: "2027-01-01" }));
});

test("three songs on the days they name, which the desk already marks", () => {
  const DATE = "answer-song-on-the-date-it-names";
  for (const [md, title] of Object.entries(feats.DATED_SONGS)) {
    assert.ok(config.TS_MILESTONES.some((m) => m.md === md && m.kind === "songday" && m.title === title), title);
    assert.ok(earned(DATE, [title], { today: `2027-${md}` }));
    assert.ok(!earned(DATE, [title], { today: "2027-04-30" }), `${title} on another day`);
  }
  assert.equal(Object.keys(feats.DATED_SONGS).length, 3);
  assert.ok(!earned(DATE, ["Last Kiss"], { today: "2027-04-29" }), "one song on another's day");
});

test("never ever, twice in one game", () => {
  const EVER = "answer-never-ever-twice-one-game", NEVER = "We Are Never Ever Getting Back Together";
  assert.deepEqual(play([NEVER, "Mine", null, NEVER]).map((g) => g.includes(EVER)), [false, false, false, true]);
  assert.ok(!earned(EVER, [NEVER, "Mine", "Mine"]));
  game({ gameType: "infinite" });
  page(NEVER);
  world.runCarry = { from: 1 };
  assert.ok(!page(NEVER).includes(EVER), "once in the Classic game and once in the run after it");
});

test("London Boy, then So Long, London, in that order", () => {
  const LONDON = "answer-london-boy-then-so-long-london", BOY = "London Boy", LONG = "So Long, London";
  assert.deepEqual(play([BOY, "Mine", null, LONG]).map((g) => g.includes(LONDON)), [false, false, false, true]);
  assert.ok(!earned(LONDON, [LONG, "Mine", BOY]));
  assert.ok(earned(LONDON, [LONG, BOY, LONG]));
});

test("three tracks running down one studio album", () => {
  const FOLLOW = "answer-3-tracks-in-album-order";
  assert.deepEqual(play(["Style", "Out Of The Woods", "All You Had To Do Was Stay"]).map((g) => g.includes(FOLLOW)), [false, false, true]);
  assert.ok(!earned(FOLLOW, ["Style", "Out Of The Woods", null, "All You Had To Do Was Stay"]), "a miss breaks it");
  assert.ok(!earned(FOLLOW, ["All You Had To Do Was Stay", "Out Of The Woods", "Style"]), "not going back up it");
  assert.ok(!earned(FOLLOW, ["Style", "All You Had To Do Was Stay", "Shake It Off"]), "nor skipping one");
  assert.ok(!earned(FOLLOW, ["the lakes", "willow", "champagne problems"]), "nor over the end of one album into the next");
  assert.ok(!earned(FOLLOW, ["Last Christmas", "Christmases When You Were Mine", "Santa Baby"]), "a list that is not a studio album");
  assert.ok(!earned(FOLLOW, ["Hits Different", "Snow On The Beach (Remix)", "Karma (Remix)"]), "songs filed past the end of one");
  assert.ok(earned(FOLLOW, ["The Great War", "Bigger Than The Whole Sky", "Paris"], { gameType: "infinite" }));
  assert.ok(earned(FOLLOW, ["I Knew You Were Trouble", "All Too Well (10 Minute Version)", "22"]), "a word only the long one sings credits it for track 5");
});

test("every title with a name in it is a song, and there are nineteen", () => {
  assert.equal(config.TITLES_WITH_NAMES.size, 19);
  for (const title of config.TITLES_WITH_NAMES) assert.ok(!song(title)._unreleased, title);
});

test("five different names in one game of thirteen pages", () => {
  const NAMES = "answer-5-titles-with-names-one-game", four = ["Tim McGraw", "betty", "Santa Baby", "Macavity"];
  assert.deepEqual(play([...four, "Mine", "Elizabeth Taylor"]).map((g) => g.includes(NAMES)), [false, false, false, false, false, true]);
  assert.ok(!earned(NAMES, [...four, "betty", null, "Cornelia Street", "willow"]), "the same one twice, and two that are nobody");
  for (const over of [{ gameType: "daily" }, { gameType: "album" }, { gameType: "custom", pages: 13 }]) assert.ok(earned(NAMES, [...four, "Peter"], over), over.gameType);
  for (const over of [{ gameType: "infinite" }, { gameType: "custom", pages: 0 }, { gameType: "custom", pages: 40 }]) assert.ok(!earned(NAMES, [...four, "Peter"], over), over.gameType);
});

/* ---------- What was typed ---------- */

test("Taylor's Version, written out after a song she re-recorded", () => {
  const TV = "type-taylors-version-after-title";
  const typed = (title, line) => { game(); return page(title, line).includes(TV); };
  for (const line of ["Love Story (Taylor's Version)", "love story taylor’s version", "Love Story TV", "Love Story [Taylors Version]", "love stroy (tv)"]) assert.ok(typed("Love Story", line), line);
  assert.ok(typed("Better Man", "Better Man (Taylor's Version) (From The Vault)"));
  assert.ok(typed("We Are Never Ever Getting Back Together", "wanegbt tv"));
  assert.ok(typed("All Too Well (10 Minute Version)", "all too well (taylor's version)"), "a page only the long one fits");
  for (const line of ["Love Story", "Love Story (Tay", "Love Story (Taylor's Vers", "tv", "Fifteen (Taylor's Version)"]) assert.ok(!typed("Love Story", line), line);
  assert.ok(!typed("Lover", "Lover (Taylor's Version)"));
  assert.ok(!typed("All Too Well (10 Minute Version)", "all too well (10 minute version)"));
});

test("the capitals of thanK you aIMee, with a phone's own first one let off", () => {
  const AIMEE = "type-thank-you-aimee-capitals", typed = (line) => { game(); return page("thanK you aIMee", line).includes(AIMEE); };
  for (const line of ["thanK you aIMee", "ThanK you aIMee", "  thanK  you aIMee "]) assert.ok(typed(line), line);
  for (const line of ["thank you aimee", "Thank You Aimee", "THANK YOU AIMEE", "thanK you AIMee", "thanK You aIMee", "thanK you aImee", "thanK you"]) assert.ok(!typed(line), line);
});

test("three different songs by nothing but their initials, in one game", () => {
  const INITIALS = "answer-3-pages-with-initials-one-game";
  const typed = (pages, over) => { game(over); return pages.map(([title, line]) => page(title, line).includes(INITIALS)); };
  const lwymmd = ["Look What You Made Me Do", "lwymmd"], wanegbt = ["We Are Never Ever Getting Back Together", "W.A.N.E.G.B.T."], atw = ["All Too Well", "atw"];
  assert.deepEqual(typed([lwymmd, ["Mine", "Mine"], wanegbt, [null], atw]), [false, false, false, false, true]);
  assert.ok(typed([lwymmd, wanegbt, atw], { gameType: "infinite" }).includes(true));
  assert.ok(!typed([lwymmd, lwymmd, lwymmd]).includes(true), "three different songs");
  assert.ok(!typed([lwymmd, atw, ["All Too Well (10 Minute Version)", "atw"]]).includes(true), "two versions are one song");
  assert.ok(!typed([lwymmd, wanegbt, ["All Too Well", "atw tv"]]).includes(true), "the whole line");
  assert.ok(!typed([lwymmd, wanegbt, ["Red", "red"], ["ivy", "ivy"]]).includes(true), "a title is not initials");
});

test("the initials survive a reload in the middle of a Daily, and start again with a new run", () => {
  const list = (o) => ({ ...o, ...Object.fromEntries(["roundResults", "roundAlbums", "roundWords", "roundSongs", "roundVerseTier", "roundTimes", "roundRejects", "roundTyped", "roundFirstPick",
    "usedWords", "recentEras", "roundAnswerAlbums", "verseKeepsake", "lyricAnswerSongs", "newlyUnlocked", "newlyFound"].map((k) => [k, []])) });
  const env = list({ initialSongs: ["22", "Mine"], settings: {} });
  const { dailyProgressSnapshot, restoreDailyProgress } = lift(APP, ["dailyProgressSnapshot", "restoreDailyProgress", "runFindsSnapshot"], env);
  const saved = JSON.parse(JSON.stringify(dailyProgressSnapshot("2026-12-31")));
  env.initialSongs = [];
  restoreDailyProgress(saved);
  assert.deepEqual(env.initialSongs, ["22", "Mine"]);
  delete saved.initialSongs;
  restoreDailyProgress(saved);
  assert.deepEqual(env.initialSongs, [], "a day begun before this was kept");
  for (const name of ["resetRunState", "startInfinite"]) assert.match(liftSource(APP, name), /\n +initialSongs = \[\];/, name);
});

test("a sung line is never read as something typed, and nothing is read off a page that was missed", () => {
  const calls = liftSource(APP, "submitAnswer").split("\n").filter((l) => /check(TypedTitle|Catalogue)Charms\(/.test(l)).map((l) => l.trim());
  assert.deepEqual(calls, ["if (correct) checkCatalogueCharms(song);", "if (correct && !lyricMatch) checkTypedTitleCharms(song);"]);
});

/* ---------- What the notebook adds up to ---------- */

class MemoryStorage {
  values = new Map();
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}
const ALBUM = "answer-every-song-on-one-album", VAULT = "answer-every-vault-song", LIST = "answer-13-words-missed-before";
const released = world.allSongs.filter((s) => !s._unreleased);
const FOLDS = JSON.parse(app.match(/\nconst CATALOGUE_FOLD_TYPES = (\[.*?\]);/)[1]);
// A notebook, and the game's own fold over it. What comes back is what that game's end earned.
function notebook() {
  globalThis.localStorage = new MemoryStorage();
  const env = { feats, gameType: "classic", releasedSongs: () => released, playableWords: [], recallsOwnSongs: () => true, foldsCatalogue: () => FOLDS.includes(env.gameType),
    checkWordCharms() {}, recordWordSongs() {},
    loadSongTally: storage.loadSongTally, loadCaughtWords: storage.loadCaughtWords, recordGameTally: storage.recordGameTally };
  let got = [];
  env.unlock = (id) => got.push(id);
  lift(APP, ["foldCatalogue", "checkTallyCharms"], env);
  return { env, end: (rounds, over = {}) => { got = []; Object.assign(env, { gameType: "classic", ...over }); env.foldCatalogue(rounds); return got; } };
}
const named = (titles) => titles.map((title) => ({ correct: true, title, album: song(title).album, word: null }));
const right = (...words) => words.map((word) => ({ correct: true, title: "Mine", album: "Speak Now", word }));
const missed = (...words) => words.map((word) => ({ correct: false, title: null, album: null, word }));
const some = (n, from = 0) => Array.from({ length: n }, (_, i) => `word${i + from}`);

test("every song on one studio album, on the game that names the last of them", () => {
  const lengths = config.STUDIO_ALBUMS.map((a) => released.filter((s) => s.album === a).length);
  assert.equal(Math.min(...lengths), 15);
  for (const album of config.STUDIO_ALBUMS) {
    const book = notebook(), all = released.filter((s) => s.album === album).map((s) => s.title);
    assert.ok(!book.end(named(all.slice(1))).includes(ALBUM), album);
    assert.ok(book.end(named([all[0]])).includes(ALBUM), album);
  }
  const book = notebook();
  assert.ok(!book.end(named(released.filter((s) => s.album === "Holiday Collection").map((s) => s.title))).includes(ALBUM), "a studio album");
});

test("every vault song", () => {
  const book = notebook(), all = [...config.VAULT_TRACKS];
  assert.equal(all.length, 26);
  assert.ok(!book.end(named(all.slice(1))).includes(VAULT));
  assert.ok(book.end(named([all[0]]), { gameType: "challenge" }).includes(VAULT), "whichever game writes it");
});

test("a notebook that had done it already is told at its next game's end, whatever that game was", () => {
  const book = notebook();
  storage.recordGameTally([...named(released.filter((s) => s.album === "reputation" || s.vault).map((s) => s.title)), ...missed(...some(13))]);
  storage.recordGameTally(right(...some(13)));
  assert.deepEqual(book.end(missed("rain")).sort(), [ALBUM, VAULT, LIST].sort());
});

test("a sandboxed game writes nothing and is asked nothing", () => {
  const book = notebook();
  storage.recordGameTally(named([...config.VAULT_TRACKS]));
  for (const gameType of ["custom", "guest", "lineup", "ruthless"]) assert.deepEqual(book.end(right("rain"), { gameType }), [], gameType);
});

test("thirteen words missed in one game and answered in a later one", () => {
  const book = notebook();
  assert.ok(!book.end(missed(...some(13))).includes(LIST));
  assert.ok(!book.end(right(...some(12))).includes(LIST), "twelve of them");
  assert.ok(!book.end(right("word0", "word1", "sun")).includes(LIST), "two again, and one that never beat anybody");
  assert.ok(book.end(right("word12")).includes(LIST));
  const other = notebook();
  other.end(missed(...some(12)));
  other.end(right(...some(12)));
  assert.ok(!other.end([...missed("rain"), ...right("rain")]).includes(LIST), "missed and answered inside one game");
});

test("a word that beats you again after you answered it still counts once, and only once", () => {
  const book = notebook();
  book.end(missed(...some(13)));
  book.end(right(...some(12)));
  book.end(missed(...some(12)));
  assert.ok(!book.end(right(...some(12))).includes(LIST));
  assert.ok(book.end(right("word12")).includes(LIST));
});

test("a notebook from before answered words were kept can finish the list", () => {
  const book = notebook();
  localStorage.setItem(config.TALLY_KEY, JSON.stringify({ songs: {}, albums: {}, words: Object.fromEntries(some(12).map((w) => [w, 1])), misses: Object.fromEntries(some(13).map((w) => [w, 1])) }));
  assert.ok(!book.end(missed("rain")).includes(LIST));
  assert.ok(book.end(right("word12")).includes(LIST));
});

test("every charm built here is one the game has", () => {
  for (const id of [ALBUM, VAULT, LIST, "answer-unreleased-song", "spell-swift-with-5-titles", "answer-number-song-on-its-own-page", "answer-3-tracks-in-album-order",
    "answer-5-titles-with-names-one-game", "answer-3-pages-with-initials-one-game", "type-taylors-version-after-title", "answer-london-boy-then-so-long-london",
    "type-thank-you-aimee-capitals", "answer-never-ever-twice-one-game", "answer-christmas-song-in-january", "answer-song-on-the-date-it-names"]) assert.ok(config.ACH_BY_ID[id], id);
});
