// The cards about reading the word: Vanishing Word, Word Games, …Ready For It???, The Smallest Song,
// and the same tricks where Devil's Path and Wildcard borrow them. A page may make its word hard to
// read, but one word has to fit what it shows, and the verdict has to put the word back.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { CHALLENGE_BY_ID, TAYLOR_BUCKETS, TITLE_ALIASES, TOTAL_ROUNDS, UNRELEASED_ALBUM } from '../js/config.js';
import { buildLyricTokenIndex, indexMatches, numberInWords, wordRegex } from '../js/match.js';
import { escapeHtml, formerReading, normalizeLyric, normalizeTitle, shuffle, stripLyricBrackets, titleAcronym, titleNumberKeys, titlePlainKeys, versionFamilies } from '../js/util.js';
import { lift, liftSource } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const section = (a, b) => app.slice(app.indexOf(a), app.indexOf(b, app.indexOf(a)));
const side = (id, dark = false) => ({ ...CHALLENGE_BY_ID[id], ...(dark ? CHALLENGE_BY_ID[id].hard : null) });
const TRICKS = vm.runInNewContext(`(${app.match(/const WORD_TRICKS = (\{.*?\});/)[1]})`);

// The real songs and the real pool, with the game's own warps on them.
function corpus() {
  const c = vm.createContext({ console, normalizeTitle, normalizeLyric, versionFamilies, stripLyricBrackets, formerReading, titleAcronym, titleNumberKeys, titlePlainKeys, numberInWords, TITLE_ALIASES, TAYLOR_BUCKETS, UNRELEASED_ALBUM, buildLyricTokenIndex, indexMatches,
    wordRegexCore: wordRegex, effectiveStrict: () => false, RECENT_WINDOW: 5, allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(),
    playableWords: [], challengeWordPools: null, albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5,
    lyricVocab: new Set(), lyricApostrophes: new Map(), promptRxCache: new Map(), shuffle, escapeHtml, currentChallenge: side('word-modifiers') });
  c.display = { innerHTML: '' };
  c.$ = () => c.display;
  vm.runInContext([section('function wordRegex(', '// Marginalia warning:'), section('function snapshotCorpus()', '// Put Taylor'),
    section('function baseTitleOf(', '// The song a variant is'), section('function installCorpus(', '// These builders run synchronously'),
    section('function titleChallengeWords()', '// Bucket words'), liftSource(APP, 'titleWordCount'), liftSource(APP, 'indexPlayableWords'), liftSource(APP, 'releasedSongs'),
    'let warpWords = null;', ...['otherWordFits', 'backwards', 'canJumble', 'scrambleWord', 'dropLetters', 'takesWarp', 'renderWordFx'].map((n) => liftSource(APP, n))].join('\n'), c);
  c.installCorpus(read('../data/songs.json'), read('../data/words.json'), { aliases: true });
  c.otherWordFits('love', 'love', true);
  c.show = (word, level) => { c.renderWordFx({ dataset: {} }, word, level); return c.display.innerHTML.replace(/<[^>]+>/g, '').replace(/&#39;/g, "'"); };
  return c;
}
const game = corpus();
const pool = Array.from(vm.runInContext('wordBuckets.normal', game));
const sung = Array.from(vm.runInContext('[...warpWords.byLength.values()].flat()', game));

/* ---------- One word fits ---------- */

// Written out the long way, so it cannot share a mistake with the game's own check.
const sorted = (w) => [...w].sort().join('');
function readings(shown, level) {
  const seen = shown.toLowerCase(), gaps = seen.split('_').length - 1, same = sung.filter((t) => t.length === seen.length);
  if (level === 1) return same.filter((t) => sorted(t) === sorted(seen));
  if (level === 2) return same.filter((t) => new RegExp(`^${seen.replace(/_/g, '.')}$`).test(t));
  if (level === 3) return same.filter((t) => t === seen || t === [...seen].reverse().join(''));
  return same.filter((t) => [...seen.replace(/_/g, '')].reduce((left, ch) => left.replace(ch, ''), t).length === gaps);   // each letter it shows is in there
}
test('a warped word can only be read as itself, on every rung', () => {
  assert.deepEqual(readings('b_d', 2).filter((t) => ['bad', 'bed'].includes(t)).sort(), ['bad', 'bed'], 'the oracle finds a second reading');
  for (const level of [1, 2, 3, 4]) {
    const fair = pool.filter((w) => game.takesWarp(w, level));
    assert.ok(fair.length > pool.length * 0.6, `rung ${level} has ${fair.length} words of ${pool.length} left to deal`);
    for (const word of fair.filter((_, i) => i % 4 === level % 4)) {
      const shown = game.show(word, level), other = readings(shown, level).filter((t) => t !== word.toLowerCase());
      assert.notEqual(shown, word);
      assert.deepEqual(other, [], `${shown} is ${word}, and could be ${other[0]}`);
      if (level === 2 || level === 4) {
        const gaps = shown.split('_').length - 1;
        assert.ok(gaps > 0 && gaps <= Math.max(1, word.length * 0.4), `${shown} hides ${gaps} letters`);
      }
    }
  }
});

test('a page that says its word is jumbled never turns it round instead', () => {
  const wordGames = game.currentChallenge;
  for (const id of ['word-modifiers', 'devils-path']) {
    game.currentChallenge = side(id);
    for (const w of pool.filter((w) => game.takesWarp(w, 1))) assert.equal(game.show(w, 1)[0], w[0], w);
    for (const w of ['eye', 'now', 'sun', 'smile']) assert.equal(game.takesWarp(w, 1), false, `${w} on ${id}`);
  }
  game.currentChallenge = wordGames;
});

test('a page that warps its word deals one that can take the warp', () => {
  const words = ['now', 'dog', 'castle', 'eye', 'river'], fits = new Set(['castle', 'river']);
  const env = { gameType: 'challenge', currentChallenge: side('ready-for-it'), focusAlbum: null, currentMode: { id: 'medium' }, wordBuckets: { normal: words },
    effectivePool: () => 'normal', effectiveStrict: () => false, bothRuleActive: () => false, oddOneRuleActive: () => false, seaRuleActive: () => false, perkCrowd: false,
    openerWords: () => null, normalTailOpen: () => false, dailyRng: null, dailyAlbumPool: null, noveltySeen: null, usedWords: [], wordSpent: () => false, wordTaken: () => false,
    shuffle, takesWarp: (w) => fits.has(w), devilFx: null };
  const { pickWord } = lift(APP, ['pickWord', 'warpLevelNow'], { DEVIL_WARPS: { scramble: 1, drop: 2, reverse: 3 }, ...env });
  const dealt = new Set(Array.from({ length: 200 }, () => pickWord()));
  assert.deepEqual([...dealt].sort(), ['castle', 'river']);
});

test('Wildcard does not offer the jumble on a word it would turn into another', () => {
  const rules = (word) => {
    const env = { currentWord: word, currentSongs: [], currentChallenge: side('wildcard'), effectiveStrict: () => false, wordRegex, shuffle,
      otherWordFits: game.otherWordFits, backwards: game.backwards };
    return lift(APP, ['buildWildcardConstraints', 'warpLabel', 'canJumble', 'takesWarp'], env).buildWildcardConstraints().filter((r) => r.instant).map((r) => r.label);
  };
  assert.deepEqual(rules('now'), []);
  assert.deepEqual(rules('eye'), []);
  assert.deepEqual(rules('sun'), ['the word is backwards']);
  assert.deepEqual(rules('castle'), ['the word is jumbled']);
});

/* ---------- What the page says ---------- */

test("Word Games' lead-in says what to do with the word, and underlines a trick on the first page that has it", () => {
  const page = (round, dark, roundLocked = false) => {
    const label = { style: {}, classList: { toggle() {} }, set textContent(t) { this.said = t; }, set innerHTML(t) { this.said = t; } };
    const env = { document: { querySelector: (q) => (q === '.word-label' ? label : null) }, $: () => null, gameType: 'challenge', currentChallenge: side('word-modifiers', dark), round, roundLocked,
      wordConcealed: false, WORD_TRICKS: TRICKS, countWord: String, lastPageKnown: () => false };
    for (const n of ['common', 'whoseLine', 'both', 'verse', 'ink', 'sea', 'oneSong', 'multi', 'oddOne']) env[`${n}RuleActive`] = () => false;
    env.lyricModeNow = env.switchRuleActive = () => false;
    lift(APP, ['renderPromptChrome', 'wordFxLevel'], env).renderPromptChrome();
    return label.said;
  };
  const run = (dark) => Array.from({ length: TOTAL_ROUNDS }, (_, i) => page(i + 1, dark));
  const words = (list) => list.map((t) => t.replace(/<[^>]+>/g, ''));
  const [one, gaps, back, all] = [1, 2, 3, 4].map((n) => TRICKS[n]);
  assert.deepEqual(words(run(false)), [one, one, one, gaps, gaps, gaps, back, back, back, all, all, all, all]);
  assert.deepEqual(words(run(true)).slice(0, 5), [gaps, back, back, all, all]);
  assert.deepEqual(run(false).flatMap((t, i) => (/is-new/.test(t) ? [i + 1] : [])), [1, 4, 7, 10]);
  assert.deepEqual(run(true).flatMap((t, i) => (/is-new/.test(t) ? [i + 1] : [])), [1, 2, 4]);
  assert.equal(page(4, false, true), 'write a song with', 'the usual line over the word once it is right again');
  for (const t of Object.values(TRICKS)) assert.ok(t.length <= 'write a song with'.length, `${t} runs into a phone's rarity stamp`);
});

/* ---------- How long a word stays up ---------- */

test('a word that vanishes is in sight as long on a phone as on a computer', () => {
  // `card`: the page opens under one, as page one and every Wildcard page do, and it is put away at once.
  const shown = (id, { dark = false, card = false, turns = true, still = false, word = 'river' } = {}) => {
    let ms = null;
    const button = { addEventListener: (_, put) => put() }, sheet = { querySelector: () => button, classList: { add() {}, remove() {} } };
    const env = { settingsPauseActive: false, pageOneWaits: () => false, waitForKeyboard: () => false, gameType: 'challenge', currentChallenge: side(id, dark), currentWord: word, devilVanish: false, roundWildcard: null,
      isWildcardRound: () => id === 'wildcard', motionReduced: () => still, pageTurnAnimated: () => turns && !still, wagerRuleActive: () => false, holdClockForNote: () => false,
      scheduleVanish: (_, t) => { ms = t; }, roundCurtainHTML: () => (card ? 'a card' : null), document: { querySelector: () => sheet, addEventListener() {}, removeEventListener() {} },
      curtainKeyOff: null, scheduleCurtainTimer: (fn) => fn(), shuffle: (l) => l, wordRegex, currentSongs: [], effectiveStrict: () => false };
    lift(APP, ['buildWildcardConstraints', 'beginRoundClock'], env);
    if (id === 'wildcard') env.roundWildcard = env.buildWildcardConstraints().find((r) => r.id === 'vanish');
    env.beginRoundClock();
    return ms;
  };
  // A turning page uncovers the word 200ms before the clock starts, so where none turns it is given that.
  assert.equal(shown('vanishing-word', { dark: true }), 500);
  assert.equal(shown('vanishing-word', { dark: true, turns: false }), 700);
  assert.equal(shown('vanishing-word', { dark: true, turns: false, card: true }), 500, 'a card lifts off page one on a phone too');
  assert.equal(shown('vanishing-word', { dark: true, still: true, card: true }), 700, 'and with motion off nothing does');
  assert.equal(shown('wildcard', { card: true, turns: false }), 1500);
  assert.equal(shown('wildcard', { card: true, still: true }), 1700);
  assert.equal(shown('vanishing-word', { word: 'everything' }), 1500);
  assert.equal(shown('ready-for-it'), 1200);
  assert.equal(shown('ready-for-it', { word: 'champagne' }), 1680, 'a long jumble is up longer');
});

/* ---------- The Smallest Song ---------- */

test('the tiny word turns about itself and keeps to its strip', () => {
  const HIGH = 84, WIDE = 60, TALL = 13, ROOM = 120, legs = [];
  const el = { textContent: 'gold', offsetWidth: WIDE, offsetHeight: TALL, getAnimations: () => [], animate(frames) { legs.push(frames[1]); return { cancel() {} }; } };
  const env = { tinyLeg: null, motionReduced: () => false, Math };
  lift(APP, 'tinyWander', env).tinyWander({ dataset: { tiny: '1' }, clientHeight: HIGH }, el, 'gold', ROOM, { x: 90, y: 4, r: -35 });
  for (let i = 0; i < 400; i++) env.tinyLeg.onfinish();
  for (const leg of legs) {
    assert.deepEqual(Object.keys(leg), ['transform'], 'a separate rotate turns it about the middle of the page');
    const [, x, y, deg] = leg.transform.match(/^translate\((\S+)px, (\S+)px\) rotate\((\S+)deg\)$/).map(Number);
    const a = Math.abs(deg) * Math.PI / 180, reach = (WIDE - 20) / 2 * Math.sin(a) + TALL / 2 * Math.cos(a);
    assert.ok(Math.abs(x) <= ROOM, leg.transform);
    assert.ok(Math.abs(y) + reach <= HIGH / 2 + 6.01, leg.transform);
  }
});

test('The Smallest Song keeps its rarity stamp for the verdict', () => {
  const stamped = (id, roundLocked) => {
    const on = new Set(), stamp = { classList: { add: (c) => on.add(c), remove: (c) => on.delete(c) }, textContent: '', offsetWidth: 1, dataset: {}, set innerHTML(h) { this.textContent = h.replace(/<[^>]+>/g, ''); } };
    const wrap = { dataset: {}, style: { setProperty() {} }, toggleAttribute() {} };
    const env = { $: (n) => (n === 'rarityStamp' ? stamp : { parentNode: wrap }), gameType: 'challenge', currentChallenge: side(id), roundLocked, currentWord: 'palace', currentSongs: [{}],
      rarityTier: () => ({ name: 'rare', t: 0.5, stamp: 'rare find' }), songCount: (l) => l.length, stampSongs: () => [{}], wordConcealed: false, bothWords: [] };
    for (const n of ['impostorRuleActive', 'commonRuleActive', 'tapGridActive', 'newSongRuleActive', 'oneSongRuleActive', 'bothRuleActive']) env[n] = () => false;
    lift(APP, 'renderRarityStamp', env).renderRarityStamp();
    return on.has('show');
  };
  assert.equal(stamped('smallest-song', false), false);
  assert.equal(stamped('smallest-song', true), true);
  assert.equal(stamped('vanishing-word', false), true);
});

/* ---------- The verdict ---------- */

test('a judged page has its word back, however it was taken away', () => {
  const back = ({ classes = [], data = {} }) => {
    const on = new Set(classes), calls = [];
    const wrap = { dataset: { ...data }, removeAttribute() {}, classList: { contains: (c) => on.has(c), remove: (c) => on.delete(c) } };
    const el = { parentNode: wrap, textContent: data.fx ? 'eltsac' : 'castle', querySelectorAll: () => [] };
    const env = { $: () => el, currentWord: 'castle', motionReduced: () => true, clearVanish: () => calls.push('clock'), stopTinyWander: () => calls.push('still'),
      renderRarityStamp: () => calls.push('stamp'), renderPromptChrome: () => calls.push('lead-in') };
    lift(APP, 'returnPromptWord', env).returnPromptWord();
    assert.equal(el.textContent, 'castle');
    assert.deepEqual([...on, ...Object.keys(wrap.dataset)], []);
    return calls;
  };
  assert.deepEqual(back({}), ['clock'], 'an ordinary page is left as it is');
  back({ classes: ['vanished'] });
  back({ data: { fx: '3' } });
  back({ classes: ['vanished'], data: { small: '1', flip: '1' } });
  assert.ok(back({ data: { tiny: '1' } }).includes('stamp'), 'the tiny word brings its stamp with it');
  // Blank Space asks whether the word was still up when they answered, so it is read first.
  const judged = liftSource(APP, 'submitAnswer');
  assert.ok(judged.indexOf('vanishAnsweredBlind = false') < judged.indexOf('returnPromptWord()'));
});

test('a word that has gone cannot be selected back into sight', () => {
  const rule = css.match(/\.word-wrap\.vanished \.word \{([^}]*)\}/)[1];
  assert.match(rule, /-webkit-user-select: none; user-select: none;/);
});
