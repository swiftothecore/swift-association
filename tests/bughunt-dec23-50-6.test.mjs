// Answering a page: the sung line, the live gauge, the typed title and the verdict's count,
// each checked against the real songs and word list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as util from '../js/util.js';
import * as match from '../js/match.js';
import * as config from '../js/config.js';
import { lift } from './helpers/lift.mjs';

const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const section = (a, b) => {
  const start = app.indexOf(a), end = app.indexOf(b, start);
  assert.ok(start >= 0 && end > start, `Missing app section: ${a}`);
  return app.slice(start, end);
};

// The answer path as the page runs it, over a real catalogue (Taylor's unless one is handed in).
function harness(albums = read('../data/songs.json'), words = read('../data/words.json')) {
  const context = vm.createContext({ ...util, ...match, ...config, console,
    wordRegexCore: match.wordRegex, strict: false, effectiveStrict: () => context.strict,
    bothRuleActive: () => false, bothWords: [], currentWord: '',
    indexPlayableWords() {}, allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(),
    playableWords: [], challengeWordPools: null, albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5,
    lyricVocab: new Set(), lyricApostrophes: new Map(), currentSongs: [], roundBonusSongs: [],
  });
  vm.runInContext(section('const MIN_LYRIC_WORDS =', 'let currentMode =') +
    section('function wordRegex(', '// Marginalia warning:') +
    section('function snapshotCorpus()', '// Put Taylor') +
    section('function baseTitleOf(', '// The song a variant is') +
    section('function installCorpus(', '// These builders run synchronously') +
    section('const TYPO_MIN_TITLE', '// The line for initials that belong') +
    section('function normLineSet(', 'const VERSE_METER ='), context);
  context.installCorpus(albums, words);
  const setWord = (word) => {
    context.currentWord = word;
    context.currentSongs = context.validSongs(word, context.strict, false);
    context.resetWordCaches();
  };
  return { context, setWord };
}
const taylor = harness();

test('a real line is taken when a longer word in it holds the page word too', () => {
  const { context, setWord } = taylor;
  for (const [word, line, title] of [
    ['now', 'And tell yourself what you know now', 'Fifteen'],
    ['now', 'If I had known what I know now', 'Come Back...Be Here'],
    ['where', 'I wanna be somewhere where you are', 'Beautiful Eyes'],
  ]) {
    setWord(word);
    assert.equal(context.matchLyricLine(line)?.song.title, title, line);
    assert.equal(context.verseProgress(line), 'perfect', line);
  }
  // The word dropped into a line that never sings it, or read out of a longer word, still fails.
  setWord('now');
  assert.equal(context.matchLyricLine('And tell now yourself what you know'), null);
  setWord('home');
  assert.equal(context.matchLyricLine('When I picture my home'), null);
});

test('a whole line sung without its ad-lib is graded whole, though a longer line holds the words too', () => {
  const { context, setWord } = taylor;
  setWord('sorry');
  assert.equal(context.matchLyricLine("I'm sorry, I'm sorry, I'm sorry").tier, 'perfect');
  const read = (id) => JSON.parse(readFileSync(new URL(`../data/guests/${id}.json`, import.meta.url), 'utf8'));
  for (const [guest, word, line] of [
    ['ariana-grande', 'love', "But I love you, we'll get past this"],
    ['beyonce', 'heart', 'Rest your weary heart and relax your mind'],
  ]) {
    const g = read(guest), h = harness(g.albums, g.words);
    h.setWord(word);
    assert.equal(h.context.matchLyricLine(line).tier, 'perfect', line);
    assert.equal(h.context.verseProgress(line), 'perfect', line);
  }
});

test('the gauge reads a whole line whose word is misspelt at the rung Enter pays', () => {
  const { context, setWord } = taylor;
  for (const [word, line] of [
    ['gold', 'Once, I had an empire in a goledn age'],
    ['friend', "But you're comin' at my friedns like a missile"],
    ['light', 'Your string of lihgts are still bright to me, oh'],
  ]) {
    setWord(word);
    assert.equal(context.matchLyricLine(line).tier, 'perfect', line);
    assert.equal(context.verseProgress(line), 'perfect', line);
  }
  // A real word in the page word's place is still no more than finding the line.
  setWord('burning');
  assert.ok(!['perfect', 'verse'].includes(context.verseProgress('i once believed love would be turning red but its golden')));
});

test('a word ending in y reaches its -ly and -ness forms, as every other word does', () => {
  for (const [word, form] of [['happy', 'happiness'], ['happy', 'happily'], ['easy', 'easily'], ['lonely', 'loneliness'], ['empty', 'emptiness']]) {
    assert.ok(match.wordRegex(word, false).test(form), `${word} should take ${form}`);
    assert.deepEqual(match.indexMatches(match.buildLyricTokenIndex([form]), word, false), [0], `${word} in the index`);
    assert.ok(!match.wordRegex(word, true).test(form), 'strict takes the word alone');
  }
  assert.ok(!match.wordRegex('beauty', false).test('beautiful'));
  taylor.setWord('happy');
  assert.ok(taylor.context.currentSongs.some((s) => s.title === 'happiness'));
  assert.equal(taylor.context.matchLyricLine("There'll be happiness after you").song.title, 'happiness');
});

test('a title typed without its bracketed half still names its song', () => {
  const { context } = taylor;
  for (const [typed, title] of [["mary's song", "Mary's Song (Oh My My My)"], ['I Can Fix Him', 'I Can Fix Him (No Really I Can)'],
    ['icfh', 'I Can Fix Him (No Really I Can)'], ['i can fxi him', 'I Can Fix Him (No Really I Can)'],
    // A second pressing never takes the original's name.
    ['Karma', 'Karma'], ['State Of Grace', 'State Of Grace'], ['All Too Well', 'All Too Well']]) {
    assert.equal(context.resolveTypedTitle(typed)?.title, title, typed);
  }
  const read = (id) => JSON.parse(readFileSync(new URL(`../data/guests/${id}.json`, import.meta.url), 'utf8'));
  const beyonce = read('beyonce'), ariana = read('ariana-grande');
  assert.equal(harness(beyonce.albums, beyonce.words).context.resolveTypedTitle('single ladies')?.title, 'Single Ladies (Put a Ring on It)');
  // Ariana has a song called Intro and two more that open on the word: the plain one keeps it.
  assert.equal(harness(ariana.albums, ariana.words).context.resolveTypedTitle('intro')?.title, 'Intro');
});

test('a page that bars title songs does not claim its count is every song that sings the word', () => {
  const { context, setWord } = taylor;
  // Enough of the verdict to read the count label it prints on a page that ran out.
  const label = (word, noTitle) => {
    setWord(word);
    const valid = context.validSongs(word, false, noTitle);
    const fb = { innerHTML: '', querySelector: () => null };
    const env = {
      $: (id) => (id === 'feedback' ? fb : { value: '', addEventListener() {} }),
      currentWord: word, currentSongs: valid, currentLyricSongs: valid, currentMode: { examples: 2 },
      settings: { showExamples: true }, currentChallenge: null, roundNamed: [], hintTier: 0,
      multiRuleActive: () => false, bothRuleActive: () => false, tapGridActive: () => false, commonRuleActive: () => false,
      waveVerdictActive: () => true, wordRegex: (w) => match.wordRegex(w, false), effectiveStrict: () => false,
      songsContainingWord: (w, s) => context.songsContainingWord(w, s),
      soCloseLine: () => null, halfWrittenTitle: () => null, deepCutRevealSong: () => null, revealedHintSong: () => null, rankByProximity: (l) => l,
      isAlbumAnswer: () => true, oneVersionEach: (l) => [...new Set(l.map((s) => s._family || s))],
      songCount: (l) => new Set(l.map((s) => s._family || s)).size, countWord: String, lyricCard: () => '',
      moreSongsBlock: () => '', isNotFound: () => false, escapeHtml: (t) => t, censor: (t) => t, resetLyricReveals() {},
      verdictMarkup: (head, help) => head + help, verdictMark: () => '', verdictWord: () => '', siblingClause: () => '',
      waveProof: () => '', pageWave: () => null, turnSlip: () => '', verdictNextLabel: () => '', fillCountDots() {}, playSound() {},
    };
    lift('../../js/app.js', app.includes('function pageLeavesSongsOut(') ? ['showWrongFeedback', 'pageLeavesSongsOut'] : ['showWrongFeedback'], env)
      .showWrongFeedback(null, true);
    return fb.innerHTML.replace(/<[^>]+>/g, '').trim();
  };
  assert.match(label('fearless', false), /songs? sings? it$/);
  assert.match(label('fearless', true), /songs? fits? the page$/);
  // A word in nobody's title is counted in full either way.
  assert.match(label('advice', true), /songs? sings? it$/);
});

test('the gauge reads a whole short line off the song Enter credits it to', () => {
  const { context, setWord } = taylor;
  for (const [word, line] of [['end', 'The end'], ['hope', 'I hope'], ['run', 'Can run']]) {
    setWord(word);
    assert.equal(context.matchLyricLine(line)?.tier, 'good', line);
    assert.equal(context.verseProgress(line), 'good', line);
  }
  // Two words that are nobody's whole line are still only a fragment.
  setWord('love');
  assert.notEqual(context.verseProgress('love would'), 'good');
});
