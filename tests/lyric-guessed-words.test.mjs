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

function harness(albums = grouped, terms = words) {
  const context = vm.createContext({ ...util, ...match, ...config, console,
    wordRegexCore: match.wordRegex, strict: false, effectiveStrict: () => context.strict,
    bothRuleActive: () => context.bothWords.length > 0, bothWords: [], currentWord: '',
    indexPlayableWords() {}, allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(),
    playableWords: [], challengeWordPools: null, albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5,
    lyricVocab: new Set(), lyricApostrophes: new Map(), currentSongs: [], roundBonusSongs: [],
  });
  vm.runInContext(section('const MIN_LYRIC_WORDS =', 'let currentMode =') +
    section('function wordRegex(', '// Marginalia warning:') +
    section('function snapshotCorpus()', '// Put Taylor') +
    section('function baseTitleOf(', '// The song a variant is') +
    section('function installCorpus(', '// These builders run synchronously') +
    section('function normLineSet(', 'const VERSE_METER ='), context);
  context.installCorpus(albums, terms);
  const setWord = (word) => {
    context.currentWord = word;
    context.currentSongs = context.allSongs.filter((s) => match.wordRegex(word, context.strict).test(s.lyrics));
    context.resetWordCaches();
  };
  return { context, setWord };
}

const h = harness();
const judge = (word, typed) => { h.setWord(word); return h.context.matchLyricLine(typed); };

test('the word with any small words round it is not a line', () => {
  for (const [word, typed] of [
    ['house', 'my house is a'], ['house', 'my house is the'], ['house', 'my house and i'], ['house', 'the house is a'],
    ['guilty', 'i was guilty is my'], ['invitation', 'it was that invitation'], ['school', 'a it school and to'],
  ]) assert.equal(judge(word, typed), null, typed);
});

test('the same line badly spelt still is', () => {
  for (const typed of ['drivinh ot my house', 'driving ot my huose', 'drivng to my hosue', 'my house in thr middle', 'my huose in teh middle'])
    assert.equal(judge('house', typed)?.song.title, 'You Belong With Me', typed);
});

test('a small word left out or misremembered is forgiven once four are right', () => {
  for (const typed of ['driving my house in', 'driving to my house in a middle', 'my house in the middle of a night'])
    assert.equal(judge('house', typed)?.song.title, 'You Belong With Me', typed);
});

test('word for word is never asked twice', () => {
  assert.equal(judge('house', 'my house in the').fuzzy, false);
});
