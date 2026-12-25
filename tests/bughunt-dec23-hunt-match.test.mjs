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
    effectiveDropdown: () => true, promptWordLegible: () => true, isGiveawayPick: () => false, barredTag: () => '', isOffLimitsPick: () => false });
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

test('a sung number counts in letters or in digits, whichever the sheet prints', () => {
  const sings = (word, line) => { taylor.page(word); const m = taylor.matchLyricLine(line); return m && `${m.song.title}, ${m.tier}, ${taylor.verseProgress(line)}`; };
  assert.equal(sings('fifteen', "'cause when you're 15 and somebody tells you they love you"), 'Fifteen, perfect, perfect');
  assert.equal(sings('fifteen', "and when you're 15"), "Fifteen, good, good");
  assert.equal(sings('feeling', "but i'm feeling 22"), '22, perfect, perfect');
  assert.equal(sings('two', "it's two am feeling like i just lost a friend"), 'Breathe, perfect, perfect');
  assert.equal(sings('three', 'strike the band up 1 2 3'), 'ME!, perfect, perfect');
  assert.equal(sings('fifteen', 'when 15 kettles boil on a tuesday'), null, 'a number is still only a line when it is one');
});

test('a title with a number in it answers to the figure and to the word', () => {
  const both = (book, typed, title) => { assert.equal(book.named(typed), title, `typed: ${typed}`); assert.equal(book.listed(typed), title, `listed: ${typed}`); };
  for (const [typed, title] of [['15', 'Fifteen'], ['7', 'seven'], ['death by 1000 cuts', 'Death By A Thousand Cuts'], ['Death by a 1,000 cuts', 'Death By A Thousand Cuts'],
    ['2 is better than 1', 'Two Is Better Than One'], ['twenty two', '22'], ['the one', 'the 1'], ['the lucky one', 'The Lucky One']]) both(taylor, typed, title);
  assert.equal(taylor.listed('fifteen'), 'Fifteen');
  const ariana = catalogue('ariana-grande'), olivia = catalogue('olivia-rodrigo'), miley = catalogue('miley-cyrus'), beyonce = catalogue('beyonce');
  both(ariana, 'seven rings', '7 rings');
  both(ariana, 'thirty four plus thirty five', '34+35');
  both(ariana, '6:30', 'six thirty');
  both(olivia, 'one step forward three steps back', '1 step forward, 3 steps back');
  both(miley, 'seven things', '7 Things');
  both(beyonce, 'sixteen carriages', '16 CARRIAGES');
  assert.equal(ariana.listed('seven ri'), '7 rings', 'and half typed');
  // Nothing that named a song before names another one now.
  for (const book of [taylor, ariana, olivia, miley, beyonce]) for (const s of book.allSongs) assert.equal(normalizeKey(book.named(s.title)), normalizeKey(s.title));
});
function normalizeKey(title) { return util.normalizeTitle(title || ''); }

test('a title in text-speak answers to the words written out', () => {
  const ariana = catalogue('ariana-grande'), olivia = catalogue('olivia-rodrigo');
  for (const [book, typed, title] of [[ariana, 'thank you next', 'thank u, next'], [ariana, 'thank u next', 'thank u, next'], [olivia, 'good for you', 'good 4 u'],
    [olivia, 'good 4 u', 'good 4 u'], [olivia, "hope you're ok", 'hope ur ok'], [olivia, 'take me home for christmas', 'take me home (4 christmas)'],
    [catalogue('sabrina-carpenter'), 'bet you wanna', 'bet u wanna'], [ariana, 'goodnight and go', 'goodnight n go']]) {
    assert.equal(book.named(typed), title, `typed: ${typed}`);
    assert.equal(book.listed(typed), title, `listed: ${typed}`);
  }
  assert.equal(ariana.listed('thank you n'), 'thank u, next', 'and half typed');
  for (const book of [ariana, olivia]) for (const s of book.allSongs) assert.equal(normalizeKey(book.named(s.title)), normalizeKey(s.title));
});

test('a featured name is a featured name however it is abbreviated', () => {
  for (const [typed, title] of [['snow on the beach ft lana del rey', 'Snow On The Beach'], ['Breathe (ft. Colbie Caillat)', 'Breathe'], ['bad blood ft. kendrick lamar', 'Bad Blood (Remix)'],
    ['exile featuring bon iver', 'exile'], ['nothing new (ft. phoebe bridgers) (taylor\'s version)', 'Nothing New'], ['karma feat. ice spice', 'Karma (Remix)'],
    ['the life of a showgirl ft sabrina carpenter', 'The Life of a Showgirl'], ['renegade ft taylor swift', 'Renegade']]) {
    assert.equal(taylor.named(typed), title, `typed: ${typed}`);
    assert.equal(taylor.listed(typed), title, `listed: ${typed}`);
  }
  assert.equal(taylor.listed('exile featuri'), 'exile', 'and half typed');
  for (const s of taylor.allSongs) assert.equal(normalizeKey(taylor.named(s.title)), normalizeKey(s.title));
});
