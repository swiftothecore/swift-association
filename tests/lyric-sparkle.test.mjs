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

// The sparkle for finishing a real lyric line: when it goes off, when it doesn't, and how often.
function harness(albums = grouped, terms = words) {
  const context = vm.createContext({ ...util, ...match, ...config, console,
    wordRegexCore: match.wordRegex, strict: true, effectiveStrict: () => context.strict,
    bothRuleActive: () => context.bothWords.length > 0, bothWords: [], currentWord: '',
    indexPlayableWords() {}, allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(),
    playableWords: [], challengeWordPools: null, albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5,
    blueUsedThisRound: false, triggerBlueWash() {}, impostor: false, hintTier: 0, lyricEggLines: new Set(), sparkles: 0,
    impostorRuleActive: () => context.impostor, lyricSparkle: () => { context.sparkles++; },
    lyricVocab: new Set(), lyricApostrophes: new Map(), currentSongs: [], roundBonusSongs: [],
  });
  vm.runInContext(section('const MIN_LYRIC_WORDS =', 'let currentMode =') +
    section('function wordRegex(', '// Marginalia warning:') +
    section('function snapshotCorpus()', '// Put Taylor') +
    section('function baseTitleOf(', '// The song a variant is') +
    section('function installCorpus(', '// These builders run synchronously') +
    section('function normLineSet(', 'const VERSE_METER =') +
      section('function handleTypingEggs(', '// Where the typed words stop'), context);
  context.installCorpus(albums, terms);
  const setWord = (word, songs) => {
    context.currentWord = word;
    context.currentSongs = songs || context.allSongs.filter((s) => match.wordRegex(word, context.strict).test(s.lyrics));
    context.resetWordCaches();
  };
  return { context, setWord,
  };
}


const made = [
  { title: 'One', lyrics: 'The summer returns to our garden\nAnd paper lanterns hang above us\nI know' },
  { title: 'Two', lyrics: 'Paper boats along the river\nPaper boats along the river bend tonight' },
];
function page(songs = made) {
  const h = harness([{ album: 'test', songs }], ['summer']);
  h.setWord('summer');
  const c = h.context;
  // Type a line a letter at a time and report how much was on the page at each sparkle.
  c.type = (text, from = 0) => {
    const at = [];
    for (let i = from + 1; i <= text.length; i++) {
      const before = c.sparkles;
      c.handleTypingEggs(text.slice(0, i));
      if (c.sparkles > before) at.push(text.slice(0, i));
    }
    return at;
  };
  return c;
}

test('it waits for the end of the line, and each line gets its own', () => {
  const c = page(), one = 'The summer returns to our garden', two = one + ' and paper lanterns hang above us';
  assert.deepEqual(c.type(two), [one, two]);
});

test('a line started halfway, a tiny whole line and an unfinished one stay quiet', () => {
  const c = page();
  for (const text of ['returns to our garden', 'I know', 'The summer returns to our']) assert.deepEqual(c.type(text), []);
});

test('fixing a typo does not set the same line off again, and a new page does', () => {
  const c = page(), line = 'The summer returns to our garden';
  assert.equal(c.type(line).length, 1);
  c.handleTypingEggs(line + ' zq');
  c.handleTypingEggs(line);
  c.handleTypingEggs('');
  assert.equal(c.type(line).length, 0);
  c.lyricEggLines = new Set();
  assert.equal(c.type(line).length, 1);
});

test('a line that carries on from one already sparkled is the same line', () => {
  const c = page();
  assert.deepEqual(c.type('Paper boats along the river bend tonight'), ['Paper boats along the river']);
});

test('Impostor and the last hint keep it quiet', () => {
  const c = page(), line = 'The summer returns to our garden';
  c.impostor = true;
  assert.deepEqual(c.type(line), []);
  c.impostor = false; c.hintTier = 3;
  assert.deepEqual(c.type(line), []);
  c.hintTier = 2;
  assert.equal(c.type(line).length, 1);
});

test('across the real catalogue a line sparkles at most once, and nearly always at its end', () => {
  const c = page(grouped.flatMap((a) => a.songs));
  const lines = [...new Set(c.allSongs.flatMap((s) => s.lyrics.split('\n')))].filter((l) => l && c.sungPhraseLongEnough(util.normalizeLyric(l)));
  let checked = 0, atEnd = 0;
  const twice = [];
  for (let i = 0; i < lines.length; i += 29) {
    c.lyricEggLines = new Set();
    const at = c.type(lines[i]);
    if (at.length !== 1) twice.push([at.length, lines[i]]);
    checked++;
    if (util.normalizeLyric(at[0] || '') === util.normalizeLyric(lines[i])) atEnd++;
  }
  assert.deepEqual(twice, []);
  assert.ok(checked > 200);
  assert.ok(atEnd / checked > 0.8, `${atEnd} of ${checked}`);
});
