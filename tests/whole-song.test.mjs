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
    wordRegexCore: match.wordRegex, strict: true, effectiveStrict: () => context.strict,
    bothRuleActive: () => context.bothWords.length > 0, bothWords: [], currentWord: '',
    indexPlayableWords() {}, allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(),
    playableWords: [], challengeWordPools: null, albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5,
    lyricVocab: new Set(), lyricApostrophes: new Map(), currentSongs: [], roundBonusSongs: [], gameType: 'classic', verseRuleActive: () => false,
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


const h = harness(), { context: c } = h;
const find = (title) => c.allSongs.find((s) => s.title === title);
const flat = (s) => s.lyrics.replace(/\s+/g, ' ').trim();
const slip = (text, every) => text.split(' ').map((w, i) => ((i + 1) % every === 0 && w.length > 3 ? 'zq' + w : w)).join(' ');
const drop = (text, every) => text.split(' ').filter((_, i) => (i + 1) % every).join(' ');
const whole = (text, s) => c.sungWholeSong(c.normalizeSungPhrase(text), s);

test('a whole song counts, with or without its ad-libs, and with one word in twenty wrong', () => {
  h.setWord('name');
  const s = find('Blank Space');
  assert.equal(whole(flat(s), s), true);
  assert.equal(whole(util.stripLyricBrackets(s.lyrics), s), true);
  assert.equal(whole(drop(flat(s), 30), s), true);
  assert.equal(whole(slip(flat(s), 30), s), true);
});

test('most of a song, a song with too much wrong, and another song are not the whole of it', () => {
  h.setWord('name');
  const s = find('Blank Space'), words = flat(s).split(' ');
  assert.equal(whole(words.slice(0, -60).join(' '), s), false);
  assert.equal(whole(words.slice(60).join(' '), s), false);
  assert.equal(whole(drop(flat(s), 8), s), false);
  assert.equal(whole([...words].reverse().join(' '), s), false, 'the right words in the wrong order');
  assert.equal(whole(flat(s), find('Style')), false);
});

test('a song can be written out as it stands, and the two short carols are under the floor', () => {
  h.setWord('love');
  const short = [];
  const some = c.allSongs.filter((s, i) => i % 12 === 0 || s.lyrics.split(/\s+/).length < 170);
  for (const s of some) if (!whole(flat(s), s)) short.push(s.title);
  assert.deepEqual(short.sort(), ['Silent Night', 'White Christmas']);
});

test('a whole song with slips in it is matched without holding the page', () => {
  h.setWord('love');   // the word most songs sing
  const s = find('Blank Space');
  const from = performance.now();
  const m = c.markSungLine(c.matchLyricLine(slip(flat(s), 40)));
  const took = performance.now() - from;
  assert.equal(m?.song.title, 'Blank Space');
  assert.ok(took < 3000, `took ${Math.round(took)}ms, where it was over ten seconds`);
});

test('nearestLines finds the run a full comparison finds, first of equals, wherever it starts looking', () => {
  const plain = (a, b) => {
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = row;
    }
    return prev[b.length];
  };
  const slow = (phrase, lines) => {
    let best = null;
    for (let i = 0; i < lines.length; i++) for (let j = i, run = ''; lines[i] && j < lines.length; j++) {
      if (!lines[j]) continue;
      run = run ? run + ' ' + lines[j] : lines[j];
      const sim = 1 - plain(phrase, run) / Math.max(phrase.length, run.length);
      if (!best || sim > best.sim) best = { from: i, to: j, sim };
      if (run.length > phrase.length * 2) break;
    }
    return best;
  };
  const rng = util.mulberry32(13), pick = (n) => Math.floor(rng() * n);
  const text = (n) => Array.from({ length: n }, () => 'ab c'[pick(4)]).join('').trim();
  assert.equal(util.levenshtein(['a', 'b', 'c'], ['a', 'c']), 1, 'lists of words too');
  for (let i = 0; i < 1500; i++) {
    const lines = Array.from({ length: pick(7) }, () => text(pick(8))), phrase = text(1 + pick(16)) || 'a';
    const want = slow(phrase, lines);
    for (const guess of [-1, 0, 3, 6]) assert.deepEqual(util.nearestLines(phrase, lines, guess), want, JSON.stringify([phrase, lines, guess]));
  }
});

test('a long answer is cut to four lines that sing the word, and a short one is left alone', () => {
  const rows = (n, at) => Array.from({ length: n }, (_, i) => (i === at ? 'i sing love here' : `row ${i}`)).join('\n');
  c.currentWord = 'love';
  assert.deepEqual({ ...c.shownSpan(rows(8, 7)) }, { line: rows(8, 7), left: 0 });
  assert.equal(c.shownSpan(null).left, 0);
  for (const at of [0, 3, 4, 20, 39]) {
    const cut = c.shownSpan(rows(40, at));
    assert.equal(cut.left, 36);
    assert.equal(cut.line.split('\n').length, 4);
    assert.match(cut.line, /love/);
  }
  assert.match(c.spanRestNote(36, true), /all 40 lines/);
  assert.match(c.spanRestNote(36), /and 36 more lines/);
});

test('the clock is read as of the moment the answer came in, before it is looked up', () => {
  const submit = section('function submitAnswer(', '\nfunction ');
  assert.ok(submit.indexOf('const answerAt = performance.now()') < submit.indexOf('matchLyricLine('));
  assert.match(submit, /answerClockLeft = clockRemaining\(answerAt\)/);
});

test('the charm is secret, and a pasted song does not earn it', () => {
  const a = config.ACHIEVEMENTS.find((x) => x.id === 'write-out-a-whole-song');
  assert.equal(a.secret, true);
  assert.match(app, /fullSong && !answerPasted\) unlock\("write-out-a-whole-song"\)/);
});
