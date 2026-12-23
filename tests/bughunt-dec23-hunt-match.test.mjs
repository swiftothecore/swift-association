import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as util from '../js/util.js';
import * as match from '../js/match.js';
import * as config from '../js/config.js';
import { lift } from './helpers/lift.mjs';

const APP = '../../js/app.js';
const app = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const section = (a, b) => {
  const start = app.indexOf(a), end = app.indexOf(b, start);
  assert.ok(start >= 0 && end > start, `Missing app section: ${a}`);
  return app.slice(start, end);
};

// The real matcher, title index, suggestion list and sung-line path over a real catalogue.
function catalogue(guest) {
  const context = vm.createContext({ ...util, ...match, ...config, console,
    wordRegexCore: match.wordRegex, strict: false, effectiveStrict: () => context.strict,
    bothRuleActive: () => false, bothWords: [], currentWord: '',
    indexPlayableWords() {}, allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(),
    playableWords: [], challengeWordPools: null, albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5,
    lyricVocab: new Set(), lyricApostrophes: new Map(), currentSongs: [], roundBonusSongs: [],
    effectiveNoTitle: () => false, impostorRuleActive: () => false, gameType: 'normal', currentChallenge: null, focusAlbum: null,
    effectiveDropdown: () => true, promptWordLegible: () => true, isGiveawayPick: () => false, isOffLimitsPick: () => false });
  vm.runInContext(section('const MIN_LYRIC_WORDS =', 'let currentMode =') +
    section('function wordRegex(', '// Marginalia warning:') +
    section('function snapshotCorpus()', '// Put Taylor') +
    section('function baseTitleOf(', '// The song a variant is') +
    section('function installCorpus(', '// These builders run synchronously') +
    section('function roundAcceptsSong(', "/* This page's unreleased") +
    section('const sameSong', 'function fitsPageWord') +
    section('function titleWordCount(', 'function updateDropdown()') +
    section('function normLineSet(', 'const VERSE_METER ='), context);
  const file = guest ? read(`../data/guests/${guest}.json`) : null;
  if (file) context.installCorpus(file.albums, file.words, { aliases: false, artist: file.name });
  else context.installCorpus(read('../data/songs.json'), read('../data/words.json'), { aliases: true });
  context.page = (word) => {
    context.currentWord = word;
    context.currentSongs = context.validSongs(word, context.strict, false);
    context.resetWordCaches();
    return context.currentSongs.map((s) => s.title);
  };
  // What a typed title comes to with the list shut, and what the open list puts on top.
  context.named = (text) => context.resolveTypedTitle(text)?.title;
  context.listed = (text) => context.rankMatches(text)[0]?.title;
  return context;
}
const taylor = catalogue();

test('a number word is sung by the songs whose lyrics print it in digits', () => {
  for (const strict of [false, true]) {
    taylor.strict = strict;
    const two = taylor.page('two');
    for (const title of ['Breathe', 'Enchanted', 'I Wish You Would', 'The Way I Loved You', 'Mine']) assert.ok(two.includes(title), `${title} sings "2 AM"`);
    assert.equal(taylor.matchLyricLine("it's 2 am feeling like i just lost a friend")?.song.title, 'Breathe');
    assert.equal(taylor.matchLyricLine('and i remember that fight 2:30 am')?.song.title, 'Mine');
    assert.match(match.highlightWord("It's 2 AM in your car", 'two', strict), /<mark>2<\/mark> AM/);
    assert.ok(taylor.page('four').includes('Better Man'), '"4AM", run together');
    for (const [word, line] of [['four', 'born on the 4th of July'], ['four', 'a crowded street in 1944'], ['five', "I'm in a G5"], ['two', 'catch-22']])
      assert.ok(!match.wordRegex(word, strict).test(line), `${line} does not sing ${word}`);
  }
  taylor.strict = false;
});

test('a word the sheets spell two ways is one word', () => {
  for (const strict of [false, true]) {
    taylor.strict = strict;
    assert.ok(taylor.page('whiskey').includes('Gorgeous'), '"Whisky on ice, Sunset and Vine"');
    for (const line of ['whiskey on ice sunset and vine', 'whisky on ice sunset and vine']) assert.equal(taylor.matchLyricLine(line)?.song.title, 'Gorgeous');
    assert.ok(taylor.page('gray').includes('coney island'));
    assert.ok(taylor.page('mama').includes('Christmases When You Were Mine'));
    assert.match(match.highlightWord('Whisky on ice', 'whiskey', strict), /<mark>Whisky<\/mark>/);
  }
  taylor.strict = false;
  // The quick index and the regex it stands in for still name the same songs.
  const texts = taylor.allSongs.map((s) => s.lyrics), index = match.buildLyricTokenIndex(texts);
  for (const word of ['two', 'four', 'fifty', 'gray', 'whiskey', 'mama', 'okay']) for (const strict of [false, true]) {
    const rx = match.wordRegex(word, strict);
    assert.deepEqual(match.indexMatches(index, word, strict), texts.flatMap((t, i) => rx.test(t) ? [i] : []));
  }
});
