import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import * as util from '../js/util.js';
import * as match from '../js/match.js';
import * as config from '../js/config.js';

const text = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = text('../js/app.js'), search = text('../search/search.js');
const grouped = JSON.parse(text('../data/songs.json')), words = JSON.parse(text('../data/words.json'));
const slicer = (src) => (a, b) => {
  const start = src.indexOf(a), end = src.indexOf(b, start);
  assert.ok(start >= 0 && end > start, `Missing section: ${a}`);
  return src.slice(start, end);
};
const TITLE = 'Better Than Revenge';
const raw = grouped.flatMap((g) => g.songs).find((s) => s.title === TITLE);

// The same slices the unreleased-song tests load.
const context = vm.createContext({ ...util, ...match, ...config, console,
  wordRegexCore: match.wordRegex, effectiveStrict: () => false,
  bothRuleActive: () => false, bothWords: [], currentWord: '',
  indexPlayableWords() {}, allSongs: [], titleIndex: new Map(), spacelessIndex: new Map(),
  playableWords: [], challengeWordPools: null, albumWordMap: {}, albumOrder: [], wordBuckets: {}, rareFindMax: 5,
  lyricVocab: new Set(), lyricApostrophes: new Map(), currentSongs: [], roundBonusSongs: [],
  effectiveNoTitle: () => false, impostorRuleActive: () => false, roundTakesSong: () => true,
  gameType: 'normal', currentChallenge: null, isOffLimitsPick: () => false,
});
const section = slicer(app);
vm.runInContext(section('const MIN_LYRIC_WORDS =', 'let currentMode =') +
  section('function wordRegex(', '// Marginalia warning:') +
  section('function snapshotCorpus()', '// Put Taylor') +
  section('function baseTitleOf(', '// The song a variant is') +
  section('function installCorpus(', '// These builders run synchronously') +
  section('function normLineSet(', 'const VERSE_METER ='), context);
context.installCorpus(grouped, words);
const song = context.allSongs.find((s) => s.title === TITLE);
const setWord = (word) => {
  context.currentWord = word;
  context.currentSongs = context.validSongs(word, false, false);
  context.resetWordCaches();
};
const OLD = "She's an actress woah she's better known for the things that she does on the mattress woah";

test('every rewritten passage in the corpus is really in its song', () => {
  for (const s of grouped.flatMap((g) => g.songs).filter((x) => x.formerly)) {
    const { changed } = util.formerReading(s);
    for (const entry of s.formerly) {
      assert.ok(entry.year && entry.was.length, s.title);
      assert.equal(changed.filter((c) => c.entry === entry).length, entry.was.length, s.title);
    }
  }
  assert.equal(util.formerReading({ title: 'x', sections: [] }), null);
});

test('the former reading swaps every singing and leaves the song alone', () => {
  const before = JSON.stringify(raw);
  const old = util.formerReading(raw).sections.flatMap((s) => s.lines);
  assert.equal(old.filter((l) => l === 'On the mattress, woah').length, 3);
  assert.ok(!old.some((l) => /matches/.test(l)));
  assert.equal(JSON.stringify(raw), before);
});

test('either wording is sung for full credit, on the real song', () => {
  setWord('actress');
  if (!context.currentSongs.includes(song)) context.currentSongs = [song];
  for (const line of [OLD, "She's an actress woah he was a moth to the flame she was holding the matches woah"]) {
    const m = context.matchLyricLine(line);
    assert.equal(m?.song, song, line);
    assert.equal(m.fuzzy, false);
    assert.ok(['perfect', 'verse'].includes(m.tier), m.tier);
    assert.equal(context.verseProgress(line), m.tier);
  }
  assert.match(context.matchLyricLine(OLD).line, /mattress/);
  assert.equal(context.matchLyricLine(OLD.replace('mattress', 'matress'))?.song, song, 'with a slip in it');
  assert.equal(context.soCloseLine(OLD).song, song);
});

test('the old words never answer a page for the new ones', () => {
  setWord('matches');
  assert.ok(context.currentSongs.includes(song));
  assert.equal(context.matchLyricLine(OLD), null);
  assert.equal(context.matchLyricLine('she was holding the mattress woah'), null);
  assert.equal(context.verseProgress("she's better known for the things that she does"), null);
  assert.equal(context.verseProgress('the story starts when it was hot'), null, 'nor light the gauge far away');
  assert.equal(context.matchLyricLine('she was holding the matches woah')?.song, song);
});

test('nothing that deals or counts sees them', () => {
  assert.equal(context.validSongs('mattress', false, false, true).length, 0);
  assert.ok(!song.lyrics.includes('mattress'));
  assert.ok(!context.allSongs.some((s) => s._nowSong));
  assert.ok(!words.includes('mattress'));
});

test('the searcher lists the old line once, under its year, beside the current one', () => {
  const from = slicer(search);
  const state = { q: '', terms: [], mode: 'stem', grouped: true, section: 'any', pos: 'any' };
  const ctx = vm.createContext({ ...util, ...match, state, displayText: (t) => t,
    FUZZY_MIN: 0.78, FUZZY_FOUR_MIN: 0.75, FUZZY_SWAP_MIN_LENGTH: 4, UNRELEASED_ALBUM: 'Unreleased', FAMILY: new Map(), SONGS: [] });
  vm.runInContext(from('function sectionName(', '// Narrate the live match/layout') +
    from('const sungNow', 'function rarityNote') + from('function hitHTML(', '// An album'), ctx);
  const s = { ...raw, former: util.formerReading(raw) };
  for (const mode of ['stem', 'exact', 'fuzzy', 'contains']) {
    const hits = ctx.searchSong(s, ['mattress'], mode);
    assert.equal(hits.length, 1, mode);
    const html = ctx.hitHTML(hits[0], null);
    assert.match(html, /The 2010 lyric\./);
    assert.match(html, /holding the matches/);
  }
  const hits = ctx.searchSong(s, ['mattress'], 'stem');
  assert.equal(ctx.rarityCount([{ song: s, hits }]), 0);
  const now = ctx.searchSong(s, ['matches'], 'exact');
  assert.equal(now.length, 3);
  assert.ok(!now.some((h) => h.former) && !/sx-was/.test(ctx.hitHTML(now[0], null)));
  state.section = 'Verse';
  assert.equal(ctx.searchSong(s, ['mattress'], 'stem').length, 0);
});
