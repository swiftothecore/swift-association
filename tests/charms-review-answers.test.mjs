// The charms read as an answer comes in, off the review of 2026-12-31: each one fires for what it says, and a near
// miss does not. The pages are played through the real submitAnswer, over the real catalogue and the real matcher.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as util from '../js/util.js';
import * as match from '../js/match.js';
import * as config from '../js/config.js';
import { lift, liftSource } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../js/app.js');
const section = (a, b) => {
  const start = app.indexOf(a), end = app.indexOf(b, start);
  assert.ok(start >= 0 && end > start, `Missing app section: ${a}`);
  return app.slice(start, end);
};
const no = () => false, noop = () => {};
const box = { value: '', disabled: false, blur: noop, focus: noop, classList: { add: noop, remove: noop, contains: no, toggle: noop } };

/* ---------- One notebook, with the matcher and the list as the game has them ---------- */
const world = (() => {
  const c = vm.createContext({ ...util, ...match, ...config, console, $: () => box, wordRegexCore: match.wordRegex, effectiveStrict: no,
    bothRuleActive: no, multiRuleActive: no, impostorRuleActive: no, newSongRuleActive: no, commonRuleActive: no, tapGridActive: no, isWildcardRound: no,
    comboRuleActive: no, inkRuleActive: no, promptWordLegible: () => true, triedTag: () => '', renderDropdown: noop, softRejectFlash: noop, activeCorpus: 'taylor',
    allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(), playableWords: [], challengeWordPools: null, bothWords: [], roundBonusSongs: [],
    albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5, lyricVocab: new Set(), lyricApostrophes: new Map(), promptRxCache: new Map(),
    gameType: 'classic', currentChallenge: null, focusAlbum: null, currentWord: '', currentSongs: [], chainLetter: '', warpWords: null, hintTier: 0,
    currentMode: config.MODES.medium, bonusGame: null, roundLyricOnly: false, huntPassed: false, perkNoTitleOff: false, giveawaysHidden: true,
    ddSteered: false, guestsNamed: () => [], ddDeclined: false, enterHeldFor: '', activeIndex: 0, dropdownItems: [], dropdownTotal: 0 });
  vm.runInContext(section('const MIN_LYRIC_WORDS =', 'let currentMode =') + section('function wordRegex(', '// Marginalia warning:') +
    section('function snapshotCorpus()', '// Put Taylor') + section('function baseTitleOf(', '// How many times a song sings') +
    section('function installCorpus(', '// These builders run synchronously') + section('function indexPlayableWords(', '/* ---------- Difficulty') +
    section('const sameSong =', '// Whether a named song sings') + section('const TYPO_MIN_TITLE', '// On one of a Double Trouble') +
    section('function normLineSet(', 'const VERSE_METER =') + section('const MOST_OF_A_TITLE', 'function submitAnswer(') +
    section('const COUNT_WORDS =', '\n\n') + section('const LYRIC_BANNERS =', 'const FIRST_THOUGHT_SECONDS') + section('const VERSE_STICKERS =', '/* The one-time') +
    ['releasedSongs', 'effectiveNoTitle', 'roundAcceptsSong', 'titleHoldsWord', 'isOffLimitsPick', 'isGiveawayPick', 'begunPastWord', 'barredTag', 'lyricModeNow',
      'titleOnlyNow', 'switchRuleActive', 'asksForTitleWord', 'shortTitleRuleActive', 'effectiveDropdown', 'firstCard', 'updateDropdown', 'justTheWord', 'stickerHTML',
      'inFullCaps', 'namesCapsTitle', 'songsTitledExactly'].map((n) => `\n${liftSource(APP, n)}`).join(''), c);
  c.promptWordLegible = () => true;
  c.installCorpus(JSON.parse(read('../data/songs.json')), JSON.parse(read('../data/words.json')), { aliases: true });
  return c;
})();
const set = (state) => { for (const [name, value] of Object.entries(state)) { world.handed = value; vm.runInContext(`${name} = handed`, world); } };
const song = (title) => world.allSongs.find((s) => s.title === title);

/* ---------- One run, played a page at a time ---------- */
const HELD = ['matchLyricLine', 'markSungLine', 'rankMatches', 'firstCard', 'typedTitleSong', 'typedTitleKey', 'typoTitleSong', 'isSlipList', 'barredTag', 'enterTieOf',
  'pageTwin', 'resolveTypedTitle', 'roundTakesSong', 'justTheWord', 'effectiveDropdown', 'lyricModeNow', 'titleOnlyNow', 'isOffLimitsPick', 'answerAtTheBell', 'sungWholeSong',
  'shownSpan', 'songsTitledExactly', 'titleWords', 'lastTitleWords', 'baseVersionOf', 'normalizeSungPhrase', 'acronymSongs', 'nearlyATitle', 'namesCapsTitle', 'inFullCaps'];
const rules = [...new Set(app.match(/\b\w+(?:Active|sOwnSongs)(?=\(\))/g))];
function game(mode, extra = {}) {
  const won = [], env = { ...util, ...match, ...config, ...Object.fromEntries(rules.map((n) => [n, no])), ...Object.fromEntries(HELD.map((n) => [n, world[n]])),
    $: () => box, performance, unlock: (id) => won.push(id), earnPolaroid: noop, noteSungPage: noop, checkCatalogueCharms: noop, checkAnswerStickers: noop, checkCatalogueEggs: noop,
    clocklessPass: no, namesNoSong: no, multiMissCost: () => 0, guestsNamed: () => [], huntPassed: false, crossGameStreakCounts: no, customInfinite: no, switchSettleLeft: () => 0, effectivePool: () => 'medium',
    rarityTier: () => ({ name: 'common' }), songCount: () => 9, stampSongs: () => [], ALBUM_ERA: {}, shuffledEra: null, dailyRunDate: null, checkCuriousLine: noop, checkPianoEgg: noop,
    settingsPauseActive: false, roundLocked: false, roundClockPending: false, currentChallenge: null, runCarry: null, devNoLog: true, activeClock: () => ({ dow: 3, hour: 12 }),
    activeIndex: -1, dropdownItems: [], ddSteered: false, ddDeclined: false, enterHeldFor: '', suggestionIndex: -1, atTheBell: false, clockSent: false, hintTier: 0, roundIsImpostor: false,
    currentLyricSongs: [], roundNamed: [], tapTiles: [], perkBank: false, lives: 3, todayKey: () => '2026-06-15', answerPasted: false, settings: {},
    gameType: 'classic', currentMode: config.MODES[mode], runFolded: false, noteWrongSubmission: noop, loggedPromptWord: () => env.currentWord,
    round: 1, score: 0, correctStreak: 0, gameMaxStreak: 0, gameTimeouts: 0, gameTimeSum: 0, gameTimedRounds: 0, gameFastestMs: null, gameTempoXp: 0, gameLyricistXp: 0, gameResolveXp: 0,
    lyricLineAnswers: 0, verseBonus: 0, gameVersePerfect: 0, gameWholeVerses: 0, gameWordPerfect: 0, gameVersesRight: 0, gameLinesOut: 0,
    gameLastSecondPages: 0, gameUnsentPages: 0, quickAnswerRun: 0, eraMatchRun: 0, rareStreak: 0, verseKeepsake: [], lyricAnswerSongs: [],
    ...Object.fromEntries(['roundResults', 'roundAlbums', 'roundSongs', 'roundWords', 'roundTimes', 'roundTyped', 'roundFirstPick', 'roundVerseTier', 'roundRejects', 'roundFirstKeyLeft',
      'roundArtists', 'roundBeadTints', 'roundHow', 'roundAnswerAlbums', 'roundMultiNamed', 'roundInk', 'currentSongs'].map((n) => [n, []])), ...extra };
  const { submitAnswer } = lift(APP, 'submitAnswer', env);
  const total = config.MODES[mode].seconds;
  return { env, won, count: (id) => won.filter((x) => x === id).length,
    // `took` is what the page took, in seconds; `pick` a card clicked, `arrow` one steered to, `out` the clock running out.
    page(word, typed, { took = 3, pick = null, arrow = null, out = false, passed = false } = {}) {
      set({ currentMode: config.MODES[mode], currentWord: word, ddSteered: false, activeIndex: -1 });
      world.currentSongs = world.validSongs(word, false, world.effectiveNoTitle());
      world.resetWordCaches();
      box.value = typed; box.disabled = false;
      if (env.roundLocked) { env.round++; env.roundLocked = false; }
      Object.assign(env, { currentWord: word, currentSongs: world.currentSongs, roundClockTotal: total, activeIndex: -1, ddSteered: false, suggestionIndex: -1, huntPassed: passed,
        roundStart: performance.now() - took * 1000, clockRemaining: () => (total ? Math.max(0, total - took) : null) });
      set({ huntPassed: passed });
      const list = world.effectiveDropdown() ? world.rankMatches(typed) : [];
      if (pick != null) { env.suggestionIndex = pick; submitAnswer(list[pick], false); return; }
      if (arrow != null) { env.dropdownItems = list; env.activeIndex = arrow; env.ddSteered = true; set({ ddSteered: true }); }
      submitAnswer(null, out || passed);
    },
    again: (timedOut) => submitAnswer(null, timedOut) };
}
beforeEach(() => set({ ddSteered: false, activeIndex: -1, enterHeldFor: '' }));

/* The words of a song, as a player would write them: lines of it that hold a word, and one word of them swapped. */
const rows = (title) => song(title).lyrics.split('\n').filter(Boolean);
const swap = (text, from, to) => { assert.ok(text.toLowerCase().includes(from), from); return text.toLowerCase().replace(from, to); };
const LINE_CHARMS = ['recall-lyric-line-word-perfect', 'recall-whole-verse-word-perfect', 'win-fuzzy-lyric-match'];
const paid = (g) => LINE_CHARMS.filter((id) => g.won.includes(id));
const PERFECT = LINE_CHARMS[0], VERSE = LINE_CHARMS[1], OUT = LINE_CHARMS[2];

/* ---------- Took The Money ---------- */

test('only the first suggestion taken as one counts for Took The Money', () => {
  const g = game('easy');
  const took = (typed, how) => { const n = g.env.roundFirstPick.length; g.page('street', typed, how); assert.equal(g.env.roundFirstPick.length, n + 1, `the page is over: ${typed}`); return g.env.roundFirstPick.at(-1); };
  assert.equal(took('cornelia str'), true, 'Enter with the title unfinished');
  assert.equal(took('cornelia str', { pick: 0 }), true, 'a click');
  assert.equal(took('cornelia street'), false, 'written to the end');
  assert.equal(took('Cornelia  Street '), false);
  assert.equal(took('corneliastreet'), false, 'whatever its spaces');
  assert.equal(took('cornelia strret'), false, 'and with a letter off');
  assert.equal(took('cornelia street', { pick: 0 }), true, 'a card clicked is a card taken, however much was typed');
  assert.equal(took('cornelia street', { arrow: 0 }), true, 'and so is one the arrows chose');
  assert.equal(took('love', { pick: 1 }), false, 'the second card is not the first');
  assert.equal(took('cornelia str', { out: true }), false, 'nor is one the clock ran out on');
  assert.equal(took('love story'), false, 'a wrong title written out is still written out');
  assert.equal(took('love sto'), true, 'and right or wrong is no matter');
});

/* ---------- The word-perfect charms, and the ones for a line slightly wrong ---------- */

// Four lines running of one song, with the page's word in the second of them and in no other.
const VERSE_OF = (() => {
  for (const s of world.allSongs) for (const sec of s.sections) for (let i = 0; i + 5 <= sec.lines.length; i++) {
    const four = sec.lines.slice(i, i + 4), next = sec.lines[i + 4];
    if (s._unreleased || ![...four, next].every((l) => l && l.split(' ').length > 5 && !/[()]/.test(l)) || new Set(four).size < 4) continue;
    const word = world.playableWords.find((p) => p.length > 4 && four.every((l, k) => match.wordRegex(p, false).test(l) === (k === 1)));
    if (word) return { four, next, word, title: s.title };
  }
})();
// The same four with one word swapped, in a line that is not even the one the page's word is in.
const oneOut = (four) => four.map((l, i) => (i === 2 ? [...l.split(' ').slice(0, 2), 'window', ...l.split(' ').slice(3)].join(' ') : l)).join(' ');

test('a line pays one charm or the other, and it is the one the page says', () => {
  const said = (word, typed) => { const g = game('lyricist'); g.page(word, typed); 
    assert.equal(g.env.roundResults[0], true, `the page takes it: ${typed}`);
    const m = world.markSungLine(world.matchLyricLine(typed));
    return [world.lyricBanner(m), paid(g), g.env]; };
  const line = rows('cardigan').find((l) => /cardigan/i.test(l));
  const right = said('cardigan', line);
  assert.deepEqual(right.slice(0, 2), ['word-perfect', [PERFECT]]);
  const slip = said('cardigan', swap(line, 'cardigan', 'cardigna'));
  assert.deepEqual(slip.slice(0, 2), ['word-perfect', [PERFECT]], 'a letter off is still the word');
  assert.equal(slip[2].gameLinesOut, 0);
  const out = said('cardigan', swap(line, 'old', 'blue'));
  assert.deepEqual(out.slice(0, 2), ['one word out', [OUT]]);
  assert.deepEqual([out[2].gameWordPerfect, out[2].gameLinesOut, right[2].gameWordPerfect, right[2].gameLinesOut], [0, 1, 1, 0]);
  // What it is worth has not moved: the same beads, the same count for Stats, the same tier on the strand.
  assert.deepEqual([out[2].verseBonus, out[2].gameVersePerfect, out[2].roundVerseTier], [right[2].verseBonus, right[2].gameVersePerfect, right[2].roundVerseTier]);
});

test('a line the page only calls part of one pays neither', () => {
  const line = rows('cardigan').find((l) => /cardigan/i.test(l)).split(' ');
  assert.match(line.slice(-4).join(' '), /cardigan/, 'the fixture holds');
  const g = game('lyricist');
  g.page('cardigan', line.slice(-4).join(' '));
  assert.equal(g.env.roundResults[0], true);
  assert.deepEqual([paid(g), g.env.gameWordPerfect, g.env.gameLinesOut], [[], 0, 0]);
});

test('a whole verse is read for wrong words as a line is, and is worth what it was', () => {
  const { four, next, word } = VERSE_OF;
  const play = (typed) => { const g = game('lyricist'); g.page(word, typed); const m = world.markSungLine(world.matchLyricLine(typed));
    return { g, m, says: world.lyricBanner(m) }; };
  const whole = play(four.join(' '));
  assert.deepEqual([whole.m.tier, whole.says, paid(whole.g)], ['verse', 'the whole verse', [PERFECT, VERSE]]);
  assert.match(world.verseSticker(whole.m), /the whole verse/);
  const wrong = play(oneOut(four));
  assert.deepEqual([wrong.m.tier, wrong.says, paid(wrong.g)], ['verse', 'one word out', [OUT]]);
  assert.doesNotMatch(world.verseSticker(wrong.m), /whole verse/);
  for (const k of ['verseBonus', 'gameVersePerfect', 'gameWholeVerses', 'gameLyricistXp']) assert.equal(wrong.g.env[k], whole.g.env[k], k);
  assert.deepEqual([wrong.g.env.gameVersesRight, whole.g.env.gameVersesRight], [0, 1]);
  // Run on into a fifth line only started, it is still four whole ones.
  const on = play(`${four.join(' ')} ${next.split(' ').slice(0, 2).join(' ')}`);
  assert.deepEqual([on.m.out, paid(on.g)], [0, [PERFECT, VERSE]]);
});

test('three lines and most of a fourth are word-perfect, and not the whole verse', () => {
  const { four, word } = VERSE_OF, typed = four.join(' ').split(' ').slice(0, -1).join(' ');
  const g = game('lyricist'); g.page(word, typed);
  const m = world.markSungLine(world.matchLyricLine(typed));
  assert.equal(m.tier, 'verse', 'the grade is by count, and lets the last word go');
  assert.deepEqual([world.lyricBanner(m), paid(g), g.env.gameVersesRight], ['word-perfect', [PERFECT], 0]);
  assert.doesNotMatch(world.verseSticker(m), /whole verse/);
  assert.equal(world.meterTier(typed), 'perfect', 'and the gauge does not promise one, nor go back down');
  assert.equal(world.meterTier(four.join(' ')), 'verse');
});

test('the gauge never says a whole verse of one the page will call a word out', () => {
  game('lyricist').page(VERSE_OF.word, '');
  assert.ok(!['perfect', 'verse'].includes(world.meterTier(oneOut(VERSE_OF.four))));
});

test('every verse she sings can be sung whole, whatever its brackets', () => {
  let asked = 0;
  for (const s of world.allSongs) {
    if (s._unreleased || asked > 60) continue;
    const sec = s.sections.find((x) => x.lines.filter(Boolean).length >= 4 && x.lines.slice(0, 4).join(' ').split(' ').length > 16);
    if (!sec) continue;
    const text = sec.lines.filter(Boolean).slice(0, 4).join('\n');
    const word = world.playableWords.find((p) => match.wordRegex(p, false).test(text));
    if (!word) continue;
    asked++;
    set({ currentWord: word, currentMode: config.MODES.lyricist });
    world.currentSongs = [s];
    world.resetWordCaches();
    const m = world.markSungLine(world.matchLyricLine(text));
    assert.ok(m, s.title);
    assert.deepEqual([m.out, !!m.short], [0, false], `${s.title} for ${word}`);
  }
  assert.ok(asked > 40);
});

test('a whole song with a slip in it is neither word-perfect nor slightly wrong', () => {
  const words = song('Blank Space').lyrics.replace(/\s+/g, ' ').trim().split(' ');
  const g = game('lyricist'), at = words.findIndex((w, i) => i > 60 && /^\w{5,}$/.test(w));
  g.page('name', words.map((w, i) => (i === at ? 'window' : w)).join(' '));
  assert.ok(g.won.includes('write-out-a-whole-song'));
  assert.deepEqual(paid(g), []);
  const clean = game('lyricist'); clean.page('name', words.join(' '));
  assert.deepEqual(paid(clean), [PERFECT, VERSE]);
});

test('the ladder has its own count, which starts from the old one and never touches Stats', async () => {
  const store = new Map(), was = globalThis.localStorage;
  globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k), key: (i) => [...store.keys()][i] ?? null, get length() { return store.size; } };
  try {
    const { loadMetrics, recordGameMetrics, resetStatsAll } = await import('../js/storage.js?answers');
    store.set(config.METRICS_KEY, JSON.stringify({ versePerfect: 48, wholeVerses: 3 }));
    assert.equal(loadMetrics().wordPerfect, 48, 'a notebook from before it was kept');
    let m = recordGameMetrics({ versePerfect: 5, wordPerfect: 2, wholeVerses: 1 });
    assert.deepEqual([m.versePerfect, m.wordPerfect, m.wholeVerses], [53, 50, 4]);
    m = recordGameMetrics({ versePerfect: 5, wordPerfect: 0 });
    assert.deepEqual([loadMetrics().versePerfect, loadMetrics().wordPerfect], [58, 50]);
    store.set(config.METRICS_KEY, JSON.stringify({ ...m, mugSips: 4 }));
    resetStatsAll();   // voided with the count it came from, though the rest of the record is kept
    assert.deepEqual([loadMetrics().versePerfect, loadMetrics().wordPerfect], [0, 0]);
  } finally { globalThis.localStorage = was; }
});

test('the rungs are 10, 50, 300, and 1,000, off the lines with no word wrong', () => {
  const rungs = (metrics) => { const won = []; lift(APP, 'checkLifetimeLadders', { devNoLog: false, unlock: (id) => won.push(id), totalLifetimeMisses: () => 0 }).checkLifetimeLadders(metrics);
    return won.map((id) => +id.match(/^recall-(\d+)/)[1]); };
  assert.deepEqual(rungs({ versePerfect: 5000, wordPerfect: 9 }), []);
  assert.deepEqual(rungs({ wordPerfect: 100 }), [10, 50], 'a hundred is no rung now');
  assert.deepEqual(rungs({ wordPerfect: 299 }), [10, 50]);
  assert.deepEqual(rungs({ wordPerfect: 300 }), [10, 50, 300]);
  assert.deepEqual(rungs({ wordPerfect: 1000 }), [10, 50, 300, 1000]);
  // Every end that feeds Stats' count feeds this one.
  for (const end of ['endGame', 'endChallenge', 'endAlbumFocus']) assert.match(liftSource(APP, end), /wordPerfect: gameWordPerfect/, end);
});

/* ---------- Songs, lines, and last seconds counted over a game ---------- */

test('My Favorite Song takes five sung pages off one song', () => {
  const words = [], s = song('cardigan');
  for (const l of rows('cardigan')) for (const w of world.playableWords) {
    if (words.length < 5 && !words.some((x) => x.w === w || x.l === l) && l.split(' ').length > 5 && !/[()]/.test(l) && match.wordRegex(w, false).test(l)) words.push({ w, l });
  }
  assert.equal(words.length, 5);
  const g = game('lyricist');
  words.forEach(({ w, l }, i) => {
    world.currentSongs = [s];
    g.page(w, l);
    if (g.env.lyricAnswerSongs.at(-1) !== 'cardigan') g.env.lyricAnswerSongs[i] = 'cardigan';   // a line two songs share is credited to one of them
    if (i < 4) assert.equal(g.count('sing-same-song-5-pages-one-game'), 0, `page ${i + 1}`);
  });
  assert.equal(g.count('sing-same-song-5-pages-one-game'), 1);
});

test('It Just Felt So Good takes three pages, each one right, sent, and under a second from the end', () => {
  const id = 'answer-3-pages-under-1s-left-one-game', total = config.MODES.medium.seconds, late = { took: total - 0.7 };
  const g = game('medium');
  g.page('perfume', 'illicit affairs', late);
  g.page('perfume', 'illicit affairs', late);
  g.page('perfume', 'illicit affairs', { took: total - 1.2 });   // too soon
  g.page('perfume', 'love story', late);                         // wrong
  g.page('perfume', 'illicit affairs', { took: total, out: true });   // on the line when the clock stopped, and never sent
  assert.equal(g.env.roundResults.at(-1), true, 'though the page is theirs');
  assert.deepEqual([g.count(id), g.count('answer-under-1s-left')], [0, 2]);
  g.page('perfume', 'illicit affairs', late);
  assert.equal(g.count(id), 1);
});

test('a card the clock took off a held Enter is not one that was sent', () => {
  const g = game('easy');
  g.page('street', 'zzz', { took: 1 });
  assert.equal(g.env.roundResults.length, 0, 'nothing named, nothing burned');
  // The hold itself: Enter on a tie leaves `enterHeldFor`, and the clock hands the card in.
  const typed = 'illicit aff';
  g.env.enterHeldFor = world.typedTitleKey(typed);
  g.page('perfume', typed, { took: config.MODES.easy.seconds, out: true });
  assert.deepEqual([g.env.roundResults.at(-1), g.env.gameUnsentPages, g.env.gameLastSecondPages], [true, 1, 0]);
});

/* ---------- The end of a game ---------- */

function ended(over, mode = 'medium') {
  const won = [], el = { style: {}, classList: { add: noop, remove: noop, toggle: noop } };
  const env = { gameType: 'classic', sameNow: () => null, currentMode: config.MODES[mode], round: 13, score: 13, roundResults: Array(13).fill(true), roundSongs: [], roundAlbums: [],
    roundWords: [], roundRejects: [], roundTimes: Array(13).fill(4), roundTyped: Array(13).fill(true), roundFirstPick: [], roundVerseTier: [], runCarry: null, devNoLog: false, hintsUsed: 0, verseBonus: 0,
    settings: {}, TOTAL_ROUNDS: 13, FINALE_ERAS: ['gold'], STUDIO_ALBUMS: config.STUDIO_ALBUMS, ALBUM_ERA: {}, MEAN_GRUDGE: 3, gameTimeSum: 60, gameTimeouts: 0, playableWords: [],
    gameVersePerfect: 0, gameWholeVerses: 0, gameWordPerfect: 0, gameVersesRight: 0, gameLinesOut: 0, gameUnsentPages: 0, gameHitRedZone: true, gameHitHalfClock: true,
    loadHistory: () => [], loadSongTally: () => ({ songs: {}, misses: {}, words: {} }), topTallyEntry: () => null, releasedSongs: () => [], boardMode: () => mode,
    foldCatalogue: () => ({ songs: {}, misses: {}, words: {} }), recordGameMetrics: () => ({}), loadStats: () => ({ scoreCounts: {}, best: 0 }), albumPalette: () => ({}),
    dailyResultIsSealed: no, relaxedStopwatch: () => null, hasTriangle: no, loadRecords: () => [], tallyTail: () => [], insertRecord: () => ({ isBest: true }), getPlayerName: () => 'x', fmtTime: String,
    distinctStudioAlbumsHit: () => 0, recoveryCount: () => 0, longestBTitleRun: () => 0, maybeShowStepUp: () => true, $: () => el, unlock: (id) => won.push(id), ...over };
  lift(APP, ['endGame', 'isRealAlbum', 'longestAlbumRun'], env).endGame();
  return won;
}

test('I Take My Time wants all thirteen sent, and right or wrong is no matter', () => {
  const id = 'answer-in-final-second-all-13-rounds', late = { roundTimes: Array(13).fill(config.MODES.medium.seconds - 0.5) };
  assert.ok(ended(late).includes(id));
  assert.ok(ended({ ...late, score: 0, roundResults: Array(13).fill(false) }).includes(id));
  assert.ok(!ended({ ...late, gameUnsentPages: 1 }).includes(id), 'one page the clock took off the line');
  assert.ok(!ended({ ...late, gameTimeouts: 1 }).includes(id));
});

test("I Can't See You is won by passing all of Relaxed, or by letting every page run out, and by no game with an answer in it", () => {
  const id = 'finish-with-no-answers', lost = { score: 0, roundResults: Array(13).fill(false) };
  assert.ok(ended({ ...lost, roundTyped: Array(13).fill(null) }, 'relaxed').includes(id));
  assert.ok(ended({ ...lost, roundTyped: Array(13).fill(false), gameTimeouts: 13 }).includes(id));
  assert.ok(!ended({ ...lost, roundTyped: [...Array(12).fill(null), true] }, 'relaxed').includes(id), 'one wrong answer is an answer');
  assert.ok(!ended({ ...lost, roundTyped: Array(5).fill(null), roundResults: Array(5).fill(false) }, 'relaxed').includes(id), 'nor a short run');
});

test('Eyes Closed and Memorized For So Long go by what the page said', () => {
  const out = 'make-10-fuzzy-matches-one-lyricist-game', all = 'recall-whole-verse-every-page';
  assert.ok(ended({ gameLinesOut: 10 }, 'lyricist').includes(out));
  assert.ok(!ended({ gameLinesOut: 9 }, 'lyricist').includes(out));
  assert.ok(!ended({ gameLinesOut: 13 }).includes(out), 'Lyricist only');
  assert.ok(ended({ gameVersesRight: 13, gameWholeVerses: 13 }).includes(all));
  assert.ok(!ended({ gameVersesRight: 12, gameWholeVerses: 13 }).includes(all));
});

test('Time To Branch Out? counts her albums and the Holiday Collection, and no shelf of strays', () => {
  const id = 'streak-3-same-album', run = (album) => ended({ roundAlbums: Array(13).fill(null).map((_, i) => (i < 3 ? album : null)) }).includes(id);
  for (const album of [...config.STUDIO_ALBUMS, 'Holiday Collection']) assert.ok(run(album), album);
  const strays = [...new Set(world.allSongs.map((s) => s.album))].filter((a) => !config.STUDIO_ALBUMS.includes(a) && a !== 'Holiday Collection');
  assert.ok(strays.includes('Collaborations') && strays.includes(config.UNRELEASED_ALBUM));
  for (const album of strays) assert.ok(!run(album), album);
});

test('what a game has counted comes back with a Daily picked up again, and an older record falls back', () => {
  const lists = Object.fromEntries(['roundResults', 'roundAlbums', 'roundWords', 'roundSongs', 'roundVerseTier', 'roundTimes', 'roundRejects', 'roundTyped', 'roundFirstPick', 'usedWords', 'recentEras',
    'roundAnswerAlbums', 'verseKeepsake', 'lyricAnswerSongs'].map((n) => [n, []]));
  const counts = { gameWordPerfect: 4, gameVersesRight: 2, gameLinesOut: 3, gameLastSecondPages: 2, gameUnsentPages: 1 };
  const env = { ...lists, ...counts, gameVersePerfect: 9, gameWholeVerses: 5, settings: {}, runFindsSnapshot: () => ({}), dailyRng: null };
  const fns = lift(APP, ['dailyProgressSnapshot', 'restoreDailyProgress'], env);
  const saved = JSON.parse(JSON.stringify(fns.dailyProgressSnapshot('2026-12-31')));
  const wipe = () => Object.keys(counts).forEach((k) => { env[k] = 0; });
  wipe(); fns.restoreDailyProgress(saved);
  assert.deepEqual(Object.fromEntries(Object.keys(counts).map((k) => [k, env[k]])), counts);
  Object.keys(counts).forEach((k) => delete saved[k]);
  saved.gameFuzzyMatches = 6;   // an older day's name for the lines that were a little off
  wipe(); fns.restoreDailyProgress(saved);
  assert.deepEqual([env.gameWordPerfect, env.gameVersesRight, env.gameLinesOut, env.gameLastSecondPages, env.gameUnsentPages], [9, 5, 6, 0, 0]);
  for (const k of Object.keys(counts)) assert.match(liftSource(APP, 'resetRunState'), new RegExp(`\\b${k} = 0;`), `${k} starts over with a run`);
});

/* ---------- Quick answers, with a clock and without ---------- */

test("Don't Wait and Let The Games Begin can be won on Relaxed", () => {
  for (const mode of ['relaxed', 'medium']) {
    const g = game(mode);
    g.page('perfume', 'illicit affairs', { took: 1.5 });
    assert.deepEqual([g.count('answer-under-2s'), g.count('round-1-under-2s')], [1, 1], mode);
    g.page('perfume', 'illicit affairs', { took: 1.5 });
    assert.deepEqual([g.count('answer-under-2s'), g.count('round-1-under-2s')], [2, 1], `${mode}, page 2`);
    const slow = game(mode);
    slow.page('perfume', 'illicit affairs', { took: 2.2 });
    slow.page('perfume', 'love story', { took: 1 });
    assert.deepEqual([slow.count('answer-under-2s'), slow.count('round-1-under-2s')], [0, 0], `${mode}, slow or wrong`);
  }
});

/* ---------- What a title is, and what it is off ---------- */

const catalogue = (prev, title, over = {}) => {
  const won = [], env = { ...util, ...match, ...config, round: 2, roundSongs: [prev, title], currentWord: '', titleIndex: world.titleIndex, songsTitledExactly: world.songsTitledExactly,
    titleWords: world.titleWords, lastTitleWords: world.lastTitleWords, isTrackNumber: no, releasedSongs: () => world.allSongs, ownRunSongs: () => [], catalogueCharmsLive: () => true,
    cataloguePageHasWord: no, $: () => box, unlock: (id) => won.push(id), ...over };
  const fns = lift(APP, ['checkCatalogueCharms', 'checkCatalogueEggs', 'isRealAlbum'], env);
  return { won, fns };
};

test('I Always Get The Last Word wants a different song, and takes the last word in the brackets of a title', () => {
  const lands = (a, b) => { const { won, fns } = catalogue(a, b); fns.checkCatalogueCharms(song(b)); return won.includes('answer-title-starting-with-last-word-of-previous'); };
  assert.equal(lands('Cold As You', 'You All Over Me'), true);
  assert.equal(lands("Mary's Song (Oh My My My)", 'my tears ricochet'), true);
  assert.equal(lands('willow', 'willow'), false, 'the same song twice');
  assert.equal(lands('Karma', 'Karma (Remix)'), false, 'nor another version of it');
  assert.equal(lands('Cold As You', 'my tears ricochet'), false);
  assert.equal(lands(null, 'my tears ricochet'), false, 'a miss breaks the chain');
  assert.deepEqual([...world.lastTitleWords(song('All Too Well (10 Minute Version)'))], ['well'], 'the version is no part of the title');
});

test('Burning Red (With Anger) wants a record the two songs share', () => {
  const lands = (word, title) => { const { won, fns } = catalogue(null, title, { currentWord: word, cataloguePageHasWord: () => true }); fns.checkCatalogueEggs(title, song(title), false);
    return won.includes('submit-wrong-song-from-same-titled-albums-record'); };
  assert.equal(lands('clean', 'Style'), true);
  assert.equal(lands('clean', 'Red'), false);
  const loose = world.allSongs.filter((s) => s._unreleased), word = loose.find((s) => s._norm === 'need');
  assert.ok(word, 'the song the point names');
  assert.equal(lands('need', loose.find((s) => s !== word).title), false);
});

test('JE SUIS CALME is for shouting, and never for a title that is printed that way', () => {
  const shouts = (raw) => { const won = []; lift(APP, 'checkCapsEgg', { inFullCaps: world.inFullCaps, namesCapsTitle: world.namesCapsTitle, unlock: (id) => won.push(id) }).checkCapsEgg(raw); return won.length > 0; };
  for (const raw of ['LOVE STORY', 'CARDIGAN', 'I HAVE NO IDEA', 'CA']) assert.equal(shouts(raw), true, raw);
  for (const raw of ['ME!', 'ME', 'CANCELLED!', 'CANCELLED', 'CANCELED!', 'CANCEL', 'Love Story', 'A', '22', '']) assert.equal(shouts(raw), false, raw || 'an empty line');
});

test('the red pen puts the missed word in on a verse, whichever line it is off', () => {
  const { four, word } = VERSE_OF;
  game('lyricist').page(word, oneOut(four));
  const m = world.markSungLine(world.matchLyricLine(oneOut(four))), red = [];
  const nodes = m.line.split('\n').flatMap((data, i) => [...(i ? [{ nodeName: 'BR', nodeType: 1 }] : []), { nodeName: '#text', nodeType: 3, data }]);
  set({ document: { createTreeWalker: () => ({ nextNode: () => nodes.shift() || null }) }, NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1 }, Node: { TEXT_NODE: 3 }, wrapLineWords: (list) => red.push(...Array.from(list, (w) => w.w)) });
  world.penInMissedWords({}, m);
  assert.deepEqual(red, [...util.normalizeLyric(four[2]).split(' ').slice(2, 3)]);
});
