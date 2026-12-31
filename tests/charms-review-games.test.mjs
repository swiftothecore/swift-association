// The new charms about how a game went, on every shelf but Challenges (the charms review, 2026-12-31). Each is asked for the
// feat and for the nearest thing to it. The pure half is js/charmfeats.js, and the hooks are run as js/app.js has them.
import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { lift, liftSource } from "./helpers/lift.mjs";
import * as feats from "../js/charmfeats.js";
import * as S from "../js/storage.js";
import * as config from "../js/config.js";
import * as links from "../js/sentlinks.js";
import { BONUS_GAMES, ACH_BY_ID, ACH_GROUP_OF, ALBUM_FOCUS_TARGET, GUESTS, GUEST_TARGET, MODES, STUDIO_ALBUMS, TOTAL_ROUNDS, TS_MILESTONES } from "../js/config.js";
import { anniversaryNote, normalizeLyric, normalizeTitle, versionFamilies } from "../js/util.js";
import { GUEST_SONGS } from "../js/guestsongs.js";

const APP = "../../js/app.js";
const app = readFileSync(new URL("../js/app.js", import.meta.url), "utf8");
class MemoryStorage {
  values = new Map();
  get length() { return this.values.size; }
  key(index) { return [...this.values.keys()][index] ?? null; }
  getItem(key) { return this.values.get(key) ?? null; }
  setItem(key, value) { this.values.set(key, String(value)); }
  removeItem(key) { this.values.delete(key); }
}
beforeEach(() => { globalThis.localStorage = new MemoryStorage(); });

const grouped = JSON.parse(readFileSync(new URL("../data/songs.json", import.meta.url), "utf8"));
const songs = grouped.flatMap(({ album, songs: list }) => list.map((s) => ({ ...s, album, lyrics: s.sections.flatMap((x) => x.lines).join("\n") })));
const families = versionFamilies(songs);
for (const s of songs) s._family = families.get(s);
const song = (title) => songs.find((s) => s.title === title);
const rows = (s, part, not = false) => s.sections.filter((x) => part.test(x.label) !== not).flatMap((x) => x.lines);
const long = (list) => list.filter((l) => normalizeLyric(l).split(" ").length >= 5);
// A line sung as it is printed, the way the matcher hands it back.
const sung = (line) => ({ line, said: normalizeLyric(line) });

const IDS = { 1: "finish-game-a-friend-sent", 2: "admit-every-guest", 4: "score-7-on-guest", 7: "sing-5-bridges-one-game", 14: "streak-10-on-last-life-infinite",
  16: "type-right-answer-then-send-wrong", 18: "two-scores-add-up-to-13", 25: "perfect-13-no-home-album", 27: "sing-10-minute-version-line",
  28: "answer-every-song-by-one-guest", 30: "score-10-lyricist-no-chorus", 31: "sing-10-pages-one-daily", 38: "score-1", 40: "play-on-friday-the-13th",
  44: "answer-30-songs-no-repeats-infinite", 48: "beat-album-on-its-birthday" };

test("each of them is a charm, is given somewhere, and no challenge can give one while it is played", () => {
  for (const id of Object.values(IDS)) {
    assert.ok(ACH_BY_ID[id], id);
    assert.ok(app.includes(`unlock("${id}"`), id);
    assert.notEqual(ACH_GROUP_OF[id], "challenges", id);
  }
});

/* ---------- NEW 1: a game a friend sent ---------- */
const SENT = [[{ kind: "challenge", id: "vanishing-word" }, { gameType: "challenge", currentChallenge: { id: "vanishing-word" } }],
  [{ kind: "bonus", id: "redacted" }, { gameType: "classic", bonusGame: { id: "redacted" } }],
  [{ kind: "ruthless", lens: "verse-2" }, { gameType: "ruthless", bonusGame: { id: "ruthless" }, ruthlessLensId: "verse-2" }],
  [{ kind: "word" }, { gameType: "classic" }], [{ kind: "same" }, { gameType: "classic" }], [{ kind: "daily" }, { gameType: "daily" }],
  [{ kind: "album", album: "Red" }, { gameType: "album", focusAlbum: "Red" }], [{ kind: "guest", guest: "beyonce" }, { gameType: "guest", guestRunId: "beyonce" }],
  [{ kind: "infinite" }, { gameType: "infinite" }]];
function notebook(over = {}) {
  const got = [], env = { feats, bonusGame: null, ruthlessLensId: null, currentChallenge: null, focusAlbum: null, guestRunId: null, gameType: "classic",
    sentNext: null, sentGame: null, friendsOnPage: () => [], unlock: (id) => got.push(id), ...over };
  lift(APP, ["takeSentNext", "checkSentCharm"], env);
  return { env, got, end: (shelf = !!over.bonusGame) => { got.length = 0; env.checkSentCharm(shelf); return got.includes(IDS[1]); } };
}
test("a game off any kind of friend's link counts once, and not the replay of it", () => {
  for (const [sent, playing] of SENT) {
    const { env, end } = notebook({ sentNext: sent, ...playing });
    env.takeSentNext();
    assert.equal(end(), true, sent.kind);
    env.takeSentNext();   // the same game again, off its own page
    assert.equal(end(), false, sent.kind + " replayed");
  }
});
test("a link that was opened and not played gives nothing to the game played instead", () => {
  for (const [sent] of SENT) for (const [other, playing] of SENT) {
    if (sent === other || [sent, other].every((s) => ["word", "same"].includes(s.kind))) continue;   // both of those are a Classic game
    const { env, end } = notebook({ sentNext: sent, ...playing });
    env.takeSentNext();
    assert.equal(end(), false, `${sent.kind} against ${other.kind}`);
  }
  // Another of the same kind is another game: the guest's songs never came through, and somebody else was picked.
  for (const [sent, playing] of [[{ kind: "guest", guest: "beyonce" }, { gameType: "guest", guestRunId: "wicked-soundtrack" }],
    [{ kind: "challenge", id: "name-three" }, { gameType: "challenge", currentChallenge: { id: "both-of-us" } }]]) {
    const { env, end } = notebook({ sentNext: sent, ...playing });
    env.takeSentNext();
    assert.equal(end(), false);
  }
  // A game off the shelf before it leaves its name behind, and has no say in this one.
  const after = notebook({ sentNext: { kind: "word" }, bonusGame: { id: "redacted" }, ruthlessLensId: "verse-2" });
  after.env.takeSentNext();
  assert.equal(after.end(false), true);
  // A friend's word played to the end, and then its encore: the encore is a run of the player's own.
  const { env, end } = notebook({ sentNext: { kind: "word" } });
  env.takeSentNext();
  assert.equal(end(), true);
  env.gameType = "infinite";
  assert.equal(end(), false);
});
test("a Daily with a friend's bracelet beside it counts however it was opened, and one alone doesn't", () => {
  assert.equal(notebook({ gameType: "daily", friendsOnPage: () => [{}] }).end(), true);
  assert.equal(notebook({ gameType: "daily" }).end(), false);
  assert.equal(notebook({ gameType: "classic", friendsOnPage: () => [{}] }).end(), false, "a friend's strand on another page is that game's own business");
  // The result has to be saved first: that is what tells the player's own link from a friend's.
  const end = liftSource(APP, "endGame");
  assert.ok(end.indexOf("checkSentCharm()") > end.indexOf("saveDailyResult(dateStr"));
});
test("the stamp arms it, a link of the player's own doesn't, and every start takes it", () => {
  const press = (own, copied = false) => {
    let click = null;
    const go = { set outerHTML(_) {}, addEventListener: (_, fn) => { click = fn; } }, part = { replaceWith() {}, insertAdjacentHTML() {}, addEventListener() {} };
    const sheet = { setAttribute() {}, querySelector: (q) => (q === ".brief-go" ? go : part), isConnected: true, remove() {}, focus() {} };
    const seen = [], env = { sentNext: null, linkTo: () => "", isOwnLink: () => copied, performance, document: { createElement: () => sheet, addEventListener() {}, removeEventListener() {}, body: { append() {}, classList: { add() {}, remove() {} } } } };
    lift(APP, "laySentSheet", env).laySentSheet({ name: "x", card: "", own, sent: { kind: "word" }, play: () => seen.push(env.sentNext) });
    click();
    return seen[0];
  };
  assert.deepEqual(press(false), { kind: "word" }, "and it is there before the game starts");
  assert.equal(press(true), null);
  assert.equal(press(false, true), null, "copied here before, whoever its card says it is from");
  // A link that was copied is known again when it is opened, through its words and back through what readSent makes of it.
  const store = new Map(), told = { localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, ...config, ...links, OWN_LINKS: 40, playableWords: ["love"] };
  const own = lift(APP, ["noteOwnLink", "linkTo", "isOwnLink", "ownLinks"], told);
  for (const [sent, link] of [[{ kind: "challenge", id: "vanishing-word", got: 9 }, links.dareLink("vanishing-word", 9)], [{ kind: "word", word: "love" }, links.wordLink("love", ["love"])],
    [{ kind: "bonus", id: "redacted", got: 8 }, links.bonusLink(BONUS_GAMES.find((g) => g.id === "redacted"), 8)], [{ kind: "album", album: "Red", got: 11, level: "hard" }, links.albumLink("Red", 11, "hard")],
    [{ kind: "guest", guest: GUESTS[0].id, got: 9, level: "medium" }, links.guestLink(GUESTS[0].id, 9, "medium")], [{ kind: "infinite", variant: "sudden", got: 60, level: "easy" }, links.infiniteLink(60, "easy", true)]]) {
    assert.ok(!own.isOwnLink(own.linkTo(sent)), link);
    own.noteOwnLink(link);
    assert.ok(own.isOwnLink(own.linkTo(sent)), link);
  }
  assert.ok(!own.isOwnLink(own.linkTo({ kind: "challenge", id: "vanishing-word", got: 10 })), "another score is somebody else's");
  own.noteOwnLink(links.bonusLink(BONUS_GAMES.find((g) => g.id === "track-by-track"))); own.noteOwnLink(links.dareLink("impostor"));
  const sheet = { album: "Red", total: 30, secs: 90.5 };
  for (const sent of [{ kind: "bonus", id: "track-by-track", sheet }, { kind: "bonus", id: "track-by-track" }, { kind: "challenge", id: "impostor" }]) assert.ok(!own.isOwnLink(own.linkTo(sent)), "a plain link is anybody's");
  own.noteOwnLink(links.trackLink(sheet));
  assert.ok(own.isOwnLink(own.linkTo({ kind: "bonus", id: "track-by-track", sheet })));
  assert.equal(liftSource(APP, "laySentSheet").match(/sentNext/g).length, 1, "nothing but the stamp");
  for (const fn of ["resetRunState", "startBonusGame"]) assert.equal(liftSource(APP, fn).match(/takeSentNext\(\)/g)?.length, 1, fn);
  for (const fn of ["Challenge", "Daily", "Bonus", "Ruthless", "Word", "Same", "Run"]) assert.match(liftSource(APP, "openSent" + fn), /laySentSheet\(\{ sent: \{ kind/, fn);
  // Every ending asks. A quit comes through none of these.
  for (const fn of ["markRunBreadth", "endGame"]) assert.match(liftSource(APP, fn), /checkSentCharm\(\)/, fn);
  for (const fn of ["foldBonusRunCharms", "foldTrackCharms", "foldRuthlessCharms"]) assert.match(liftSource(APP, fn), /checkSentCharm\(true\)/, fn);
  assert.doesNotMatch(liftSource(APP, "quitGame"), /checkSentCharm/);
});

/* ---------- NEW 7, 27, 30: where in the song a line is ---------- */
test("a line is told by the part it is in, and a line in two parts is in both", () => {
  const s = song("Cruel Summer");
  const only = (part) => { const others = new Set(rows(s, part, true).map(normalizeLyric)); return long(rows(s, part)).find((l) => !others.has(normalizeLyric(l))); };
  assert.deepEqual(feats.sungPart(s, sung(only(/^Bridge/))), { bridge: true, chorus: false });
  assert.deepEqual(feats.sungPart(s, sung(only(/Verse/))), { bridge: false, chorus: false });
  for (const part of [/^Chorus/, /^Pre-Chorus/]) assert.deepEqual(feats.sungPart(s, sung(only(part))), { bridge: false, chorus: true });
  // Somewhere in the catalogue a bridge sings a line of the chorus. It is a bridge line for one charm, and a chorus line for the other.
  const both = songs.flatMap((x) => { const chorus = new Set(rows(x, /chorus|refrain/i).map(normalizeLyric)); return long(rows(x, /^Bridge/)).filter((l) => chorus.has(normalizeLyric(l))).map((l) => [x, l]); })[0];
  assert.deepEqual(feats.sungPart(both[0], sung(both[1])), { bridge: true, chorus: true });
});
test("a line only started, at the end of what was sung, was not sung", () => {
  const s = { sections: [{ label: "Verse 1", lines: ["one two three four five"] }, { label: "Chorus", lines: ["six seven eight nine ten"] }] };
  const span = "one two three four five\nsix seven eight nine ten";
  assert.equal(feats.sungPart(s, { line: span, said: "one two three four five six" }).chorus, false);
  assert.equal(feats.sungPart(s, { line: span, said: "one two three four five six seven eight nine ten" }).chorus, true);
  assert.equal(feats.sungPart(s, { line: "six seven eight nine ten", said: "seven eight nine" }).chorus, true, "part of one line is that line");
});
test("the old wording of a line is read as the part it was in", () => {
  const s = { sections: [{ label: "Chorus", lines: ["the new line of it all"] }], _former: { sections: [{ label: "Chorus", lines: ["the old line of it all"] }] } };
  assert.equal(feats.sungPart(s, sung("the old line of it all")).chorus, true);
});
test("only a line cut from the short pressing is one only the long one has", () => {
  const short = song("All Too Well"), full = song("All Too Well (10 Minute Version)");
  const has = new Set(rows(short, /./).map(normalizeLyric)), shared = long(rows(full, /./)).filter((l) => has.has(normalizeLyric(l)));
  const cut = long(rows(full, /^Verse 6/)).find((l) => !normalizeLyric(short.lyrics).includes(normalizeLyric(l)));
  assert.equal(feats.onlyInTheLongOne(sung(cut), short), true);
  assert.ok(shared.length > 20);
  for (const line of shared) assert.equal(feats.onlyInTheLongOne(sung(line), short), false);
  // A shared line with the first word of a cut one after it is still the shared line.
  const said = `${normalizeLyric(shared[0])} ${normalizeLyric(cut).split(" ")[0]}`;
  assert.equal(feats.onlyInTheLongOne({ line: `${shared[0]}\n${cut}`, said }, short), false);
});

// The block of submitAnswer that a right sung line runs, on one page after another.
function singing(over = {}) {
  const src = liftSource(APP, "submitAnswer"), start = src.indexOf("  if (lyricMatch) {\n    lyricLineAnswers++;");
  const block = src.slice(start, src.indexOf("\n  }\n", start) + 4);
  const got = new Set(), nop = () => {};
  const env = { feats, gameType: "classic", runCarry: null, roundSung: [], round: 0, lyricLineAnswers: 0, verseBonus: 0, gameLyricistXp: 0, LYRIC_LEN_REF: 8, LYRIC_TIER_XP: {},
    verseKeepsake: [], lyricAnswerSongs: [], gameVersePerfect: 0, gameWholeVerses: 0, gameWordPerfect: 0, gameVersesRight: 0, gameLinesOut: 0, currentWord: "a", answerClockLeft: 5, answerPasted: false,
    unlock: (id) => got.add(id), earnPolaroid: nop, noteSungPage: nop, sungWholeSong: () => false, shownSpan: (line) => ({ line }), renderChallengeMargin: nop,
    catalogueCharmsLive: () => true, TEN_MINUTE_SONG: "All Too Well (10 Minute Version)", baseVersionOf: () => song("All Too Well"), ...over };
  const page = new Function("env", `with (env) {${block}}`);
  return { env, got, sing(s, line, m = {}) {
    env.round++; env.song = s; env.lyricMatch = { bonus: 2, tier: "perfect", coverage: 1, out: 0, ...sung(line), ...m }; env.versePlus = ["perfect", "verse"].includes(env.lyricMatch.tier);
    page(env); return got;
  } };
}
const bridges = [...new Set(songs.filter((s) => STUDIO_ALBUMS.includes(s.album) && s._family === s))].map((s) => [s, long(rows(s, /^Bridge/))[0]]).filter(([, l]) => l);
test("five bridges off five songs, as the fifth is sung", () => {
  const run = singing();
  bridges.slice(0, 4).forEach(([s, l]) => run.sing(s, l));
  assert.equal(run.got.has(IDS[7]), false);
  run.sing(...bridges[0]);
  assert.equal(run.got.has(IDS[7]), false, "the same bridge again is no fifth song");
  run.sing(...bridges[4], { out: 1 });
  assert.equal(run.got.has(IDS[7]), false, "nor is a line the page calls a word out");
  run.sing(...bridges[4], { tier: "good" });
  assert.equal(run.got.has(IDS[7]), false, "nor is part of a line");
  assert.equal(run.sing(...bridges[4]).has(IDS[7]), true);
  // In one game: an encore's classic pages were a game of their own.
  const encore = singing({ gameType: "infinite" });
  bridges.slice(0, 4).forEach(([s, l]) => encore.sing(s, l));
  encore.env.runCarry = { from: 4 };
  assert.equal(encore.sing(...bridges[4]).has(IDS[7]), false);
  for (const gameType of ["album", "guest", "custom", "challenge", "lineup"]) {
    const other = singing({ gameType });
    bridges.slice(0, 5).forEach(([s, l]) => other.sing(s, l));
    assert.equal(other.got.has(IDS[7]), false, gameType);
  }
});
test("two pressings of one song are one bridge", () => {
  const two = songs.filter((s) => s._family !== s && long(rows(s, /^Bridge/)).length && long(rows(s._family, /^Bridge/)).length)[0], run = singing();
  bridges.filter(([s]) => s !== two._family).slice(0, 3).forEach(([s, l]) => run.sing(s, l));
  for (const s of [two, two._family]) run.sing(s, long(rows(s, /^Bridge/))[0]);
  assert.equal(run.got.has(IDS[7]), false);
});
test("a cut line pays as it is sung, and not with a word wrong in it, nor on a guest's page", () => {
  const full = song("All Too Well (10 Minute Version)"), cut = long(rows(full, /^Verse 6/)).find((l) => !normalizeLyric(song("All Too Well").lyrics).includes(normalizeLyric(l)));
  assert.equal(singing().sing(full, cut).has(IDS[27]), true);
  assert.equal(singing({ gameType: "album" }).sing(full, cut).has(IDS[27]), true, "Album Focus on Red counts");
  assert.equal(singing().sing(full, cut, { out: 1 }).has(IDS[27]), false);
  assert.equal(singing().sing(full, cut, { tier: "good" }).has(IDS[27]), false);
  assert.equal(singing({ catalogueCharmsLive: () => false }).sing(full, cut).has(IDS[27]), false);
  assert.equal(singing().sing(song("All Too Well"), long(rows(full, /^Verse 1/))[0]).has(IDS[27]), false);
});

/* ---------- The endings of Classic and the Daily ---------- */
// endGame as it stands, on a finished run. Everything it draws falls away.
const HOME = Object.fromEntries(["Red", "Lover"].map((a) => [a, songs.find((s) => s.album === a).title]));
function finish(over = {}) {
  const got = new Set(), score = over.score ?? 13;
  const env = {
    feats, gameType: "classic", score, TOTAL_ROUNDS, STUDIO_ALBUMS, currentMode: { ...MODES.medium }, devNoLog: false, runCarry: null, hintsUsed: 0, lives: 0, infiniteVariant: "3lives",
    roundResults: Array.from({ length: 13 }, (_, i) => i < score), roundAlbums: Array(13).fill("Lover"), roundSongs: [], roundWords: [], roundTimes: [], roundTyped: [], roundFirstPick: [], roundRejects: [], roundVerseTier: [], roundHinted: [],
    roundSung: [], lyricLineAnswers: 0, gameTimeouts: 0, gameTimeSum: 0, verseBonus: 0, dailyRunDate: "2026-12-30", dailySealHeld: [], todayKey: () => "2026-12-30",
    loadHistory: () => [], loadDailyResult: () => null, sameNow: () => null, loadRecords: () => [], loadStats: () => ({ scoreCounts: {}, best: 0 }),
    recordGameMetrics: () => ({ noTimeoutStreak: 0, versePerfect: 0 }), totalPlayed: () => 1, dailyResultIsSealed: () => false, bumpDailyStreak: () => ({ current: 1 }), maybeShowStepUp: () => true,
    loadSongTally: () => ({ songs: { [HOME.Red]: 9, [HOME.Lover]: 1 }, albums: { Red: 9, Lover: 1 }, words: {}, misses: {} }), releasedSongs: () => songs,
    foldCatalogue() { env.folded = true; return {}; }, longestAlbumRun: () => 0, distinctStudioAlbumsHit: () => 0, recoveryCount: () => 0, hasTriangle: () => false, longestBTitleRun: () => 0,
    friendsOnPage: () => [], bonusGame: null, sentGame: null, unlock: (id) => got.add(id), ...over };
  lift(APP, ["endGame", "statsFavourites", "checkSentCharm"], env);
  env.endGame();
  return { got, env };
}
const daily = { gameType: "daily" };
test("one right is one right: a whole game with exactly one, in Classic or the Daily", () => {
  for (const over of [{}, daily]) {
    assert.equal(finish({ score: 1, ...over }).got.has(IDS[38]), true);
    for (const score of [0, 2]) assert.equal(finish({ score, ...over }).got.has(IDS[38]), false);
  }
  assert.equal(finish({ score: 1, gameType: "infinite", roundResults: [true, false, false, false] }).got.has(IDS[38]), false);
  assert.equal(finish({ score: 1, sameNow: () => ({}) }).got.has(IDS[38]), false, "a friend's words set no score, as for a nought");
});
test("two games in a row that add up to 13, of one kind, with one right in each", () => {
  const before = (c, t = "classic", more = {}) => ({ loadHistory: () => [{ t, c, s: c, n: 13, ...more }, { t: "classic", c: 7, s: 7, n: 13 }, { t: "daily", c: 7, s: 7, n: 13 }] });
  assert.equal(finish({ score: 7, ...before(6) }).got.has(IDS[18]), true);
  assert.equal(finish({ score: 7, ...before(6, "daily"), ...daily }).got.has(IDS[18]), true);
  assert.equal(finish({ score: 7, ...before(5) }).got.has(IDS[18]), false);
  assert.equal(finish({ score: 13, ...before(0) }).got.has(IDS[18]), false);
  assert.equal(finish({ score: 0, ...before(13) }).got.has(IDS[18]), false);
  assert.equal(finish({ score: 6, ...before(9, "infinite") }).got.has(IDS[18]), true, "another kind of game between them is not one of them");
  assert.equal(finish({ score: 6, ...before(9, "classic") }).got.has(IDS[18]), false, "and one of the same kind is");
  assert.equal(finish({ score: 6, ...before(9, "classic", { sw: 1 }) }).got.has(IDS[18]), true, "a friend's words are no game of either kind");
  assert.equal(finish({ score: 7 }).got.has(IDS[18]), false, "a first game has none before it");
});
test("a perfect game off the home album Stats shows, as it stood before this game", () => {
  assert.equal(finish().got.has(IDS[25]), true);
  assert.equal(finish(daily).got.has(IDS[25]), true);
  assert.equal(finish({ roundAlbums: ["Red", ...Array(12).fill("Lover")] }).got.has(IDS[25]), false);
  assert.equal(finish({ score: 12 }).got.has(IDS[25]), false);
  assert.equal(finish({ loadSongTally: () => ({ songs: {}, albums: {}, words: {}, misses: {} }) }).got.has(IDS[25]), false, "no home to be away from yet");
  // This game's own thirteen make Lover the home album. It is the one before that counts.
  const tally = { songs: { [HOME.Red]: 9 }, albums: { Red: 9 }, words: {}, misses: {} };
  const moved = finish({ loadSongTally: () => tally, foldCatalogue() { tally.albums.Lover = 13; return {}; } });
  assert.equal(moved.got.has(IDS[25]), true);
});
test("ten right in Lyricist with nothing out of a chorus", () => {
  const sang = (n, chorusAt = -1) => Array.from({ length: n }, (_, i) => ({ bridge: "", chorus: i === chorusAt }));
  const lyricist = { currentMode: { ...MODES.lyricist } };
  assert.equal(finish({ score: 10, ...lyricist, roundSung: sang(10) }).got.has(IDS[30]), true);
  assert.equal(finish({ score: 9, ...lyricist, roundSung: sang(9) }).got.has(IDS[30]), false);
  assert.equal(finish({ score: 11, ...lyricist, roundSung: sang(11, 4) }).got.has(IDS[30]), false);
  assert.equal(finish({ score: 11, roundSung: sang(11) }).got.has(IDS[30]), false, "not on Normal");
  assert.equal(finish({ score: 11, ...lyricist, gameType: "infinite", roundSung: sang(11) }).got.has(IDS[30]), false);
});
test("ten sung pages in one Daily, read while its seal still holds what the ending earns", () => {
  assert.equal(finish({ ...daily, score: 11, lyricLineAnswers: 10 }).got.has(IDS[31]), true);
  assert.equal(finish({ ...daily, score: 13, lyricLineAnswers: 9 }).got.has(IDS[31]), false);
  assert.equal(finish({ score: 13, lyricLineAnswers: 13 }).got.has(IDS[31]), false);
  const src = liftSource(APP, "endGame");
  assert.ok(src.indexOf("dailySealHolding = false") > 0);
  for (const n of [18, 25, 31, 38]) assert.ok(src.indexOf(`unlock("${IDS[n]}")`) < src.indexOf("dailySealHolding = false"), IDS[n]);
});
test("a Daily left and picked up again keeps what it has sung", () => {
  assert.match(liftSource(APP, "dailyProgressSnapshot"), /roundSung: roundSung\.slice\(\)/);
  const env = { round: 0 };
  lift(APP, "restoreDailyProgress", env).restoreDailyProgress({ roundSung: [{ bridge: "x", chorus: false }] });
  assert.deepEqual(env.roundSung, [{ bridge: "x", chorus: false }]);
  env.restoreDailyProgress({});
  assert.deepEqual(env.roundSung, [], "and one from before it was kept starts with none");
  assert.match(liftSource(APP, "resetRunState"), /\n  roundSung = \[\];/);
});

/* ---------- NEW 14 and 44: Infinite ---------- */
function infinite(over = {}) {
  const src = liftSource(APP, "submitAnswer").split("\n"), got = new Set();
  const lines = src.filter((l) => /const infStreak =|streak-10-on-last-life|answer-30-songs-no-repeats/.test(l)).join("\n");
  const env = { feats, gameType: "infinite", infiniteVariant: "3lives", lives: 1, runCarry: null, correctStreak: 10, round: 20, correct: true, roundSongs: [], unlock: (id) => got.add(id), ...over };
  lift(APP, "ownRunSongs", env);
  new Function("env", `with (env) {${lines}}`)(env);
  return got;
}
test("ten in a row on the last of three lives", () => {
  assert.equal(infinite().has(IDS[14]), true);
  assert.equal(infinite({ correctStreak: 9 }).has(IDS[14]), false);
  assert.equal(infinite({ lives: 2, correctStreak: 30 }).has(IDS[14]), false);
  assert.equal(infinite({ infiniteVariant: "sudden" }).has(IDS[14]), false);
  assert.equal(infinite({ gameType: "custom" }).has(IDS[14]), false);
  assert.equal(infinite({ runCarry: { from: 13 }, round: 20 }).has(IDS[14]), false, "an encore's streak starts with the encore");
  assert.equal(infinite({ runCarry: { from: 13 }, round: 23 }).has(IDS[14]), true);
});
test("thirty right and thirty songs, with misses let off and no song twice", () => {
  const thirty = songs.slice(0, 30).map((s) => s.title), out = null;
  assert.equal(infinite({ roundSongs: [out, ...thirty, out] }).has(IDS[44]), true);
  assert.equal(infinite({ roundSongs: thirty.slice(1) }).has(IDS[44]), false);
  assert.equal(infinite({ roundSongs: [thirty[4], ...thirty] }).has(IDS[44]), false, "thirty different songs, and one of them twice");
  assert.equal(infinite({ roundSongs: thirty, gameType: "classic" }).has(IDS[44]), false);
  assert.equal(infinite({ roundSongs: thirty, runCarry: { from: 13 } }).has(IDS[44]), false, "an encore's own pages only");
});

/* ---------- NEW 16: rubbed out ---------- */
// Every change to the line, a letter at a time, as the box would report it. `-n` takes n letters off, one by one.
const LINE = new Map(["Love Story", "ME!", "Mean", "The Man", "The Manuscript", "22"].map((title) => [normalizeTitle(title), { title }]));
function typing(fits, over = {}) {
  const env = { feats, lineWatched: feats.BLANK_LINE, gameType: "classic", roundLocked: false, titleIndex: LINE, typedTitleKey: normalizeTitle, lyricModeNow: () => false,
    pageTwin: (s) => s, roundTakesSong: (s) => fits.includes(s.title), ...over };
  lift(APP, "watchTitleLine", env);
  let text = "";
  const set = (next) => { text = next; env.watchTitleLine(text); };
  return (...moves) => {
    for (const m of moves) {
      if (typeof m === "string") for (const ch of m) set(text + ch);
      else if (m === 0) set("");
      else for (let i = 0; i < -m; i++) set(text.slice(0, -1));
    }
    return !!env.lineWatched.out;
  };
}
test("a right title has to be written and then rubbed out", () => {
  assert.equal(typing(["Love Story"])("Love Story"), false, "still there");
  assert.equal(typing(["Love Story"])("Love Story", -1), true);
  assert.equal(typing(["Love Story"])("Love Story", 0, "Mean"), true, "all at once");
  assert.equal(typing([])("Love Story", 0, "Mean"), false, "a title the page would not take");
  assert.equal(typing(["Love Story"])("Love Stor", 0, "Mean"), false, "half a title");
  assert.equal(typing(["Love Story"])("Love Story "), false, "a space after it changes nothing");
});
test("a title passed on the way to a longer one, or back from it, was never the answer", () => {
  assert.equal(typing(["The Man"])("The Manuscript"), false);
  assert.equal(typing(["ME!"])("Mean", -4, "Love Story"), false);
  assert.equal(typing(["Love Story"])("Love Storyx", -1), false, "one letter too many is put right");
  assert.equal(typing(["Love Story"])("Love Storyx", -2), true, "and then the title is rubbed out");
  assert.equal(typing(["Love Story"])("Love Storyxy", -3), false);
});
test("it isn't watched where it couldn't count", () => {
  assert.equal(typing(["Love Story"], { gameType: "challenge" })("Love Story", 0), false);
  assert.equal(typing(["Love Story"], { lyricModeNow: () => true })("Love Story", 0), false, "a page that takes a line takes no title");
  assert.equal(typing(["Love Story"], { roundLocked: true })("Love Story", 0), false);
});
test("it is said only when a different answer has lost the page", () => {
  const line = liftSource(APP, "submitAnswer").split("\n").find((l) => l.includes(`unlock("${IDS[16]}")`));
  const lost = (over) => { let got = false; new Function("env", `with (env) {${line}}`)({ correct: false, song: { title: "Mean" }, isTimeout: false, lineWatched: { out: "love story" }, unlock: () => { got = true; }, ...over }); return got; };
  assert.equal(lost(), true);
  assert.equal(lost({ correct: true }), false, "won after all");
  assert.equal(lost({ isTimeout: true }), false, "the clock ran out");
  assert.equal(lost({ song: null, isTimeout: true }), false);
  assert.equal(lost({ lineWatched: feats.BLANK_LINE }), false);
  const src = liftSource(APP, "submitAnswer");
  assert.ok(src.indexOf(line) > src.indexOf("roundResults[round - 1] = correct;"), "after the page is settled");
  assert.match(liftSource(APP, "advanceRound"), /lineWatched = feats\.BLANK_LINE;/, "and a new page starts clean");
  assert.match(liftSource(APP, "softRejectFlash"), /lineWatched = \{ \.\.\.lineWatched, held: "", len: 0 \}/, "a line the game wiped was not rubbed out");
});

/* ---------- NEW 2, 4, 28: the guest shelf ---------- */
const [ONE, TWO] = GUESTS.map((g) => g.id);
async function guestGame({ id = ONE, score = 3, hintsUsed = 0, loaded = true, devNoLog = false } = {}) {
  const got = new Set(), env = { feats, gameType: "guest", guestRunId: id, focusDifficulty: "medium", score, hintsUsed, devNoLog, GUESTS, GUEST_TARGET, TOTAL_ROUNDS, MODES, escapeHtml: String,
    roundResults: Array.from({ length: 13 }, (_, i) => i < score), roundSongs: [], roundWords: [], roundAlbums: [], document: { querySelector: () => ({}) },
    guestSongList: loaded ? GUEST_SONGS : null, loadGuestSongList: async () => (env.guestSongList = GUEST_SONGS),
    guestRecord: S.guestRecord, recordGuestRun: S.recordGuestRun, recordGuestSongs: S.recordGuestSongs, guestSongsFound: S.guestSongsFound, unlock: (x) => { if (!devNoLog) got.add(x); } };
  lift(APP, ["endGuest", "foldGuestSongs", "checkGuestBooks", "guestBook"], env);
  env.endGuest();
  await null; await null; await null;
  return got;
}
test("seven on a guest, this game or one saved before the charm came", async () => {
  assert.equal((await guestGame({ score: 6 })).has(IDS[4]), false);
  assert.equal((await guestGame({ score: 7, hintsUsed: 3 })).has(IDS[4]), true);
  assert.equal((await guestGame({ id: TWO, score: 0 })).has(IDS[4]), true, "the next guest game, whoever it is");
});
test("every guest, with the last one let in by this game or long ago", async () => {
  for (const g of GUESTS.slice(1)) S.recordGuestRun(g.id, 13, "easy", true);
  assert.equal((await guestGame({ score: 12 })).has(IDS[2]), false);
  assert.equal((await guestGame({ score: 13, hintsUsed: 1 })).has(IDS[2]), false, "a hinted 13 lets nobody in");
  assert.equal((await guestGame({ score: 13 })).has(IDS[2]), true);
  assert.equal((await guestGame({ id: TWO, score: 0 })).has(IDS[2]), true);
});
test("every song by one guest, whichever guest was just played, and whenever the list lands", async () => {
  const titles = GUEST_SONGS[TWO].flatMap(([, , list]) => list), named = (list) => S.recordGuestSongs(TWO, list.map((title) => ({ correct: true, title, word: "love" })));
  named(titles.slice(1));
  assert.equal((await guestGame()).has(IDS[28]), false, "one short");
  named(titles.slice(0, 1));
  assert.equal((await guestGame()).has(IDS[28]), true);
  assert.equal((await guestGame({ loaded: false })).has(IDS[28]), true);
  assert.equal((await guestGame({ devNoLog: true })).has(IDS[28]), false);
  assert.equal(feats.everySongNamed([], {}), false, "a list that never came is no list finished");
});

/* ---------- NEW 40 and 48: the calendar ---------- */
test("a Friday the 13th, and a Daily by the day it is for", () => {
  assert.equal(feats.isFriday13("2027-08-13"), true);
  for (const day of ["2027-09-13", "2027-08-20", "2027-08-14"]) assert.equal(feats.isFriday13(day), false, day);
  const played = (type, today, dailyRunDate = null) => {
    const got = new Set(), env = { feats, devNoLog: false, dailyRunDate, todayKey: () => today, TS_MILESTONES, activeClock: () => ({ hour: 12 }), loadDatesPlayed: () => ({}), hasPlayedEveryWeekday: () => false,
      hasPlayedEveryMonth: () => false, hasExploredEverything: () => false, gameType: type, bonusGame: null, sentGame: null, unlock: (id) => got.add(id) };
    lift(APP, ["markRunBreadth", "checkSentCharm"], env).markRunBreadth(null, type);
    return got.has(IDS[40]);
  };
  for (const type of ["classic", "infinite", "challenge", "album", "guest", "custom"]) assert.equal(played(type, "2027-08-13"), true, type);
  assert.equal(played("classic", "2027-08-14", "2027-08-13"), false);
  assert.equal(played("daily", "2027-08-14", "2027-08-13"), true, "finished just after midnight");
  assert.equal(played("daily", "2027-08-13", "2027-08-12"), false, "and yesterday's, finished today");
});
test("an album beaten on a day it came out, and with no hints", () => {
  const got = (album, day, over = {}) => {
    const won = new Set(), env = { ALBUM_FOCUS_TARGET, TOTAL_ROUNDS, STUDIO_ALBUMS, MODES, TS_MILESTONES, anniversaryNote, focusAlbum: album, focusDifficulty: "medium", currentMode: { ...MODES.medium }, score: 9, hintsUsed: 0,
      devNoLog: true, roundResults: [], loadAlbumFocus: () => ({}), albumFocusRecord: () => ({ beaten: true, diffs: {} }), escapeHtml: String, document: { querySelector: () => ({}) }, settings: {}, MAST_INKS: Object.fromEntries(STUDIO_ALBUMS.map((a) => [a, { slug: a, name: a }])),
      todayKey: () => day, unlock: (id) => won.add(id), ...over };
    lift(APP, ["endAlbumFocus", "anniversaryAlbumFor"], env).endAlbumFocus();
    return won.has(IDS[48]);
  };
  assert.equal(got("Lover", "2027-08-23"), true);
  assert.equal(got("Red", "2027-11-12"), true, "the day it came out again");
  assert.equal(got("Lover", "2027-08-24"), false);
  assert.equal(got("Red", "2027-08-23"), false, "another album's day");
  assert.equal(got("Lover", "2027-08-23", { score: 8 }), false, "beaten before is not beaten today");
  assert.equal(got("Lover", "2027-08-23", { hintsUsed: 1 }), false);
  assert.equal(got("Speak Now", "2027-07-09"), false, "a song's own day is no release day");
  for (const album of STUDIO_ALBUMS) assert.ok(TS_MILESTONES.some((m) => m.album === album && got(album, "2027-" + m.md)), album);
});
