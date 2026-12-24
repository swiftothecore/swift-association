import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as util from '../js/util.js';
import * as match from '../js/match.js';
import * as config from '../js/config.js';
import { referenceTypoFragments } from './helpers/lyric-typo-reference.mjs';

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
    wordRegexCore: match.wordRegex, strict: true, effectiveStrict: () => context.strict,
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
  const setWord = (word, songs) => {
    context.currentWord = word;
    context.currentSongs = songs || context.allSongs.filter((s) => match.wordRegex(word, context.strict).test(s.lyrics));
    context.resetWordCaches();
  };
  return { context, setWord,
    sings: (text) => context.phraseSingsPromptWord(context.normalizeSungPhrase(text), text),
    near: (text) => context.nearMissPromptWord(context.normalizeSungPhrase(text), text),
  };
}

const line = 'The summer returns to our garden';
function summerHarness(extra = []) {
  const h = harness([{ album: 'test', songs: [{ title: 'A notebook song', lyrics: line }, ...extra] }], ['summer']);
  h.setWord('summer');
  return h;
}

test('prepared typo searches preserve all catalogue hits after reuse and an abandoned first hit', (t) => {
  const h = harness();
  let checked = 0;
  const compare = (np, readings) => {
    const query = h.context.prepareTypoLyricQuery(np);
    for (const lyrics of readings) {
      const expected = [...referenceTypoFragments(np, lyrics, h.context.lyricTokenTypoApart)];
      // A title probe can stop at its first hit. The next sheet must still start at zero.
      if (expected.length) assert.equal(JSON.stringify(h.context.typoLyricFragments(query, lyrics).next().value), JSON.stringify(expected[0]));
      const actual = [...h.context.typoLyricFragments(query, lyrics)];
      assert.equal(JSON.stringify(actual), JSON.stringify(expected), np);
      checked++;
    }
  };
  const songs = h.context.allSongs;
  songs.forEach((song, i) => {
    const raw = song.lyrics.split('\n').find((line) => util.normalizeLyric(line).split(' ').length >= 4);
    if (!raw) return;
    const tokens = util.normalizeLyric(raw).split(' ').slice(0, 10);
    const at = tokens.findIndex((word) => word.length >= 4);
    if (at < 0) return;
    const word = tokens[at];
    for (const changed of [word, word.slice(0, 2) + 'x' + word.slice(2),
      word.slice(0, 1) + word.slice(2), word.slice(0, 2) + 'x' + word.slice(3),
      word[1] + word[0] + word.slice(2)]) {
      const typed = [...tokens]; typed[at] = changed;
      compare(typed.join(' '), [song._normTitleLyric, songs[(i + 1) % songs.length]._normLyrics,
        song._normLyrics, song._normLyricsBare, song._normLyrics]);
    }
  });
  compare('summer retruns summer', ['summer returns summer returns summer', 'summer returns summer']);
  compare('the summer retruns to our gard', ['the summer returns to our garden', 'nothing here']);
  compare('a? sumemr [garden]', ['a? summer [garden]', 'a summer garden']);
  for (const line of ['the summer returns to our garden in moonlight',
    'café déjà vu a thousand nights beside you', 'the summer is dancing in our garden']) {
    const tokens = util.normalizeLyric(line).split(' ');
    tokens.forEach((word, i) => {
      const typed = [...tokens]; typed[i] = word.slice(0, 1) + 'x' + word.slice(1);
      compare(typed.join(' '), [tokens.join(' '), tokens.join(' ') + ' ' + tokens.join(' ')]);
      typed[typed.length - 1] = typed.at(-1).slice(0, -1);
      compare(typed.join(' '), [tokens.join(' ')]);
    });
  }
  assert.ok(checked > 6000);
  t.diagnostic(`Compared ${checked} phrase/sheet readings with the unprepared search`);
});

test('phrase preparation leaves the live meter identical throughout typed lines and verses', (t) => {
  const prepared = harness(), original = harness();
  original.context.prepareTypoLyricQuery = (np) => np;
  original.context.typoLyricFragments = (np, lyrics) => referenceTypoFragments(np, lyrics, original.context.lyricTokenTypoApart);
  const verdict = (h, text) => {
    const result = h.context.matchLyricLine(text);
    return result && { ...result, song: [result.song.album, result.song.title] };
  };
  let checked = 0;
  for (const [word, text] of [
    ['love', 'I love you aint that the wrst thing you ever heard'],
    ['young', 'We were both young when I first saw you I close my eyes and the flashbak starts Im standing there On a balcony in summer air'],
    ['summer', 'The lantern flikcers softly beside the garden in summer'],
    ['well', 'I remember it all too wlel'],
    ['love', 'this is a line that does not exist anywhere in the songs'],
  ]) {
    for (const h of [prepared, original]) { h.context.strict = false; h.setWord(word); }
    for (let i = 1; i <= text.length; i++) {
      const typed = text.slice(0, i);
      assert.equal(prepared.context.verseProgress(typed), original.context.verseProgress(typed), `${word}: ${typed}`);
      checked++;
    }
    assert.equal(JSON.stringify(verdict(prepared, text)), JSON.stringify(verdict(original, text)));
  }
  t.diagnostic(`Compared ${checked} consecutive meter states with the unprepared search`);
});

test('the meter preserves full-line rewards for one insertion, deletion, substitution or swap', () => {
  const h = summerHarness();
  for (const typed of [
    'The summer retturns to our garden', 'The summer retuns to our garden',
    'The summer retxrns to our garden', 'The summer retruns to our garden',
    'Teh summer returns to our garden', 'The summer returns to our gardne',
    'The summre returns to our garden',
  ]) {
    assert.equal(h.context.verseProgress(typed), 'perfect', typed);
    assert.equal(h.context.matchLyricLine(typed)?.tier, 'perfect', typed);
  }
});

test('a typo before the word lands retains finding the line and cannot promise a full-line reward', () => {
  const h = harness([{ album: 'test', songs: [{ title: 'Notebook',
    lyrics: 'The lantern flickers softly beside the garden in summer',
  }] }], ['summer']);
  h.setWord('summer');
  assert.equal(h.context.verseProgress('The lantern flikcers softly beside'), 'good');
  const typed = 'The lantern flikcers softly beside the garden in';
  assert.equal(h.context.verseProgress(typed), 'good');
  assert.equal(h.context.matchLyricLine(typed), null);
});

test('a misspelled prompt cannot turn a different real word into the required word', () => {
  const h = harness([{ album: 'test', songs: [
    { title: 'Notebook', lyrics: 'The right answer waits beside the garden' },
    { title: 'Elsewhere', lyrics: 'The night arrives' },
  ] }], ['right']);
  h.setWord('right');
  const typed = 'The night answer waits beside the garden';
  assert.equal(h.context.verseProgress(typed), 'good');
  assert.equal(h.context.matchLyricLine(typed), null);
});

test('correct and misspelled titles and title prefixes remain dark, including invalid songs', () => {
  const h = summerHarness([
    { title: 'The Summer Returns Tonight', lyrics: 'The summer returns tonight in the garden' },
    { title: 'The Winter Returns Tonight', lyrics: 'The snow arrives tonight' },
  ]);
  for (const typed of ['The Summer Returns Tonight', 'The Summer Retunrs Tonight',
    'The Summer Retunrs Ton', 'The Winter Retunrs Tonight']) {
    assert.equal(h.context.verseProgress(typed), null, typed);
  }
  assert.notEqual(h.context.verseProgress('The summer retunrs tonight in the garden'), null);
});

test('short guesses, invented phrases and multiple mistakes get no new confirmation', () => {
  const h = summerHarness();
  for (const typed of ['Teh summer', 'The summer invents a spaceship',
    'Teh summer retunrs to our garden', 'The summer reckons to our garden']) {
    assert.equal(h.context.verseProgress(typed), null, typed);
  }
  const tiny = harness([{ album: 'test', songs: [{ title: 'Notebook', lyrics: 'summer returns' }] }], ['summer']);
  tiny.setWord('summer');
  assert.equal(tiny.context.verseProgress('summer returns'), 'good');
  assert.equal(tiny.context.verseProgress('summer retunrs'), null);
});

test('typo matching stays near the prompt and is rebuilt safely across corpus swaps', () => {
  const h = summerHarness([{ title: 'Far away',
    lyrics: 'summer\n' + 'quiet '.repeat(25) + '\nThe lantern flickers beside the garden',
  }]);
  assert.equal(h.context.verseProgress('The lantern flikcers beside the garden'), null);
  const saved = h.context.snapshotCorpus();
  h.context.installCorpus([{ album: 'guest', songs: [{ title: 'Guest notebook',
    lyrics: 'The summer settles beside the window',
  }] }], ['summer']);
  h.setWord('summer');
  assert.equal(h.context.verseProgress('The summer setltes beside the window'), 'perfect');
  assert.equal(h.context.verseProgress('The summer retruns to our garden'), null);
  h.context.applyCorpus(saved);
  h.setWord('summer');
  assert.equal(h.context.verseProgress('The summer retruns to our garden'), 'perfect');
});

test('a typo in a recalled verse preserves its earned reward', () => {
  const lyrics = ['The summer returns to our garden', 'A lantern flickers softly nearby',
    'We watch the distant mountains shimmer', 'And carry all our stories home'].join('\n');
  const h = harness([{ album: 'test', songs: [{ title: 'Notebook', lyrics }] }], ['summer']);
  h.setWord('summer');
  const typed = lyrics.replace('distant', 'distnat');
  assert.equal(h.context.verseProgress(typed), 'verse');
  assert.equal(h.context.matchLyricLine(typed)?.tier, 'verse');
});

test('real catalogue typo feedback cannot promise more than the submitted answer earns', (t) => {
  const h = harness();
  let checked = 0;
  const rank = { fragment: 0, good: 1, perfect: 2, verse: 3, base: 0 };
  for (const word of ['garden', 'summer', 'touch', 'street', 'sand', 'love']) {
    h.setWord(word);
    for (const song of h.context.currentSongs.slice(0, 8)) {
      const raw = song.lyrics.split('\n').find((l) => match.wordRegex(word, true).test(l) &&
        util.normalizeLyric(l).split(' ').length >= 4);
      if (!raw) continue;
      const normalized = util.normalizeLyric(raw);
      if (h.context.isTitleFragment(normalized)) continue;
      const tokens = normalized.split(' ');
      const index = tokens.findIndex((w) => w.length >= 4 && w !== word);
      if (index < 0) continue;
      tokens[index] = tokens[index].slice(0, 2) + 'x' + tokens[index].slice(2);
      const typed = tokens.join(' ');
      const tier = h.context.verseProgress(typed);
      const verdict = h.context.matchLyricLine(typed);
      assert.ok(tier, `${word}: ${typed}`);
      assert.ok(verdict, `${word}: ${typed}`);
      assert.ok(rank[tier] <= rank[verdict.tier], `${word}: ${typed}`);
      checked++;
    }
  }
  t.diagnostic(`Checked ${checked} real lyric/song pairs`);
  assert.ok(checked >= 30);
});

test('a slip in an ing ending is still one slip after lyric normalization', () => {
  const h = harness([{ album: 'test', songs: [{ title: 'Notebook',
    lyrics: 'The summer is dancing in our garden',
  }] }], ['summer']);
  h.setWord('summer');
  for (const word of ['dancimg', 'dancign', 'dancingg', 'dancng']) {
    const typed = `The summer is ${word} in our garden`;
    assert.equal(h.context.verseProgress(typed), 'perfect', typed);
    assert.equal(h.context.matchLyricLine(typed)?.tier, 'perfect', typed);
  }
  assert.equal(h.context.lyricTokenTypoApart('sing', 'sin'), true); // the ordinary one-edit rule
  assert.equal(h.context.lyricTokenTypoApart('sign', 'sin'), true); // likewise a one-letter insertion
  assert.equal(h.context.lyricTokenTypoApart('simg', 'sin'), false); // no invented g-drop bridge
});

// Typing a verse out with one slip near the start used to send every keystroke through the
// typo fallback at full price: a title scan, then a Levenshtein per line window of the song.
// By the eighth line of Love Story that was a third of a second per key.
test('a long typed verse with an early slip stays cheap on every keystroke', () => {
  const h = harness();
  h.context.strict = false;
  h.setWord('young');
  const typed = ['We were both young when I first saw you', 'I close my eyes and the flashbak starts',
    "I'm standing there", 'On a balcony in summer air', 'See the lights, see the party, the ball gowns',
    'See you make your way through the crowd', 'And say, "Hello"', 'Little did I know'].join(' ');
  [...h.context.lyricApostrophes];   // built while the notebook sits idle, before anybody types
  let worst = 0, last;
  for (let i = 1; i <= typed.length; i++) {
    const start = performance.now();
    last = h.context.verseProgress(typed.slice(0, i));
    worst = Math.max(worst, performance.now() - start);
  }
  assert.equal(last, 'verse');
  assert.ok(worst < 80, `slowest keystroke took ${worst.toFixed(1)}ms`);
});

// The line recovery skips windows whose length alone rules them out. Held against the
// unpruned original over real songs, so the skip can never change which lines are shown.
test('pruned fuzzy line recovery picks the same span as the full search', () => {
  const h = harness();
  const full = (song, normPhrase) => {
    const rawLines = song.lyrics.split('\n').map((l) => l.trim()).filter(Boolean);
    let best = null;
    for (let i = 0; i < rawLines.length; i++) {
      const windowRaw = [];
      let windowNorm = '';
      for (let j = i; j < rawLines.length; j++) {
        const norm = h.context.normalizeLyric(rawLines[j]);
        if (!norm) continue;
        windowRaw.push(rawLines[j]);
        windowNorm = windowNorm ? windowNorm + ' ' + norm : norm;
        const sim = 1 - util.levenshtein(normPhrase, windowNorm) / Math.max(normPhrase.length, windowNorm.length);
        if (!best || sim > best.sim) best = { sim, text: windowRaw.join('\n'), lines: windowRaw.length };
        if (windowNorm.length > normPhrase.length * 2) break;
      }
    }
    return best ? { text: best.text, lines: best.lines } : { text: rawLines[0] || '', lines: 1 };
  };
  const rng = util.mulberry32(13);
  const songs = h.context.allSongs.filter((_, i) => i % 9 === 0);
  for (const song of songs) {
    const words = song._normLyrics.split(' ');
    for (let n = 0; n < 4; n++) {
      const at = Math.floor(rng() * words.length), len = 3 + Math.floor(rng() * 40);
      const phrase = words.slice(at, at + len).map((w) => (rng() < 0.15 ? w.slice(1) || w : w)).join(' ');
      assert.equal(JSON.stringify(h.context.recoverFuzzyLine(song, phrase)), JSON.stringify(full(song, phrase)), `${song.title}: ${phrase}`);
    }
  }
});
