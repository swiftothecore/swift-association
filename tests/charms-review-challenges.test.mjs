// Seven charms off the charms review, each about one challenge: when it is earned, and the near misses that must not earn it.
// The game's own functions are run: a page is handed in through submitAnswer, and a run is ended through endChallenge.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import * as util from '../js/util.js';
import * as match from '../js/match.js';
import * as config from '../js/config.js';
import * as feats from '../js/charmfeats.js';
import { lift } from './helpers/lift.mjs';

const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k),
  key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const S = await import('../js/storage.js');
beforeEach(() => store.clear());

const APP = '../../js/app.js';
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const { CHALLENGE_BY_ID, CHALLENGES, TOTAL_ROUNDS, ACH_BY_ID, ACH_GROUP_OF, STUDIO_ALBUMS, NON_ALBUM_TRACKS } = config;
const face = (id, dark) => (dark ? { ...CHALLENGE_BY_ID[id], ...CHALLENGE_BY_ID[id].hard, dark: true } : CHALLENGE_BY_ID[id]);
const no = () => false;

const BOTH = 'sing-both-words-in-one-line', CHAIN = 'close-the-chain', CLOCK = 'win-its-a-clock-with-clock-full',
  BROKE = 'win-confidence-wager-after-losing-every-bead', HUNT = 'win-one-of-a-kind-first-page-first-guess',
  THREE = 'fill-name-three-page-from-one-album', SIDES = 'beat-challenge-then-its-dark-side-next';

test('all seven are filed with the challenges, or the sandbox would keep them back mid-run', () => {
  for (const id of [BOTH, CHAIN, CLOCK, BROKE, HUNT, THREE, SIDES]) {
    assert.ok(ACH_BY_ID[id], id);
    assert.equal(ACH_GROUP_OF[id], 'challenges', id);
    assert.equal(app.split(`unlock("${id}")`).length, 2, `${id} is given in one place`);
  }
});

/* ---------- A page handed in ---------- */

// One page of a challenge, answered through submitAnswer, and the charms it gave.
function answer(id, { dark = false, song = null, isTimeout = false, ...state } = {}) {
  const given = [], input = { value: '', style: {}, classList: { add() {}, remove() {}, contains: no } };
  const c = face(id, dark);
  const env = { ...util, ...config, feats, wordRegex: (w, strict) => match.wordRegex(w, strict), settingsPauseActive: false, roundLocked: false, roundClockPending: false,
    enterHeldFor: '', gameType: 'challenge', currentChallenge: c, challengeDark: dark, challengeRunActive: true, devNoLog: false, round: 1, score: 0, lives: 1,
    roundResults: [], roundSongs: [], roundAlbums: [], roundWords: [], roundPrompts: [], roundTimes: [], roundRejects: [], roundTyped: [], roundFirstPick: [],
    roundFirstKeyLeft: [], roundMultiNamed: [], roundBeadTints: [], roundArtists: [], roundAnswerAlbums: [], roundVerseTier: [], roundNamed: [], bothWords: [],
    verseKeepsake: [], lyricAnswerSongs: [], sungPages: [], runCarry: null, hintTier: 0, suggestionIndex: -1, correctStreak: 0, rareStreak: 0,
    currentWord: 'river', currentSongs: [], currentLyricSongs: [], roundBonusSongs: [], currentMode: { id: 'medium' }, timerStart: 0, roundStart: 0, roundClockTotal: 20,
    clockRemaining: () => 9, answerAtTheBell: () => null, pageTwin: (s) => s, $: () => input, settings: {}, effectiveStrict: no, noteSessionSong() {},
    multiMissCost: () => 5, bothRuleActive: () => c.rule === 'bothwords', multiRuleActive: () => c.rule === 'multi',
    unlock: (x) => given.push(x), ...state };
  for (const f of ['impostorRuleActive', 'tapKnowledgeActive', 'tapGridActive', 'commonRuleActive', 'newSongRuleActive', 'comboRuleActive', 'inkRuleActive', 'verseRuleActive',
    'seaRuleActive', 'surviveRuleActive', 'spiteRuleActive', 'whoseLineRuleActive', 'isOffLimitsPick', 'effectiveDropdown', 'lyricModeNow', 'titleOnlyNow', 'customInfinite', 'crossGameStreakCounts'])
    env[f] ??= no;
  lift(APP, ['submitAnswer', 'roundTakesSong', 'roundSongByTitle', 'sameSong', 'isAlbumAnswer', 'noteWrongSubmission', 'lyricRequiredWords'], env);
  env.isAlbumAnswer = (s) => STUDIO_ALBUMS.includes(s.album) && !NON_ALBUM_TRACKS.has(s.title);
  env.submitAnswer(song, isTimeout);
  return { given, env };
}

/* ---------- All Of You, All Of Me ---------- */

// Three songs nobody wrote, behind the real matcher.
const section = (a, b) => {
  const start = app.indexOf(a), end = app.indexOf(b, start);
  assert.ok(start >= 0 && end > start, `Missing app section: ${a}`);
  return app.slice(start, end);
};
const desk = (() => {
  const c = vm.createContext({ ...util, ...match, ...config, console, wordRegexCore: match.wordRegex, effectiveStrict: no,
    bothRuleActive: () => true, bothWords: [], currentWord: '', indexPlayableWords() {}, allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(),
    playableWords: [], challengeWordPools: null, albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5, lyricVocab: new Set(),
    lyricApostrophes: new Map(), currentSongs: [], roundBonusSongs: [], gameType: 'challenge', currentChallenge: face('both-of-us') });
  vm.runInContext([section('const MIN_LYRIC_WORDS =', 'let currentMode ='), section('function wordRegex(', '// Marginalia warning:'),
    section('function snapshotCorpus()', '// Put Taylor'), section('function baseTitleOf(', '// The song a variant is'),
    section('function installCorpus(', '// These builders run synchronously'), section('function normLineSet(', 'const VERSE_METER =')].join('\n'), c);
  c.installCorpus([{ album: 'Red', songs: [
    { title: 'Ferry', lyrics: 'The river took a lantern down to the harbor wall\nNobody waved from the river that night\nAnd I kept the lantern under my coat' },
    { title: 'Upstairs', lyrics: 'A river ran behind the painted house\nSomebody left a lantern on the stairs' },
    { title: 'Trio', lyrics: 'The river and the lantern and the crooked window glowed\nA window over the river stayed shut' },
  ] }], ['river', 'lantern', 'window']);
  return c;
})();
function sing(line, words = ['river', 'lantern'], extra = {}) {
  desk.bothWords = words; [desk.currentWord] = words;
  desk.currentSongs = desk.allSongs.filter((s) => words.every((w) => match.wordRegex(w, false).test(s.lyrics)));
  desk.resetWordCaches();
  const { given, env } = answer('both-of-us', { dark: words.length > 2, bothWords: words, currentWord: words[0], currentSongs: desk.currentSongs, currentLyricSongs: desk.allSongs,
    resolveTypedTitle: () => null, guestsNamed: () => [], justTheWord: no, matchLyricLine: () => desk.matchLyricLine(line), markSungLine: (m) => desk.markSungLine(m),
    phraseSingsPromptWord: (...a) => desk.phraseSingsPromptWord(...a), ...extra });
  return { earned: given.includes(BOTH), right: env.roundResults[0] };
}

test('All Of You, All Of Me is one line with every word on the page in it, and typed with every word', () => {
  assert.deepEqual(sing('the river took a lantern down to the harbor wall'), { earned: true, right: true });
  assert.deepEqual(sing('river took a lantern down'), { earned: true, right: true }, 'a piece of the line with both in it');
  assert.deepEqual(sing('the river took a lantren down to the harbor wall'), { earned: true, right: true }, 'one slip in a word is still the word');
  // Right answers, all of them, and no charm.
  assert.deepEqual(sing('nobody waved from the river that night'), { earned: false, right: true }, 'a line with one of the words');
  assert.deepEqual(sing('a lantern down to the harbor wall'), { earned: false, right: true }, 'half of the line is not both words');
  assert.deepEqual(sing('a river ran behind the painted house somebody left a lantern on the stairs'), { earned: false, right: true }, 'two lines, a word in each');
});

test('the dark side asks for all three words, and a page dealt with one word asks for nothing', () => {
  const three = ['river', 'lantern', 'window'];
  assert.deepEqual(sing('the river and the lantern and the crooked window glowed', three), { earned: true, right: true });
  assert.deepEqual(sing('the river and the lantern and the crooked', three), { earned: false, right: true });
  assert.deepEqual(sing('a window over the river stayed shut', three), { earned: false, right: true });
  assert.deepEqual(sing('nobody waved from the river that night', ['river']), { earned: false, right: true });
});

test('naming the title is no sung line, and nor is a line on another card', () => {
  const ferry = desk.allSongs[0], page = { bothWords: ['river', 'lantern'], currentSongs: [ferry] };
  assert.ok(!answer('both-of-us', { ...page, song: ferry }).given.includes(BOTH));
  desk.bothWords = ['river', 'lantern'];
  const line = desk.markSungLine(desk.matchLyricLine('the river took a lantern down to the harbor wall'));
  assert.ok(!answer('double-trouble', { bothWords: [], currentSongs: [ferry], resolveTypedTitle: () => null, guestsNamed: () => [], justTheWord: no, matchLyricLine: () => line, markSungLine: (m) => m }).given.includes(BOTH));
});

/* ---------- Three Summers ---------- */

const song = (title, album) => { const s = { title, album, lyrics: 'river' }; s._family = s; return s; };
function nameAll(id, songs, { dark = false, ...state } = {}) {
  const given = [];
  let last = {}, named = [];
  for (const s of songs) {
    last = answer(id, { dark, song: s, currentSongs: songs, roundNamed: named, ...state });
    named = last.env.roundNamed;
    given.push(...last.given);
  }
  return { earned: given.includes(THREE), right: last.env.roundResults[0] };
}

test('Three Summers is a whole page off one studio album, on either side', () => {
  const [a, b, c, d] = ['one', 'two', 'three', 'four'].map((t) => song(t, 'Lover'));
  assert.deepEqual(nameAll('name-three', [a, b, c]), { earned: true, right: true });
  assert.deepEqual(nameAll('name-three', [a, b]), { earned: false, right: undefined }, 'the page is not cleared yet');
  assert.deepEqual(nameAll('name-three', [a, b, song('five', 'Red')]), { earned: false, right: true });
  assert.deepEqual(nameAll('name-three', [song('five', 'Red'), b, c]), { earned: false, right: true }, 'the odd one first');
  assert.deepEqual(nameAll('name-three', [a, b, c, d], { dark: true }), { earned: true, right: true });
  assert.deepEqual(nameAll('name-three', [a, b, c], { dark: true }), { earned: false, right: undefined }, 'the dark side wants four');
  assert.deepEqual(nameAll('double-trouble', [a, b]), { earned: false, right: true }, 'the same rule, and another card');
});

test('songs that are on no studio album are no album', () => {
  const xmas = ['one', 'two', 'three'].map((t) => song(t, 'The Taylor Swift Holiday Collection'));
  assert.deepEqual(nameAll('name-three', xmas), { earned: false, right: true });
  const [stray] = NON_ALBUM_TRACKS;
  assert.deepEqual(nameAll('name-three', [song('one', 'Taylor Swift'), song('two', 'Taylor Swift'), song(stray, 'Taylor Swift')]), { earned: false, right: true }, 'filed beside the album');
});

/* ---------- A run ended ---------- */

// A finished run of a card put through endChallenge, and the charms it gave.
function end(id, state = {}, { dark = false } = {}) {
  const given = [], c = face(id, dark);
  const el = { innerHTML: '', textContent: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, querySelector: () => null, before() {}, append() {}, after() {} };
  const env = { ...util, ...config, ...S, feats, currentChallenge: c, challengeDark: dark, gameType: 'challenge', devNoLog: false, darkIsNext: false,
    document: { querySelector: () => el, querySelectorAll: () => [] }, $: () => el, censor: String, sealMarkup: String, playedSideSeals: () => ({}),
    score: 0, round: TOTAL_ROUNDS, lives: 1, roundResults: Array(TOTAL_ROUNDS).fill(true), roundSongs: [], roundAlbums: [], roundWords: [], roundPrompts: [], roundTimes: [],
    roundHinted: [], roundVerseTier: [], roundInk: [], roundMultiNamed: [], verseKeepsake: [], riskSaved: [], gameTimeSum: 0, gameTimedRounds: 0, hintsUsed: 0, verseBonus: 0,
    gameVersePerfect: 0, gameInk: 0, impostorFlagged: 0, impostorFailed: false, impostorMissed: 0, insuranceDead: false, insuranceTokens: 0, insuranceSpent: 0,
    comboClock: 12, comboCap: () => c.comboCap, wagerAlwaysMax: false, wagerWentBroke: false, riskSettled: true, beadRideBanked: 0, spiteSeconds: 0,
    challengeTargetSong: null, newSongFoundPage: 0, newSongLives: 3, newSongLivesMax: 3, challengeForcedRound: 9, challengeForcedWordVal: 'x', challengeCard: null,
    hasDarkSide: (k) => !!CHALLENGE_BY_ID[k].hard, darkSideUnlocked: no, endRow: () => '', judgedBestUnit: () => null, dareMost: () => 0, challengeOldBest: no, challengeSide: () => ({}),
    recordChallengeClosest() {}, challengeReturnReady: no, recordCompletedChallengeRun() {}, markChallengeDefeated: () => ({ firstTime: false, rec: S.challengeRecord(id) }),
    foldCatalogue: () => ({ songs: {}, words: {} }), recordGameMetrics: () => ({}), activeClock: () => ({ hour: 12 }), releasedSongs: () => [], surviveTarget: () => 31, inkTarget: () => 0,
    beadScoredRule: () => c.rule === 'wager', riskRuleActive: () => c.rule === 'wager', riskTarget: () => c.target, verseRuleActive: no, inkRuleActive: no, pressRuleActive: no, doubleRuleActive: no,
    deepCutLeader: () => ({ count: 0 }), riskResultLine: () => '', effectiveStrict: no, effectiveNoTitle: no, validSongs: () => [], accelSeconds: () => 10,
    unlock: (x) => given.push(x), ...state };
  lift(APP, ['endChallenge', 'challengeWinCheck', 'challengeStopped', 'challengeTally', 'challengeJudgedFigure', 'huntGoalLine', 'multiNamedRows', 'firstAlphaLetter', 'lastChainLetter', 'sameSong'], env);
  env.endChallenge();
  return given;
}
const earns = (charm, ...run) => end(...run).includes(charm);

test("'Round And 'Round wants a won chain back on its first letter", () => {
  const strung = (list) => ({ roundSongs: list, score: list.filter(Boolean).length, roundResults: Array.from({ length: TOTAL_ROUNDS }, (_, i) => !!list[i]) });
  const six = ['Safe And Sound', null, 'Dress', 'Sad Beautiful Tragic', 'Cruel Summer', null, 'Run', null, 'New Romantics', null, null, null, null];
  for (const dark of [false, true]) {
    const eight = dark ? [...six.slice(0, 9), 'Style', 'Enchanted', 'Dress', null] : six;   // two more links for the dark side
    assert.ok(earns(CHAIN, 'wrapped-chain', strung(eight), { dark }), `closed, pages missed on the way (${dark})`);
    assert.ok(!earns(CHAIN, 'wrapped-chain', strung([...eight.slice(0, 12), 'Safe And Sound']), { dark }), 'one link too many');
  }
  const short = ['Safe And Sound', 'Dress', ...Array(11).fill(null)];
  assert.ok(!earns(CHAIN, 'wrapped-chain', strung(short)), 'closed, and not long enough to win');
  assert.ok(!earns(CHAIN, 'wrapped-chain', strung(['22', 'Clean', 'New Romantics', 'Style', 'exile', '22', ...Array(7).fill(null)])), 'a title of figures opens on no letter');
  assert.ok(!earns(CHAIN, 'double-trouble', { ...strung(six), score: 13 }), 'another card');
});

test('Just Like Clockwork wants page 13 right and the clock at its limit, whichever limit that is', () => {
  const full = (dark) => face('its-a-clock', dark).comboCap, miss = (at) => Array.from({ length: 13 }, (_, i) => i !== at);
  for (const dark of [false, true]) {
    const run = (state) => earns(CLOCK, 'its-a-clock', { score: 12, comboClock: full(dark), ...state }, { dark });
    assert.ok(run({ roundResults: miss(4) }), 'a page missed on the way');
    assert.ok(!run({ comboClock: full(dark) - 0.1 }));
    assert.ok(!run({ roundResults: miss(12) }), 'page 13 missed');
    assert.ok(!run({ score: 8 }), 'not won');
    assert.ok(!run({ comboClock: 0, roundResults: Array(10).fill(true), score: 10 }), 'won, and run dry on page 10');
  }
  assert.ok(!earns(CLOCK, 'its-a-clock', { score: 12, comboClock: full(true) }), "the dark side's limit is not the other side's");
});

test('Making A Comeback is a bet that took every bead, and then the win', () => {
  for (const dark of [false, true]) {
    const target = face('confidence-wager', dark).target;
    assert.ok(earns(BROKE, 'confidence-wager', { score: target, wagerWentBroke: true }, { dark }));
    assert.ok(!earns(BROKE, 'confidence-wager', { score: target - 1, wagerWentBroke: true }, { dark }), 'not won');
    assert.ok(!earns(BROKE, 'confidence-wager', { score: target }, { dark }), 'never broke');
  }
  const bet = (beads, stake, right) => {
    const env = { currentChallenge: face('confidence-wager'), score: beads + (right ? 1 : 0), roundStake: stake, round: 2, betsMade: 0, betsWon: 0, riskTrinket: [],
      wagerWentBroke: false, riskRuleActive: () => true, riskMaxStake: () => 3 };
    lift(APP, 'applyRiskScoring', env).applyRiskScoring(right);
    return env.wagerWentBroke;
  };
  assert.equal(bet(3, 3, false), true);
  assert.equal(bet(1, 1, false), true);
  assert.equal(bet(4, 3, false), false, 'one bead left');
  assert.equal(bet(3, 3, true), false);
  assert.equal(bet(0, 0, false), false, 'nothing was bet');
  assert.match(app, /\n {2}wagerAlwaysMax = true;\n {2}wagerWentBroke = false;\n/, 'a new run starts with it down');
});

test('I Knew It, I Knew You wants the first page it fits and no guess lost', () => {
  const target = { title: 'Dear John', artist: 'Taylor Swift', album: 'Speak Now' };
  const run = (state, dark = false) => earns(HUNT, 'one-of-a-kind', { challengeTargetSong: target, newSongFoundPage: 4, newSongLives: dark ? 1 : 3, newSongLivesMax: dark ? 1 : 3,
    roundPrompts: ['cat', 'dog', 'hat', 'girl'], roundSongs: [null, null, null, 'Dear John'], roundResults: [false, true, false, true],
    validSongs: (w) => (/girl|sky/.test(w) ? [target] : [{ title: 'Mine', artist: 'Taylor Swift' }]), ...state }, { dark });
  for (const dark of [false, true]) {
    assert.ok(run({}, dark));
    assert.ok(!run({ roundPrompts: ['cat', 'sky', 'hat', 'girl'] }, dark), 'it fit page two as well, and went by');
    assert.ok(!run({ roundSongs: [], newSongFoundPage: 0, newSongLives: 0 }, dark), 'lost');
  }
  assert.ok(!run({ newSongLives: 2 }), 'a guess was lost on the way');
  assert.ok(run({ roundPrompts: ['girl'], roundSongs: ['Dear John'], roundResults: [true], newSongFoundPage: 1 }), 'page one can be the page');
  assert.ok(run({ validSongs: (w) => (w === 'girl' ? [target, { title: 'x' }] : [{ title: 'Dear John', artist: 'Somebody Else' }]) }), 'another song of the same name is not it');
});

/* ---------- I Search For Your Dark Side ---------- */

// The notebook between two games: what a start does to the win before it. A new one is a page loaded again.
function notebook() {
  const env = { ...S, darkIsNext: false, devNoLog: false, randomToken: (cat, key) => (key == null ? cat : `${cat}:${key}`) };
  lift(APP, ['notePlayed', 'noteGameStarted'], env);
  return env;
}
const wins = (id, dark, book) => earns(SIDES, id, { score: 99, roundSongs: [], darkIsNext: book.darkIsNext, devNoLog: book.devNoLog }, { dark });
const ID = 'its-a-clock';

test('a challenge beaten, and then its dark side in the very next game', () => {
  let book = notebook();
  book.notePlayed('challenge', ID);
  assert.ok(!wins(ID, false, book));
  book = notebook();   // the page is loaded again on the results
  book.notePlayed('dark', ID);
  assert.ok(wins(ID, true, book));
  // And all over again, on a card both of whose sides were beaten long ago.
  book.notePlayed('challenge', ID); wins(ID, false, book); book.notePlayed('dark', ID);
  assert.ok(wins(ID, true, book));
});

test('anything started in between breaks it, and so does a side that was lost', () => {
  const between = (...steps) => {
    const book = notebook();
    for (const step of steps) step(book);
    book.notePlayed('dark', ID);
    return wins(ID, true, book);
  };
  const beat = (b) => { b.notePlayed('challenge', ID); wins(ID, false, b); }, plays = (...what) => (b) => b.notePlayed(...what);
  assert.ok(between(beat));
  assert.ok(!between(), 'the dark side by itself');
  for (const other of [['difficulty', 'easy'], ['infinite', '3lives'], ['daily'], ['album', 'Red'], ['guest', 'x'], ['custom', 'x'], ['bonus', 'x', false], ['ruthless', 'verse'], ['challenge', ID]])
    assert.ok(!between(beat, plays(...other)), other.join(' '));
  assert.ok(!between(beat, plays('dark', ID)), 'its dark side begun once already, and left or lost');
  assert.ok(!between(beat, (b) => b.noteGameStarted('lineup')), 'the lineup');
  assert.ok(!between(plays('challenge', ID), () => end(ID, { score: 1 })), 'the first side was lost');
  assert.ok(!between(plays('challenge', 'both-of-us'), () => end('both-of-us', { score: 13 })), "another card's win");
  assert.match(app, /noteGameStarted\("lineup"\);/);
  const beaten = notebook();
  beat(beaten); beaten.notePlayed('dark', ID);
  assert.ok(!earns(SIDES, ID, { score: 1, darkIsNext: beaten.darkIsNext }, { dark: true }), 'the dark side was lost');
});

test('a no-log run neither earns it nor uses the win up, and a card with no dark side leaves nothing behind', () => {
  const book = notebook();
  book.notePlayed('challenge', ID); wins(ID, false, book);
  book.devNoLog = true; book.notePlayed('difficulty', 'easy'); book.devNoLog = false;
  book.notePlayed('dark', ID);
  assert.ok(wins(ID, true, book));
  end(ID, { score: 99, devNoLog: true });
  assert.equal(S.takeBaseWin(), '', 'a no-log win is no win');
  end(CHALLENGES.find((c) => !c.hard && c.target).id, { score: 99 });
  assert.equal(S.takeBaseWin(), '');
});

test('no charm of the seven is given by a no-log run', () => {
  for (const [id, state, dark] of [['its-a-clock', { score: 13, comboClock: 30 }], ['confidence-wager', { score: 40, wagerWentBroke: true }], ['its-a-clock', { score: 13, darkIsNext: true }, true]])
    assert.deepEqual(end(id, { ...state, devNoLog: true }, { dark }), [], id);
});
