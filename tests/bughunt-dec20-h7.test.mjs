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
const taylor = read('../data/songs.json'), words = read('../data/words.json');
const section = (a, b) => {
  const start = app.indexOf(a), end = app.indexOf(b, start);
  assert.ok(start >= 0 && end > start, `Missing app section: ${a}`);
  return app.slice(start, end);
};

// The real corpus install, the typed-title half and the sung-line half of the answer box.
function harness(albums = taylor, terms = words, opts = { aliases: true }) {
  const c = vm.createContext({ ...util, ...match, ...config, console,
    wordRegexCore: match.wordRegex, strict: false, effectiveStrict: () => c.strict,
    bothRuleActive: () => c.bothWords.length > 0, bothWords: [], currentWord: '',
    indexPlayableWords() {}, allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(),
    playableWords: [], challengeWordPools: null, albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5,
    lyricVocab: new Set(), lyricApostrophes: new Map(), currentSongs: [], roundBonusSongs: [],
    roundAcceptsSong: () => true, isGiveawayPick: () => false, barredTag: () => '', effectiveDropdown: () => true,
  });
  vm.runInContext(section('const MIN_LYRIC_WORDS =', 'let currentMode =') +
    section('function wordRegex(', '// Marginalia warning:') +
    section('function snapshotCorpus()', '// Put Taylor') +
    section('function baseTitleOf(', '// The song a variant is') +
    section('function installCorpus(', '// These builders run synchronously') +
    section('const TYPO_MIN_TITLE', 'function updateDropdown()') +
    section('function normLineSet(', 'const VERSE_METER ='), c);
  c.installCorpus(albums, terms, opts);
  const setWord = (word) => {
    c.currentWord = word;
    c.currentSongs = c.allSongs.filter((s) => match.wordRegex(word, c.strict).test(s.lyrics));
    c.resetWordCaches();
  };
  return { c, setWord };
}
const guest = (file) => { const j = read(`../data/guests/${file}.json`); return harness(j.albums, j.words, { aliases: j.aliases || {} }); };
const box = harness();

test('a whole line is graded as that line, not as a piece of a longer one earlier in the song', () => {
  box.setWord('baby');
  const line = "Baby, we're the new romantics";
  const m = box.c.matchLyricLine(line);
  assert.equal(m.song.title, 'New Romantics');
  assert.equal(m.line, line);
  assert.equal(m.tier, 'perfect');
  assert.equal(box.c.verseProgress(line), 'perfect');
});

test('a whole line two songs share is credited to the song whose whole line it is', () => {
  const c = harness([{ album: 'a', songs: [
    { title: 'Long', lyrics: 'or have they really come to take me away from here tonight' },
    { title: 'Whole', lyrics: 'come to take me away\nand nothing else at all' }] }], ['away'], {});
  c.setWord('away');
  const m = c.c.matchLyricLine('come to take me away');
  assert.equal(m.song.title, 'Whole');
  assert.equal(m.tier, 'perfect');
  assert.equal(c.c.verseProgress('come to take me away'), 'perfect');
});

test('a two-line phrase is mapped to the two lines it is, wherever else its words run on', () => {
  const c = harness([{ album: 'a', songs: [
    { title: 'S', lyrics: 'oh the river runs away and the water follows slowly down\nthe river runs away\nand the water follows' }] }], ['river'], {});
  c.setWord('river');
  const m = c.c.matchLyricLine('the river runs away and the water follows');
  assert.equal(m.line, 'the river runs away\nand the water follows');
  assert.equal(m.lines, 2);
  assert.equal(m.tier, 'perfect');
});

test('the gauge lights on a line whose opening words are also sung far from the page word', () => {
  box.setWord('black');   // "I hope you think that little black dress", after "I hope you think my favorite song"
  box.c.currentSongs = box.c.currentSongs.filter((s) => s.title === 'Tim McGraw');
  assert.equal(box.c.verseProgress('I hope'), 'fragment');
});

test("the page's word dropped into a line that never sings it is not a sung answer", () => {
  box.setWord('love');
  for (const typed of ['Put on your headphones love and burn my city', 'I remember love that fight 2:30 AM',
    'love put on your headphones and burn my city']) {
    assert.equal(box.c.matchLyricLine(typed), null, typed);
  }
});

test('a real line of the word still counts with a slip in it, or run on into the next line', () => {
  box.setWord('love');
  assert.equal(box.c.matchLyricLine('i once beleived love woud be burning red').song.title, 'Daylight');
  box.setWord('cry');   // the word is the first thing past the line the phrase mostly is
  assert.equal(box.c.matchLyricLine('and no one knows that yuo cry').song.title, 'Tied Together with a Smile');
  box.setWord('feel');  // "You're gonna believe them / And when you're fifteen, feelin' like..."
  assert.ok(box.c.matchLyricLine("you're gonna believe them and when yuo're fifteen feelin'"));
});

test('"lay" does not sing L.A, and "la" typed for it still does', () => {
  const g = guest('sabrina-carpenter');
  g.setWord('L.A');
  assert.equal(g.c.matchLyricLine('Wake me up to lay me down'), null);
  assert.equal(g.c.phraseSingsPromptWord('i moved to la last year', 'I moved to LA last year'), true);
});

test('"he\'ll" with its apostrophe does not sing hell', () => {
  const g = guest('ariana-grande');
  g.setWord('hell');
  assert.equal(g.c.matchLyricLine(`They say, "You crazy, just leave him, he'll suffocate you"`), null);
  assert.equal(g.c.phraseSingsPromptWord('hell go to hell', "he'll go to hell"), true);
  g.setWord("don't");
  assert.equal(g.c.phraseSingsPromptWord('i dont know', "I don't know"), true);
  g.setWord('could');
  assert.equal(g.c.phraseSingsPromptWord('i couldve been', "I could've been"), true);
});

test('a title with a number in it survives being half typed, closed up or one letter out', () => {
  const titles = (q) => [...box.c.rankMatches(q)].map((s) => s.title);
  for (const [typed, title] of [['theluckyone', 'The Lucky One'], ['the lucky oen', 'The Lucky One'],
    ['foolishone', 'Foolish One'], ['twentytwo', '22'], ['two is better thanone', 'Two Is Better Than One']]) {
    assert.equal(box.c.resolveTypedTitle(typed)?.title, title, typed);
  }
  for (const [typed, title] of [['the lucky o', 'The Lucky One'], ['the lucky on', 'The Lucky One'],
    ['twenty t', '22'], ['dark blue ten', 'Dark Blue Tennessee']]) {
    assert.equal(titles(typed)[0], title, typed);
  }
  assert.equal(titles('the one')[0], 'the 1');
});

test('punctuation standing in for a space keeps two words two words', () => {
  assert.equal(util.normalizeLyric('ever been mine,you are'), 'ever been mine you are');
  assert.equal(util.normalizeLyric('moved to L.A'), 'moved to la');
  assert.equal(util.normalizeLyric('at 2:30 AM'), 'at 2 30 am');
  box.setWord('daughter');
  const m = box.c.matchLyricLine("you made a rebel of a careless man's careful daughter,you are the best thing that's ever been mine");
  assert.equal(m?.song.title, 'Mine');
  // The title guard reads the title the same way, so typing it is still no way to light the gauge.
  assert.equal(box.c.isTitleFragment('come back be here'), true);
  assert.equal(box.c.resolveTypedTitle('come bakc be here')?.title, 'Come Back...Be Here');
});

test('a name or another word is not a form of the word it starts like', () => {
  for (const [word, other, own] of [['town', 'Townes', 'towns'], ['turn', 'Turner', 'turning'], ['skin', 'skinny', 'skins']]) {
    assert.equal(match.wordRegex(word, false).test(other), false, other);
    assert.equal(match.wordRegex(word, false).test(own), true, own);
  }
});

test('the near-miss note does not offer "friendship" for ship or "tear us apart" for tears', () => {
  const dict = new Set(words);
  assert.equal(match.compoundForm('ship', 'ruin the friendship', match.wordRegex('ship', false), dict), '');
  assert.equal(match.compoundForm('damn', 'the goddamn thing', match.wordRegex('damn', false), dict), 'goddamn');
  assert.equal(match.siblingForm('tears', "never let 'em tear us apart", match.wordRegex('tears', false)), '');
});

test('a song egg takes its song off the list as well as typed in full', () => {
  for (const [word, title, raw, id] of [['karma', 'The Man', 'the m', 'submit-the-man-for-karma'],
    ['wedding', 'Speak Now', 'speak', 'submit-speak-now-for-wedding'],
    ['grave', 'Look What You Made Me Do', 'look wh', 'submit-lwymmd-for-grave']]) {
    const got = [];
    const run = lift('../../js/app.js', 'checkCatalogueEggs', {
      currentWord: word, cataloguePageHasWord: () => true, normalizeTitle: util.normalizeTitle,
      titleAcronym: util.titleAcronym, songsTitledExactly: () => [], unlock: (x) => got.push(x) });
    run.checkCatalogueEggs(raw, { title }, false);
    assert.deepEqual(got, [id]);
    run.checkCatalogueEggs(raw, { title: 'Mine' }, false);
    assert.deepEqual(got, [id]);
  }
});

test("Devil's Path never offers a second warp, which would lift the first", () => {
  const src = app.slice(app.indexOf('const DEVIL_CURSES = ['), app.indexOf('function showDevilFork('));
  const c = vm.createContext({ devilCursesTaken: [], effectiveNoTitle: () => true, devilFx: null });
  vm.runInContext(src, c);
  for (const warp of ['scramble', 'drop', 'reverse']) {
    for (const time of ['crunch', 'drain', 'dark']) for (const restrict of ['short', 'ban1', 'initials']) {
      c.devilCursesTaken = [time, warp, restrict];   // the fourth fork, with only Rarer Air left fresh
      // Both cards of the bargain: the first off the new family, the second off one already taken.
      const first = [...c.devilOfferPool()], offered = first.flatMap((x) => [x, ...c.devilOfferPool(x.cat)]).map((x) => x.id);
      assert.ok(first.length && offered.length > first.length);
      assert.deepEqual(offered.filter((id) => ['scramble', 'drop', 'reverse', 'crunch', 'drain', 'dark'].includes(id)), []);
    }
  }
});

test('so close shows the line being written even when the word is only beside a later singing of it', () => {
  box.setWord('acid');   // "I don't have to pretend I like acid rock" follows the second chorus only
  box.c.roundTakesSong = (s) => box.c.currentSongs.includes(s);
  const typed = "And what it cost, now that we don't talk";
  const close = box.c.soCloseLine(typed);
  assert.equal(close.song.title, "Now That We Don't Talk");
  assert.ok(close.line?.split('\n').includes(typed), close.line);
  assert.match(close.line, /acid/);
  // Printed in quotes the first time it is sung and bare the time it is beside the word.
  box.setWord('miracle');
  assert.match(box.c.soCloseLine('Come on, baby, with me').line, /miracle[^]*Come on, baby, with me/);
});

test('a title written out with a phone\'s curly quotes has its punctuation', () => {
  for (const [typed, won] of [['\u201cSlut!\u201d', true], ['"Slut!"', true], ['slut!', true], ['\u201cSlut\u201d', false]]) {
    const got = [];
    const run = lift('../../js/app.js', 'checkCatalogueCharms', {
      catalogueCharmsLive: () => true, cataloguePageHasWord: () => false, isTrackNumber: () => false, round: 1,
      releasedSongs: () => [], ownRunSongs: () => [], unlock: (id) => got.push(id), $: () => ({ value: typed }) });
    run.checkCatalogueCharms({ title: '"Slut!"', album: '1989' });
    assert.equal(got.includes('type-title-punctuation-exactly'), won, typed);
  }
});
