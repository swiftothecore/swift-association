import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as util from '../js/util.js';
import * as match from '../js/match.js';
import * as config from '../js/config.js';

const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const grouped = read('../data/songs.json'), words = read('../data/words.json');
const section = (a, b) => {
  const start = app.indexOf(a), end = app.indexOf(b, start);
  assert.ok(start >= 0 && end > start, `Missing app section: ${a}`);
  return app.slice(start, end);
};

// An unreleased song is a right answer when sung, as it always was when named.
// The same slices the meter tests load, plus the levers offLimitsLyricSong reads: the page's
// title rule, the Impostor and Title...? guards, and isOffLimitsPick (lives outside the slices).
function harness() {
  const context = vm.createContext({ ...util, ...match, ...config, console,
    wordRegexCore: match.wordRegex, strict: false, effectiveStrict: () => context.strict,
    bothRuleActive: () => false, bothWords: [], currentWord: '',
    indexPlayableWords() {}, allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(),
    playableWords: [], challengeWordPools: null, albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5,
    lyricVocab: new Set(), lyricApostrophes: new Map(), currentSongs: [], roundBonusSongs: [],
    noTitle: false, effectiveNoTitle: () => context.noTitle,
    impostor: false, impostorRuleActive: () => context.impostor,
    gameType: 'normal', currentChallenge: null,
    isOffLimitsPick: (s) => context.noTitle
      && match.wordRegex(context.currentWord, context.strict).test(s.title),
  });
  vm.runInContext(section('const MIN_LYRIC_WORDS =', 'let currentMode =') +
    section('function wordRegex(', '// Marginalia warning:') +
    section('function snapshotCorpus()', '// Put Taylor') +
    section('function baseTitleOf(', '// The song a variant is') +
    section('function installCorpus(', '// These builders run synchronously') +
    section('function normLineSet(', 'const VERSE_METER ='), context);
  context.installCorpus(grouped, words);
  const setWord = (word) => {
    context.currentWord = word;
    context.currentSongs = context.validSongs(word, context.strict, context.noTitle);
    context.roundBonusSongs = context.validSongs(word, context.strict, context.noTitle, true).filter((s) => s._unreleased);
    context.resetWordCaches();
  };
  return { context, setWord };
}

const LINE = "oh it's a need it's a need";

test('a line of an unreleased song answers the page, and the gauge agrees', () => {
  const { context, setWord } = harness();
  setWord('need');
  assert.ok(!context.currentSongs.some((s) => s._unreleased), 'the page is still built without it');
  const m = context.matchLyricLine(LINE);
  assert.equal(m?.song.title, 'Need');
  assert.equal(m.tier, 'perfect');
  assert.equal(context.verseProgress(LINE), 'perfect');
  assert.equal(context.matchLyricLine("oh its a need its a nede")?.song.title, 'Need', 'with a slip in it');
  assert.equal(context.matchLyricLine('oh what a need for kettles on tuesday'), null);
});

test('a released song keeps a line it shares with an unreleased one', () => {
  const { context, setWord } = harness();
  const album = (name, title, lines) => ({ album: name, songs: [{ title, sections: [{ label: 'Verse', lines }] }] });
  context.installCorpus([
    album('Lover', 'Released', ['And the summer settles softly by the window tonight']),
    album('Unreleased', 'A Demo', ['The summer settles softly by the window']),
  ], ['summer']);
  setWord('summer');
  assert.equal(context.roundBonusSongs.length, 1);
  assert.equal(context.matchLyricLine('The summer settles softly by the window')?.song.title, 'Released');
  assert.equal(context.matchLyricLine('The summer setltes softly by the window')?.song.title, 'Released');
});

test('an unreleased song barred by its title says so instead of nothing', () => {
  const { context, setWord } = harness();
  context.noTitle = true;
  setWord('need');
  assert.equal(context.matchLyricLine(LINE), null);
  assert.equal(context.offLimitsLyricSong(LINE)?.title, 'Need');
});
