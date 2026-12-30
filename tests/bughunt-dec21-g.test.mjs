// Naming a song, singing a line, and what a press of Enter is taken to mean.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as util from '../js/util.js';
import * as match from '../js/match.js';
import * as config from '../js/config.js';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const source = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const section = (a, b) => {
  const start = source.indexOf(a), end = source.indexOf(b, start);
  assert.ok(start >= 0 && end > start, `Missing app section: ${a}`);
  return source.slice(start, end);
};

// The real corpus install, the typed-title half and the sung-line half of the answer box.
function answerBox(albums = read('../data/songs.json'), terms = read('../data/words.json'), opts = { aliases: true }) {
  const c = vm.createContext({ ...util, ...match, ...config, console,
    wordRegexCore: match.wordRegex, strict: false, effectiveStrict: () => c.strict,
    bothRuleActive: () => false, bothWords: [], currentWord: '',
    indexPlayableWords() {}, allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(),
    playableWords: [], challengeWordPools: null, albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5,
    lyricVocab: new Set(), lyricApostrophes: new Map(), currentSongs: [], roundBonusSongs: [],
    roundAcceptsSong: () => true, isGiveawayPick: () => false, effectiveDropdown: () => true, titleOnlyNow: () => false, hintTier: 0,
  });
  vm.runInContext(section('const MIN_LYRIC_WORDS =', 'let currentMode =') +
    section('function wordRegex(', '// Marginalia warning:') +
    section('function snapshotCorpus()', '// Put Taylor') +
    section('function baseTitleOf(', '// The song a variant is') +
    section('function installCorpus(', '// These builders run synchronously') +
    section('const TYPO_MIN_TITLE', 'function updateDropdown()') +
    section('function normLineSet(', 'const VERSE_METER ='), c);
  c.installCorpus(albums, terms, opts);
  c.setWord = (word) => {
    c.currentWord = word;
    c.currentSongs = c.allSongs.filter((s) => match.wordRegex(word, c.strict).test(s.lyrics));
    c.resetWordCaches();
  };
  return c;
}
const box = answerBox();

/* ---------- Enter ---------- */

// The capture listeners wireInput puts ahead of every other key handler.
function pressThrough(id, event) {
  const heard = [];
  const { wireInput } = lift(APP, 'wireInput', {
    settingsPauseActive: false,
    document: { addEventListener: (type, fn, capture) => { if (type === 'keydown' && capture === true) heard.push(fn); }, fonts: { ready: { then() {} } } },
  });
  wireInput();
  const has = (sel) => sel.split(',').some((s) => s.trim() === '#' + id);
  let stopped = false;
  for (const fn of heard) {
    fn({ key: 'Enter', ...event, target: { matches: has, closest: (sel) => (has(sel) ? {} : null) },
      preventDefault() {}, stopImmediatePropagation() { stopped = true; } });
  }
  return stopped;
}

test('a held Enter is one answer, not one for every repeat of the key', () => {
  for (const id of ['songInput', 'bonusInput']) {
    assert.equal(pressThrough(id, { repeat: false }), false, `${id}: the press itself goes through`);
    assert.equal(pressThrough(id, { repeat: true }), true, `${id}: its repeats do not`);
  }
});

test('the Enter that turned the last page does not also answer the name line', () => {
  assert.equal(pressThrough('nameInput', { repeat: true }), true);
  assert.equal(pressThrough('nameInput', { repeat: false }), false);
});

test('the Enter that confirms a composed word does not sign the Records page', () => {
  const composing = { isComposing: true, keyCode: 229 };
  assert.equal(pressThrough('recSignInput', composing), true);
  assert.equal(pressThrough('recSignInput', { isComposing: false, keyCode: 13 }), false);
});

/* ---------- Naming a song ---------- */

test('a slip that happens to spell "ten" or "one" is still one letter out', () => {
  for (const [typed, title] of [['Jump Ten Fall', 'Jump Then Fall'], ['Teardrops One My Guitar', 'Teardrops On My Guitar'],
    ['the lucky oen', 'The Lucky One'], ['jump fall', null]]) {
    assert.equal(box.resolveTypedTitle(typed)?.title ?? null, title, typed);
  }
});

/* ---------- Singing a line ---------- */

test('a line cut off inside a longer word has not sung the page word', () => {
  for (const [word, typed] of [['home', 'when I picture my home'], ['let', 'in swooping sloping cursive let'],
    ['head', 'so cut the head'], ['end', 'end forever wondering if you knew'],
    ['would', 'put in the work they would'], ['head', 'turn teh lock and put my head']]) {
    box.setWord(word);
    assert.equal(box.matchLyricLine(typed), null, `${word}: ${typed}`);
    assert.ok(!['perfect', 'verse'].includes(box.verseProgress(typed)), `${word}: the gauge promises nothing either`);
  }
});

test('a line that does sing the word still counts wherever the player stops', () => {
  for (const [word, typed, title] of [['home', "I'm not a princess this ain't a fairytale", null],
    ['letter', 'in swooping sloping cursive letters', 'Paris'],
    ['out', 'out with you i serve', 'epiphany'],      // sung there too, after "Just breathe out"
    ['talk', "Talking to me likee I'de always be around", 'Better Man'],
    ['hope', "Hope konw it's not easy, easyef or me", 'Breathe']]) {
    box.setWord(word);
    assert.equal(box.matchLyricLine(typed)?.song.title ?? null, title, `${word}: ${typed}`);
  }
});

test('a whole line with a space closed up is still the whole line', () => {
  for (const [word, typed] of [['boy', 'Just a smalltown boy and girl'], ['gown', 'I looked around in a bloodsoaked gown'],
    ['boy', 'Just a small-town boy and girl']]) {
    box.setWord(word);
    assert.equal(box.matchLyricLine(typed)?.tier, 'perfect', typed);
  }
  box.setWord('boy');
  assert.equal(box.matchLyricLine('Just a small town boy')?.tier, 'good', 'a line left short is still short');
});

test('the gauge does not call a short line whole before Enter would take it', () => {
  for (const [word, part, whole] of [['lie', 'We lie b', 'We lie back'], ['swept', 'Getting swept a', 'Getting swept away']]) {
    box.setWord(word);
    assert.equal(box.matchLyricLine(part), null, part);
    assert.equal(box.verseProgress(part), 'good', part);
    assert.equal(box.matchLyricLine(whole)?.tier, 'perfect', whole);
    assert.equal(box.verseProgress(whole), 'perfect', whole);
  }
});

/* ---------- Second Chance ---------- */

test('a miss the Second Chance perk gives back is still logged, and its page starts afresh', () => {
  const song = { title: 'Fifteen' };
  const env = { settingsPauseActive: false, roundLocked: false, roundClockPending: false, enterHeldFor: '', gameType: 'challenge',
    currentChallenge: { rule: 'path' }, pathMulligans: 3, round: 2, roundResults: [true], roundRejects: [], roundFirstKeyLeft: [5, 1.4],
    roundTimes: [2], roundStart: 0, roundClockTotal: 10, currentWord: 'rain', devNoLog: false, timerStart: 0,
    $: () => ({ value: 'fifteen', style: {}, classList: { add() {}, remove() {} } }), normalizeTitle: util.normalizeTitle,
    clockRemaining: () => 4, unlock() {}, wordConcealed: false, pageTwin: (s) => s };
  for (const no of ['impostorRuleActive', 'tapKnowledgeActive', 'tapGridActive', 'commonRuleActive', 'bothRuleActive',
    'multiMissCost', 'isOffLimitsPick', 'effectiveDropdown', 'roundTakesSong', 'lyricModeNow', 'fitsPageWord']) env[no] = () => false;
  const { submitAnswer } = lift(APP, ['submitAnswer', 'noteWrongSubmission'], env);
  submitAnswer(song, false);
  assert.equal(env.pathMulligans, 2);
  assert.equal(env.roundLocked, false);
  assert.deepEqual((env.roundRejects[1] || []).map((r) => r.title), ['Fifteen']);   // Lost In Translation reads this
  assert.equal(env.roundFirstKeyLeft[1], null);   // Holding My Breath reads this
});

/* ---------- The verdict ---------- */

test('the compound a miss hides the word in is masked when explicit words are', () => {
  const env = { compoundDictFrom: null, compoundDict: null, playableWords: ['god', 'damn'], currentWord: 'damn', ...util,
    wordRegex: (w) => match.wordRegex(w, false), siblingForm: match.siblingForm, compoundForm: match.compoundForm, NEAR_WORDS: {} };
  const ivy = { lyrics: "it's a goddamn blaze in the dark" };
  for (const [on, shown] of [[false, 'goddamn'], [true, 'g*****n']]) {
    const { siblingClause } = lift(APP, ['siblingClause', 'nearForm'], { ...env, censor: (t) => util.censorText(t, on) });
    assert.ok(siblingClause(ivy, 'damn').includes(`>${shown}</span>`), `explicit words masked: ${on}`);
  }
});

test('the verdict sentence never opens a row on its comma', () => {
  const fb = { innerHTML: '', querySelector: () => null };
  const button = { addEventListener() {} };
  const env = { ...util, gameType: 'classic', currentChallenge: null, roundNamed: [], currentWord: 'fake', currentSongs: [], lyricMatch: null,
    settings: { autoAdvance: false, seenVerseBonus: true }, $: (id) => (id === 'feedback' ? fb : button), censor: (t) => t,
    bothRuleActive: () => false, inkRuleActive: () => false, waveVerdictActive: () => true, pageWave: () => ({ hits: 1, lines: 1, svg: '' }), waveProof: () => '',
    wordRegex: (w) => match.wordRegex(w, false), countWord: (n) => String(n), verdictMark: () => '', isFirstFind: () => false, oneVersionEach: (l) => l,
    verdictWord: () => '<mark class="vw-word">fake</mark>', verdictMarkup: (head) => head, streakMarkActive: () => false };
  const { showCorrectFeedback } = lift(APP, 'showCorrectFeedback', env);
  showCorrectFeedback({ title: 'Shake It Off', lyrics: 'fake, fake, fake' }, null);
  assert.ok(fb.innerHTML.includes('<span class="vw-tie"><mark class="vw-word">fake</mark>,</span> <span>3 times</span>'), fb.innerHTML);
  showCorrectFeedback({ title: 'Shake It Off', lyrics: 'fake' }, null);
  assert.ok(fb.innerHTML.includes('<mark class="vw-word">fake</mark></p>'), 'sung once, nothing is counted');
});

/* ---------- The results page ---------- */

test("the first run that scores asks for a name once, and never shows the last run's panel", () => {
  const podium = { innerHTML: 'album beaten!' };
  const env = { gameType: 'classic', sameNow: () => null, currentMode: { id: 'medium', seconds: 10 }, round: 13, score: 8, roundResults: Array(13).fill(true), roundSongs: [], roundAlbums: [],
    roundWords: [], roundRejects: [], roundTimes: [], roundTyped: [], roundFirstPick: [], roundVerseTier: [], runCarry: null, devNoLog: false, hintsUsed: 0, verseBonus: 0,
    settings: {}, TOTAL_ROUNDS: 13, FINALE_ERAS: ['gold'], STUDIO_ALBUMS: [], ALBUM_ERA: {}, MEAN_GRUDGE: 3, gameTimeSum: 20, gameTimeouts: 0, playableWords: [],
    loadHistory: () => [], loadSongTally: () => ({ songs: {}, misses: {}, words: {} }), topTallyEntry: () => null, releasedSongs: () => [], boardMode: () => 'medium',
    foldCatalogue: () => ({ songs: {}, misses: {}, words: {} }), recordGameMetrics: () => ({}), loadStats: () => ({ scoreCounts: {}, best: 0 }), albumPalette: () => ({}),
    dailyResultIsSealed: () => false, relaxedStopwatch: () => null, hasTriangle: () => false, loadRecords: () => [], tallyTail: () => [],
    insertRecord: () => ({ isBest: true }), getPlayerName: () => '', maybeShowStepUp: () => true, fmtTime: String, distinctStudioAlbumsHit: () => 0,
    longestAlbumRun: () => 0, recoveryCount: () => 0, longestBTitleRun: () => 0, $: (id) => (id === 'resultPodium' ? podium : { style: {}, classList: { add() {}, remove() {}, toggle() {} } }) };
  let asked = 0, seen = false;
  env.coachmarkSeen = (id) => id === 'signName' && seen;
  env.promptSignOnce = () => { asked++; seen = true; };
  const { endGame } = lift(APP, 'endGame', env);
  endGame();
  assert.equal(asked, 1);
  assert.equal(podium.innerHTML, '');
  endGame();   // left unsigned: the next run does not ask again
  assert.equal(asked, 1);
});

test("a run on a friend's thirteen words sets no best, earns nothing for its score, and offers no encore", () => {
  const ended = (same) => {
    const kept = [], env = { gameType: 'classic', sameNow: () => same, currentMode: { id: 'hard', seconds: 7 }, round: 13, score: 13, roundResults: Array(13).fill(true), roundSongs: [], roundAlbums: [],
      roundWords: [], roundRejects: [], roundTimes: [], roundTyped: [], roundFirstPick: [], roundVerseTier: [], runCarry: null, devNoLog: false, hintsUsed: 0, verseBonus: 0,
      settings: {}, TOTAL_ROUNDS: 13, FINALE_ERAS: ['gold'], STUDIO_ALBUMS: [], ALBUM_ERA: {}, MEAN_GRUDGE: 3, gameTimeSum: 20, gameTimeouts: 0, playableWords: [],
      loadHistory: () => [{ t: 'classic', s: 13, c: 13, n: 13 }, { t: 'classic', s: 13, c: 13, n: 13 }], boardMode: () => 'hard', foldCatalogue: () => ({ songs: {}, misses: {}, words: {} }), recordGameMetrics: () => ({}), loadStats: () => ({ scoreCounts: {}, best: 0 }),
      albumPalette: () => ({}), dailyResultIsSealed: () => false, relaxedStopwatch: () => null, hasTriangle: () => false, loadRecords: () => [], tallyTail: () => [], getPlayerName: () => 'x', fmtTime: String, distinctStudioAlbumsHit: () => 0,
      longestAlbumRun: () => 0, recoveryCount: () => 0, longestBTitleRun: () => 0, $: () => ({ style: {}, classList: { add() {}, remove() {}, toggle() {} } }),
      appendHistory: (row) => kept.push(row.sw ? 'a marked row' : 'a row'), updateStats: () => kept.push('stats'), insertRecord: () => { kept.push('best'); return { isBest: true }; },
      unlock: (id) => { if (/perfect|same-final/.test(id)) kept.push('charm'); }, earnPolaroid: (id) => { if (id === 'stars') kept.push('polaroid'); }, setResultStamps: (_again, encore) => kept.push(encore ? 'encore' : 'no encore') };
    lift(APP, 'endGame', env).endGame();
    return [...new Set(kept)];
  };
  assert.deepEqual(ended({ words: [] }), ['a marked row', 'no encore']);
  assert.deepEqual(ended(null), ['a row', 'stats', 'polaroid', 'charm', 'encore', 'best']);
});
